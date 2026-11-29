const fs = require('node:fs')
const path = require('node:path')

const API = 'https://api.github.com'
const REPO_NAME = 'fcraft_screenshots'
const IMAGE_RE = /\.(png|jpe?g|webp)$/i
const POLL_MS = 30 * 1000
const WATCH_DEBOUNCE_MS = 400
const REQUEST_TIMEOUT_MS = 15000

const safeName = (name) =>
  typeof name === 'string' && Boolean(name) && path.basename(name) === name && IMAGE_RE.test(name)

async function githubError(response) {
  let message = ''
  try {
    const body = await response.json()
    message = body?.message || ''
  } catch {
    // The body was not JSON; fall back to the status text.
  }

  const error = new Error(message || `GitHub request failed (${response.status})`)
  error.status = response.status
  return error
}

class ScreenshotManager {
  constructor({ getToken, getOwner, getDir, onChange, onStatus }) {
    this.getToken = getToken
    this.getOwner = getOwner
    this.getDir = getDir
    this.onChange = onChange || (() => {})
    this.onStatus = onStatus || (() => {})

    this.status = { state: 'off', message: 'Sync off', detail: '', at: null }

    this.token = null
    this.owner = null
    this.dir = null
    this.defaultBranch = 'main'
    this.repoReady = false
    this.remote = new Map()
    this.uploaded = new Map()

    this.watcher = null
    this.watchTimer = null
    this.pollTimer = null
    this.running = false
    this.syncing = false
    this.currentSyncPromise = null
  }

  repoUrl(suffix = '') {
    const owner = encodeURIComponent(this.owner)
    return `${API}/repos/${owner}/${REPO_NAME}${suffix}`
  }

