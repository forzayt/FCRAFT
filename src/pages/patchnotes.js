(function () {
  const { icon, pageShell } = FCRAFT

  let refreshTimer = null

  const escapeHtml = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char])

  const safeUrl = (value) => {
    const text = String(value || '')
    return /^https:\/\//i.test(text) ? text : ''
  }

  const fullDate = (value) => {
    if (!value) return ''
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleString()
  }

  const timeAgo = (value) => {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''

    const diff = Math.round((Date.now() - date.getTime()) / 1000)
    if (Math.abs(diff) < 60) return 'just now'

    const units = [
      ['year', 31536000],
      ['month', 2592000],
      ['week', 604800],
      ['day', 86400],
      ['hour', 3600],
      ['minute', 60]
    ]

    for (const [unit, size] of units) {
      if (Math.abs(diff) >= size) {
        const amount = Math.floor(Math.abs(diff) / size)
        return `${amount} ${unit}${amount === 1 ? '' : 's'} ${diff < 0 ? 'from now' : 'ago'}`
      }
    }

    return 'just now'
  }

  const commitTitle = (message) =>
    String(message || '')
      .split('\n')[0]
      .trim() || 'Untitled commit'

  const commitBody = (message) =>
    String(message || '')
      .split('\n')
      .slice(1)
      .join('\n')
      .trim()

  function avatarHtml(person) {
    const name = person?.name || person?.login || '?'
    const url = safeUrl(person?.url)
    const avatar = safeUrl(person?.avatar)
    const inner = avatar
      ? `<img src="${escapeHtml(avatar)}" alt="" />`
      : escapeHtml(name.slice(0, 1).toUpperCase())

    if (url) {
      return `<a class="patch-avatar" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(name)}">${inner}</a>`
    }

    return `<span class="patch-avatar">${inner}</span>`
  }

  function commitHtml(item) {
    const author = item.author || {}
    const committer = item.committer || null
    const authorLabel = author.login || author.name || 'Unknown'
    const authorUrl = safeUrl(author.url)
    const commitUrl = safeUrl(item.url)
    const date = item.date || ''
    const title = commitTitle(item.message)
    const body = commitBody(item.message)
    const stats = []

    if (item.additions !== null && item.additions !== undefined) {
      stats.push(`<span class="patch-add">+${item.additions}</span>`)
    }
    if (item.deletions !== null && item.deletions !== undefined) {
      stats.push(`<span class="patch-del">−${item.deletions}</span>`)
    }
    if (item.files !== null && item.files !== undefined) {
      stats.push(`<span>${item.files} files</span>`)
    }
    if (item.parents > 1) stats.push(`<span>${item.parents} parents</span>`)
    if (item.comments) stats.push(`<span>${item.comments} comments</span>`)

    return `<article class="patch-card">
      ${avatarHtml(author)}
      <div class="patch-main">
        <div class="patch-meta">
          ${
            authorUrl
              ? `<a href="${escapeHtml(authorUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(authorLabel)}</a>`
              : `<strong>${escapeHtml(authorLabel)}</strong>`
          }
          <span>committed</span>
          ${
            date
              ? `<time datetime="${escapeHtml(date)}" title="${escapeHtml(fullDate(date))}">${escapeHtml(timeAgo(date))}</time>`
              : ''
          }
          ${
            committer?.login && committer.login !== author.login
              ? `<span>· via ${escapeHtml(committer.login)}</span>`
              : ''
          }
          ${item.verified ? '<span class="patch-verified">Verified</span>' : ''}
        </div>
        <h3>${escapeHtml(title)}</h3>
        ${body ? `<p>${escapeHtml(body)}</p>` : ''}
        <div class="patch-footer">
          ${
            commitUrl
              ? `<a class="patch-sha" href="${escapeHtml(commitUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.shortSha)}</a>`
              : `<span class="patch-sha">${escapeHtml(item.shortSha)}</span>`
          }
          ${stats.join('')}
        </div>
      </div>
    </article>`
  }

  FCRAFT.pages.patchnotes = {
    id: 'patchnotes',
    label: 'Patch notes',
    icon: 'history',

    render() {
      return pageShell({
        title: 'Patch notes',
        subtitle:
          'Live commits from <a class="patch-repo-link" href="https://github.com/forzayt/FCRAFT/commits/main/" target="_blank" rel="noopener noreferrer">forzayt/FCRAFT</a> on main.',
        body: `<div class="patch-actions">
            <button class="pill-btn" type="button" data-patch-refresh>Refresh</button>
          </div>
          <p class="patch-empty" data-patch-empty hidden>No commits found.</p>
          <div class="stack patch-list" data-patch-list></div>`
      })
    },

    mount(root) {
      const api = window.fcraft?.patchnotes
      const list = root.querySelector('[data-patch-list]')
      const empty = root.querySelector('[data-patch-empty]')
      const refresh = root.querySelector('[data-patch-refresh]')
      if (!list || !empty) return

      if (refreshTimer) {
        clearInterval(refreshTimer)
        refreshTimer = null
      }

      const showError = () => {
        list.innerHTML = '<p class="patch-loading">Could not load commits.</p>'
        FCRAFT.toast.error('Could not load patch notes.')
      }

      const load = async (force = false, silent = false) => {
        if (!silent) list.innerHTML = '<p class="patch-loading">Fetching commits…</p>'
        const items = api ? await api.list(force) : []

        if (!items.length) {
          list.innerHTML = ''
          empty.hidden = false
          return
        }

        empty.hidden = true
        list.innerHTML = items.map(commitHtml).join('')
      }

      if (refresh) {
        refresh.addEventListener('click', async () => {
          refresh.disabled = true
          try {
            await load(true)
          } catch {
            showError()
          } finally {
            refresh.disabled = false
          }
        })
      }

      load().catch(showError)
      refreshTimer = setInterval(() => load(false, true).catch(() => {}), 15 * 60 * 1000)
    }
  }
})()
