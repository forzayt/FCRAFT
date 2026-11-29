const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')

const API = 'https://api.github.com'
const REPO_PREFIX = 'fcraft_world_'
const META_FILE = '.fcraft-world.json'
const POLL_MS = 60 * 1000
const WATCH_DEBOUNCE_MS = 1200
const REQUEST_TIMEOUT_MS = 15000
const MAX_FILE_BYTES = 100 * 1024 * 1024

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

function validWorldName(value) {
  const name = String(value || '').trim()
  if (!name || name.length > 48) return null
  if (name === '.' || name === '..') return null
  if (/[\\/:*?"<>|]/.test(name)) return null
  return name
}

function worldRepoName(value) {
  const worldName = validWorldName(value)
  if (!worldName) return null

  const slug =
    worldName
      .replace(/[^A-Za-z0-9._-]+/g, '-')
      .replace(/-{2,}/g, '-')
      .replace(/^[-.]+|[-.]+$/g, '') || 'world'

  const changed = slug !== worldName
  const hash = crypto.createHash('sha1').update(worldName).digest('hex').slice(0, 6)
  return `${REPO_PREFIX}${slug}${changed ? `-${hash}` : ''}`
}

function worldNameFromRepo(repoName, metadata) {
  if (typeof repoName !== 'string' || !repoName.startsWith(REPO_PREFIX)) return null

  const fromMeta = validWorldName(metadata?.name)
  if (fromMeta && worldRepoName(fromMeta) === repoName) return fromMeta

  const slug = repoName.slice(REPO_PREFIX.length).replace(/-[a-f0-9]{6}$/, '')
  return validWorldName(slug)
}

function safeRemotePath(relativePath) {
  if (typeof relativePath !== 'string' || !relativePath) return null
  if (relativePath.includes('\\')) return null

  const parts = relativePath.split('/')
  if (parts.some((part) => !part || part === '.' || part === '..')) return null
  return parts.join('/')
}

function encodeRemotePath(relativePath) {
  return safeRemotePath(relativePath).split('/').map(encodeURIComponent).join('/')
}

async function fileBlobSha(filePath, size) {
  const hash = crypto.createHash('sha1')
  hash.update(`blob ${size}\0`)
  for await (const chunk of fs.createReadStream(filePath)) hash.update(chunk)
  return hash.digest('hex')
}

async function listWorldFiles(worldDir) {
  const files = []

  async function walk(current, prefix = '') {
    const entries = await fs.promises.readdir(current, { withFileTypes: true })

    for (const entry of entries) {
      if (!prefix && entry.name === META_FILE) continue

      const fullPath = path.join(current, entry.name)
      const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name

      if (entry.isDirectory()) {
        await walk(fullPath, relativePath)
        continue
      }
      if (!entry.isFile()) continue

      const stat = await fs.promises.stat(fullPath)
      files.push({ relativePath, fullPath, size: stat.size })
    }
  }

  try {
    await walk(worldDir)
  } catch {
    // The folder may have been deleted while we were reading it.
  }

  return files
}

class WorldManager {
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
    this.repos = new Map()

    this.watchTimer = null
    this.pollTimer = null
    this.running = false
    this.syncing = false
    this.currentSyncPromise = null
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

  headers() {
    return {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${this.token}`,
      'User-Agent': 'FCRAFT-World-Manager',
      'X-GitHub-Api-Version': '2022-11-28'
    }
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
      throw new Error('Could not reach GitHub for world sync.')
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
      throw new Error('Could not reach GitHub for world sync.')
    }

    if (!response.ok) throw await githubError(response)
    return Buffer.from(await response.arrayBuffer())
  }

  repoUrl(repoName, suffix = '') {
    const owner = encodeURIComponent(this.owner)
    return `${API}/repos/${owner}/${encodeURIComponent(repoName)}${suffix}`
  }

  async ensureRepo(worldName) {
    const repoName = worldRepoName(worldName)
    if (!repoName) throw new Error('Invalid world name.')

    const cached = this.repos.get(repoName)
    if (cached) return cached

    let branch = 'main'
    try {
      const repo = await this.api(this.repoUrl(repoName))
      branch = repo?.default_branch || 'main'
    } catch (error) {
      if (error.status !== 404) throw error

      const created = await this.api(`${API}/user/repos`, {
        method: 'POST',
        body: JSON.stringify({
          name: repoName,
          private: true,
          description: `FCRAFT world: ${worldName}`
        })
      })
      branch = created?.default_branch || 'main'
    }

    const info = { repoName, worldName, branch, metaReady: false }
    this.repos.set(repoName, info)
    await this.ensureMeta(info)
    return info
  }

  async getMeta(repoName, branch) {
    try {
      const buffer = await this.apiRaw(
        this.repoUrl(repoName, `/contents/${META_FILE}?ref=${encodeURIComponent(branch)}`)
      )
      return JSON.parse(buffer.toString('utf8'))
    } catch {
      return null
    }
  }

  async ensureMeta(repo) {
    if (repo.metaReady) return

    let item = null
    try {
      item = await this.api(
        this.repoUrl(repo.repoName, `/contents/${META_FILE}?ref=${encodeURIComponent(repo.branch)}`)
      )
    } catch (error) {
      if (error.status !== 404) throw error
    }

    const content = JSON.stringify({ app: 'FCRAFT', name: repo.worldName })
    const current = item && typeof item.content === 'string'
      ? Buffer.from(item.content.replace(/\s/g, ''), 'base64').toString('utf8')
      : ''
    if (current === content) {
      repo.metaReady = true
      return
    }

    const body = {
      message: 'Set FCRAFT world name',
      content: Buffer.from(content).toString('base64'),
      branch: repo.branch
    }
    if (item?.sha) body.sha = item.sha

    await this.api(this.repoUrl(repo.repoName, `/contents/${META_FILE}`), {
      method: 'PUT',
      body: JSON.stringify(body)
    })
    repo.metaReady = true
  }

  async listTree(repo) {
    let data
    try {
      data = await this.api(
        this.repoUrl(repo.repoName, `/git/trees/${encodeURIComponent(repo.branch)}?recursive=1`)
      )
    } catch (error) {
      // A newly created empty repo has no tree yet.
      if (error.status === 404) return new Map()
      throw error
    }

    if (data?.truncated) throw new Error(`Cloud listing for ${repo.worldName} is too large.`)

    const files = new Map()
    for (const item of data?.tree || []) {
      if (item?.type !== 'blob') continue
      const relativePath = safeRemotePath(item.path)
      if (!relativePath || relativePath === META_FILE) continue
      files.set(relativePath, item.sha)
    }
    return files
  }

  async uploadFile(repo, relativePath, sha) {
    const filePath = path.join(this.dir, repo.worldName, ...relativePath.split('/'))
    const stat = await fs.promises.stat(filePath)
    if (stat.size > MAX_FILE_BYTES) {
      throw new Error(`${relativePath} is larger than 100 MB.`)
    }

    const content = (await fs.promises.readFile(filePath)).toString('base64')
    const body = {
      message: `Update ${relativePath}`,
      content,
      branch: repo.branch
    }
    if (sha) body.sha = sha

    const result = await this.api(
      this.repoUrl(repo.repoName, `/contents/${encodeRemotePath(relativePath)}`),
      { method: 'PUT', body: JSON.stringify(body) }
    )
    return result?.content?.sha || sha
  }

  async downloadFile(repo, relativePath) {
    const target = path.join(this.dir, repo.worldName, ...relativePath.split('/'))
    await fs.promises.mkdir(path.dirname(target), { recursive: true })

    const buffer = await this.apiRaw(
      this.repoUrl(
        repo.repoName,
        `/contents/${encodeRemotePath(relativePath)}?ref=${encodeURIComponent(repo.branch)}`
      )
    )
    await fs.promises.writeFile(target, buffer)
    return buffer.length
  }

  async pushWorld(worldName) {
    const repo = await this.ensureRepo(worldName)
    if (!this.running) return { uploaded: 0, failures: 0 }

    const remote = await this.listTree(repo)
    const localFiles = await listWorldFiles(path.join(this.dir, worldName))
    const changed = []
    let failures = 0

    for (const file of localFiles) {
      if (!this.running) break
      if (file.size > MAX_FILE_BYTES) {
        failures += 1
        console.warn(`[world-manager] skipping ${worldName}/${file.relativePath}: over 100 MB`)
        continue
      }

      let sha
      try {
        sha = await fileBlobSha(file.fullPath, file.size)
      } catch {
        continue
      }
      if (remote.get(file.relativePath) === sha) continue
      changed.push({ file, sha })
    }

    if (changed.length) {
      this.setStatus('pushing', `Pushing ${worldName} (${changed.length} files)…`)
    }

    let uploaded = 0
    for (const { file, sha } of changed) {
      if (!this.running) break
      try {
        const newSha = await this.uploadFile(repo, file.relativePath, remote.get(file.relativePath))
        remote.set(file.relativePath, newSha)
        uploaded += 1
      } catch (error) {
        failures += 1
        console.warn(`[world-manager] upload failed for ${worldName}/${file.relativePath}: ${error.message}`)
      }
    }

    return { uploaded, failures }
  }

  async listCloudRepos() {
    const repos = []
    for (let page = 1; page <= 10; page += 1) {
      const batch = await this.api(
        `${API}/user/repos?per_page=100&page=${page}&type=owner&sort=updated`
      )
      if (!Array.isArray(batch)) break
      repos.push(...batch)
      if (batch.length < 100) break
    }
    return repos.filter((repo) => typeof repo?.name === 'string' && repo.name.startsWith(REPO_PREFIX))
  }

  async pullWorlds() {
    this.setStatus('pulling', 'Finding cloud worlds…')

    const cloudRepos = await this.listCloudRepos()
    let pulled = 0
    let failures = 0

    for (const cloudRepo of cloudRepos) {
      if (!this.running) break

      const branch = cloudRepo.default_branch || 'main'
      const metadata = await this.getMeta(cloudRepo.name, branch)
      const worldName = worldNameFromRepo(cloudRepo.name, metadata)
      if (!worldName) continue

      const repo = {
        repoName: cloudRepo.name,
        worldName,
        branch,
        metaReady: Boolean(metadata)
      }
      this.repos.set(repo.repoName, repo)

      const tree = await this.listTree(repo)
      if (tree.size) this.setStatus('pulling', `Pulling ${worldName} (${tree.size} files)…`)

      for (const relativePath of tree.keys()) {
        if (!this.running) break
        try {
          await this.downloadFile(repo, relativePath)
          pulled += 1
        } catch (error) {
          failures += 1
          console.warn(`[world-manager] download failed for ${worldName}/${relativePath}: ${error.message}`)
        }
      }
      this.onChange()
    }

    return { pulled, failures }
  }

  async runSync(allowPull) {
    this.setStatus('syncing', 'Syncing…')

    let uploaded = 0
    let pulled = 0
    let failures = 0
    let pullBlocked = false

    try {
      let entries = []
      try {
        entries = await fs.promises.readdir(this.dir)
      } catch {
        await fs.promises.mkdir(this.dir, { recursive: true })
        entries = []
      }

      if (allowPull && entries.length > 0) pullBlocked = true

      const localWorlds = []
      for (const entry of entries) {
        if (!this.running) break
        const stat = await fs.promises.stat(path.join(this.dir, entry)).catch(() => null)
        if (stat?.isDirectory()) localWorlds.push(entry)
      }

      for (const worldName of localWorlds) {
        if (!this.running) break
        try {
          const result = await this.pushWorld(worldName)
          uploaded += result.uploaded
          failures += result.failures
        } catch (error) {
          failures += 1
          console.warn(`[world-manager] sync failed for ${worldName}: ${error.message}`)
        }
      }

      if (allowPull && !pullBlocked && this.running) {
        const result = await this.pullWorlds()
        pulled = result.pulled
        failures += result.failures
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
          'Local worlds were still pushed. Remove them, then press Sync to pull.'
        )
      } else {
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        const detail = uploaded || pulled
          ? `${uploaded} file${uploaded === 1 ? '' : 's'} pushed · ${pulled} file${pulled === 1 ? '' : 's'} pulled`
          : `Up to date · ${this.owner}`
        this.setStatus('synced', `Synced ${time}`, detail)
      }
    } catch (error) {
      console.warn(`[world-manager] sync failed: ${error.message}`)
      this.setStatus('error', error.message || 'Sync failed')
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
    if (!this.running) throw new Error('Sign in with GitHub to sync worlds.')
    return this.sync({ allowPull: true })
  }

  schedulePush() {
    if (!this.running) return
    if (this.watchTimer) clearTimeout(this.watchTimer)
    this.watchTimer = setTimeout(() => void this.sync(), WATCH_DEBOUNCE_MS)
  }

  async deleteWorld(worldName) {
    if (!this.running) return false

    const repoName = worldRepoName(worldName)
    if (!repoName) return false

    try {
      await this.api(this.repoUrl(repoName), { method: 'DELETE' })
      this.repos.delete(repoName)
      return true
    } catch (error) {
      if (error.status !== 404) {
        console.warn(`[world-manager] could not delete ${repoName}: ${error.message}`)
      }
      return false
    }
  }

  stop() {
    this.running = false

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
    this.repos.clear()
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
    this.setStatus('syncing', 'Connecting…', owner)

    try {
      await fs.promises.mkdir(dir, { recursive: true })
    } catch (error) {
      console.warn(`[world-manager] could not prepare ${dir}: ${error.message}`)
      this.stop()
      this.setStatus('error', 'Sync unavailable', error.message)
      return
    }

    this.pollTimer = setInterval(() => void this.sync(), POLL_MS)
    this.pollTimer.unref?.()

    void this.sync()
  }
}

module.exports = { WorldManager, REPO_PREFIX, worldRepoName }
