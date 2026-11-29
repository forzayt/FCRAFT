(function () {
  const { icon, pageShell } = FCRAFT

  const PER_PAGE = 5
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

  function commitHtml(item, index) {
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

    return `<article class="patch-card" style="--i:${index}">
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
          <div class="stack patch-list" data-patch-list></div>
          <div class="patch-pagination" data-patch-pagination hidden>
            <button class="patch-page-btn" type="button" data-patch-prev aria-label="Previous page">${icon('chevronLeft', 'ico ico--sm')}</button>
            <span class="patch-page-label" data-patch-page-label></span>
            <button class="patch-page-btn" type="button" data-patch-next aria-label="Next page">${icon('chevronRight', 'ico ico--sm')}</button>
          </div>`
      })
    },

    mount(root) {
      const api = window.fcraft?.patchnotes
      const list = root.querySelector('[data-patch-list]')
      const empty = root.querySelector('[data-patch-empty]')
      const refresh = root.querySelector('[data-patch-refresh]')
      const pager = root.querySelector('[data-patch-pagination]')
      const prev = root.querySelector('[data-patch-prev]')
      const next = root.querySelector('[data-patch-next]')
      const pageLabel = root.querySelector('[data-patch-page-label]')
      if (!list || !empty || !pager || !prev || !next || !pageLabel) return

      if (refreshTimer) {
        clearInterval(refreshTimer)
        refreshTimer = null
      }

      let commits = []
      let page = 1
      let transitionTimer = null

      const pageCount = () => Math.max(1, Math.ceil(commits.length / PER_PAGE))

      const updatePager = () => {
        const total = pageCount()
        pager.hidden = commits.length <= PER_PAGE
        prev.disabled = page <= 1
        next.disabled = page >= total
        pageLabel.textContent = `Page ${page} of ${total}`
      }

      const renderPage = (animate) => {
        const start = (page - 1) * PER_PAGE
        const html = commits.slice(start, start + PER_PAGE).map(commitHtml).join('')
        clearTimeout(transitionTimer)

        if (!animate) {
          list.innerHTML = html
          list.classList.remove('is-leaving')
        } else {
          list.classList.add('is-leaving')
          transitionTimer = setTimeout(() => {
            list.innerHTML = html
            list.classList.remove('is-leaving')
          }, 160)
        }

        updatePager()
      }

      const showError = () => {
        clearTimeout(transitionTimer)
        list.classList.remove('is-leaving')
        list.innerHTML = '<p class="patch-loading">Could not load commits.</p>'
        pager.hidden = true
        FCRAFT.toast.error('Could not load patch notes.')
      }

      const load = async (force = false, silent = false) => {
        if (!silent) {
          clearTimeout(transitionTimer)
          list.classList.add('is-leaving')
          list.innerHTML = '<p class="patch-loading">Fetching commits…</p>'
        }

        commits = api ? await api.list(force) : []

        if (!commits.length) {
          clearTimeout(transitionTimer)
          list.classList.remove('is-leaving')
          list.innerHTML = ''
          empty.hidden = false
          pager.hidden = true
          return
        }

        empty.hidden = true
        page = Math.min(page, pageCount())
        renderPage(!silent)
      }

      pager.addEventListener('click', (event) => {
        if (event.target.closest('[data-patch-prev]')) {
          if (page <= 1) return
          page -= 1
        } else if (event.target.closest('[data-patch-next]')) {
          if (page >= pageCount()) return
          page += 1
        } else {
          return
        }

        renderPage(true)
        root.scrollTo?.({ top: 0, behavior: 'smooth' })
      })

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