  headers() {
    return {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${this.token}`,
      'User-Agent': 'FCRAFT-Screenshot-Manager',
      'X-GitHub-Api-Version': '2022-11-28'
    }
  }

  statusPayload() {
    return { ...this.status }
  }

  setStatus(state, message, detail = '') {
    this.status = {
      state,
      message,
      detail,
      at: state === 'synced' ? new Date().toISOString() : this.status.at
    }
    this.onStatus(this.statusPayload())
  }

  async api(url, options = {}) {
    let response
    try {
      response = await fetch(url, {
        ...options,
        headers: { ...this.headers(), ...(options.headers || {}) },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      })
    } catch {
      throw new Error('Could not reach GitHub for screenshot sync.')
    }

    if (!response.ok) throw await githubError(response)
    if (response.status === 204) return null
    return response.json()
  }

  async apiRaw(url, options = {}) {
    let response
    try {
      response = await fetch(url, {
        ...options,
        headers: {
          ...this.headers(),
          Accept: 'application/vnd.github.raw+json',
          ...(options.headers || {})
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      })
    } catch {
      throw new Error('Could not reach GitHub for screenshot sync.')
    }

    if (!response.ok) throw await githubError(response)
    return Buffer.from(await response.arrayBuffer())
  }

  async ensureRepo() {
    if (this.repoReady) return

    try {
      const repo = await this.api(this.repoUrl())
      this.defaultBranch = repo?.default_branch || 'main'
    } catch (error) {
      if (error.status !== 404) throw error

      const created = await this.api(`${API}/user/repos`, {
        method: 'POST',
        body: JSON.stringify({
          name: REPO_NAME,
          private: true,
          description: 'FCRAFT cloud screenshots'
        })
      })
      this.defaultBranch = created?.default_branch || 'main'
    }

    this.repoReady = true
  }

  async listRemote() {
    let items
    try {
      items = await this.api(this.repoUrl('/contents'))
    } catch (error) {
      // A newly created empty repository has no default-branch commit yet.
      if (error.status === 404) items = []
      else throw error
    }

    const map = new Map()

    for (const item of items || []) {
      if (item?.type === 'file' && safeName(item.name)) {
        map.set(item.name, { sha: item.sha, size: Number(item.size) || 0 })
      }
    }

    this.remote = map
    return map
  }

  async uploadLocal(name, filePath, stat) {
    const content = (await fs.promises.readFile(filePath)).toString('base64')
    const sha = this.remote.get(name)?.sha
    const body = {
      message: `Upload ${name}`,
      content,
      branch: this.defaultBranch
    }
    if (sha) body.sha = sha

    const result = await this.api(this.repoUrl(`/contents/${encodeURIComponent(name)}`), {
      method: 'PUT',
      body: JSON.stringify(body)
    })

    const newSha = result?.content?.sha || sha
    this.remote.set(name, { sha: newSha, size: stat.size })
    this.uploaded.set(name, { size: stat.size, mtimeMs: stat.mtimeMs, sha: newSha })
    return true
  }

  async downloadRemote(name) {
    const buffer = await this.apiRaw(this.repoUrl(`/contents/${encodeURIComponent(name)}`))
    const sha = this.remote.get(name)?.sha || ''
    const filePath = path.join(this.dir, name)
    await fs.promises.writeFile(filePath, buffer)

    const stat = await fs.promises.stat(filePath)
    this.remote.set(name, { sha, size: stat.size })
    this.uploaded.set(name, { size: stat.size, mtimeMs: stat.mtimeMs, sha })
    this.onChange()
    return true
  }

  async deleteRemote(name) {
    if (!this.running || !safeName(name)) return false

    try {
      await this.ensureRepo()
      const url = this.repoUrl(`/contents/${encodeURIComponent(name)}`)

      let item
      try {
        item = await this.api(url)
      } catch (error) {
        if (error.status === 404) return false
        throw error
      }

      if (!item?.sha) return false

      await this.api(url, {
        method: 'DELETE',
        body: JSON.stringify({
          message: `Delete ${name}`,
          sha: item.sha,
          branch: this.defaultBranch
        })
      })

      this.remote.delete(name)
      this.uploaded.delete(name)
      return true
    } catch (error) {
      console.warn(`[screenshot-manager] could not delete ${name}: ${error.message}`)
      return false
    }
  }

  async sync(options = {}) {
    if (!this.running) return

    const allowPull = Boolean(options.allowPull)

    while (this.syncing && this.currentSyncPromise) {
      await this.currentSyncPromise
    }
    if (!this.running) return

    this.syncing = true
    this.currentSyncPromise = this.runSync(allowPull).finally(() => {
      this.syncing = false
      this.currentSyncPromise = null
    })

    return this.currentSyncPromise
  }

  async syncNow() {
    if (!this.running) await this.start()
    if (!this.running) throw new Error('Sign in with GitHub to sync screenshots.')
    return this.sync({ allowPull: true })
  }

  async runSync(allowPull) {
    this.setStatus('syncing', 'Syncing…')

    let failures = 0
    let pullBlocked = false

    try {
      await this.ensureRepo()
      await this.listRemote()

      let localNames = []
      try {
        localNames = (await fs.promises.readdir(this.dir)).filter(safeName)
      } catch {
        localNames = []
      }

      const toUpload = []
      for (const name of localNames) {
        const filePath = path.join(this.dir, name)
        let stat
        try {
          stat = await fs.promises.stat(filePath)
        } catch {
          continue
        }
        if (!stat.isFile()) continue

        const record = this.uploaded.get(name)
        const changed = !record || record.size !== stat.size || record.mtimeMs !== stat.mtimeMs
        if (changed) toUpload.push({ name, filePath, stat })
      }

      if (allowPull && localNames.length > 0) {
        pullBlocked = true
      }

      const localSet = new Set(localNames)
      const toDownload =
        allowPull && !pullBlocked
          ? [...this.remote.keys()].filter((name) => !localSet.has(name))
          : []

      if (toUpload.length) {
        this.setStatus('pushing', `Pushing ${toUpload.length} file${toUpload.length === 1 ? '' : 's'}…`)
      }
      for (const item of toUpload) {
        try {
          await this.uploadLocal(item.name, item.filePath, item.stat)
        } catch (error) {
          failures += 1
          console.warn(`[screenshot-manager] upload failed for ${item.name}: ${error.message}`)
        }
      }

      if (toDownload.length) {
        this.setStatus('pulling', `Pulling ${toDownload.length} file${toDownload.length === 1 ? '' : 's'}…`)
      }
      for (const name of toDownload) {
        try {
          await this.downloadRemote(name)
        } catch (error) {
          failures += 1
          console.warn(`[screenshot-manager] download failed for ${name}: ${error.message}`)
        }
      }

      if (!this.running) return

      if (failures) {
        this.setStatus(
          'error',
          `${failures} file${failures === 1 ? '' : 's'} failed`,
          'Check the launcher console for details.'
        )
      } else if (pullBlocked) {
        this.setStatus(
          'error',
          'Pull needs an empty folder',
          'Local screenshots were still pushed. Remove them, then press Sync to pull.'
        )
      } else {
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        this.setStatus('synced', `Synced ${time}`, `Synced to ${this.owner}/${REPO_NAME}`)
      }
    } catch (error) {
      console.warn(`[screenshot-manager] sync failed: ${error.message}`)
      this.setStatus('error', error.message || 'Sync failed')
    }
  }

  stop() {
    this.running = false

    if (this.watcher) {
      this.watcher.close()
      this.watcher = null
    }
    if (this.watchTimer) {
      clearTimeout(this.watchTimer)
      this.watchTimer = null
    }
    if (this.pollTimer) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }

    this.token = null
    this.owner = null
    this.repoReady = false
    this.remote.clear()
    this.uploaded.clear()
    this.setStatus('off', 'Sync off')
  }

  async start() {
    const token = this.getToken()
    const owner = this.getOwner()
    const dir = this.getDir()

    if (!token || !owner || !dir) {
      this.stop()
      return
    }

    if (this.running && this.token === token && this.owner === owner) return

    this.stop()
    this.token = token
    this.owner = owner
    this.dir = dir
    this.running = true
    this.setStatus('syncing', 'Connecting…', `${owner}/${REPO_NAME}`)

    try {
      await fs.promises.mkdir(dir, { recursive: true })
      await this.ensureRepo()
    } catch (error) {
      console.warn(`[screenshot-manager] could not prepare ${owner}/${REPO_NAME}: ${error.message}`)
      this.stop()
      this.setStatus('error', 'Sync unavailable', error.message)
      return
    }

    this.watcher = fs.watch(dir, { persistent: false }, () => {
      if (this.watchTimer) clearTimeout(this.watchTimer)
      this.watchTimer = setTimeout(() => void this.sync(), WATCH_DEBOUNCE_MS)
    })
    this.watcher.on('error', (error) => {
      console.warn(`[screenshot-manager] watch error: ${error.message}`)
    })

    this.pollTimer = setInterval(() => void this.sync(), POLL_MS)
    this.pollTimer.unref?.()

    void this.sync()
  }
}

module.exports = { ScreenshotManager, REPO_NAME }
