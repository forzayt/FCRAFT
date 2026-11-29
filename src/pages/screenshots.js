(function () {
  const { icon, pageShell } = FCRAFT

  let unsubscribeScreenshots = null
  let activeOverlay = null

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char])

  const shotUrl = (name) => `screenshot:///${encodeURIComponent(name)}`

  function closePreview() {
    if (!activeOverlay) return

    const overlay = activeOverlay
    activeOverlay = null
    document.removeEventListener('keydown', overlay._onKey)
    overlay.remove()
  }

  function openPreview(name) {
    closePreview()

    const overlay = document.createElement('div')
    overlay.className = 'shot-overlay'
    overlay.innerHTML = `<div class="shot-viewer" role="dialog" aria-modal="true" aria-label="${escapeHtml(name)}">
      <button class="shot-close" type="button" aria-label="Close preview">${icon('winClose', 'ico ico--sm')}</button>
      <img src="${shotUrl(name)}" alt="${escapeHtml(name)}" />
      <span>${escapeHtml(name)}</span>
    </div>`
    document.body.appendChild(overlay)
    activeOverlay = overlay

    const onKey = (event) => {
      if (event.key === 'Escape') closePreview()
    }
    overlay._onKey = onKey
    document.addEventListener('keydown', onKey)

    overlay.querySelector('.shot-close').addEventListener('click', closePreview)
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) closePreview()
    })
    overlay.querySelector('.shot-close').focus()
  }

  FCRAFT.pages.screenshots = {
    id: 'screenshots',
    label: 'Screenshots',
    icon: 'image',

    render() {
      return pageShell({
        title: 'Screenshots',
        subtitle: 'Images saved by Minecraft.',
        body: `<p class="screenshots-hint">In game, press <kbd>F2</kbd> to take a screenshot.</p>
          <p class="screenshots-empty" data-screenshots-empty hidden>No screenshots yet.</p>
          <div class="screenshot-grid" data-screenshot-grid></div>`
      })
    },

    mount(root) {
      const api = window.fcraft?.screenshots
      const grid = root.querySelector('[data-screenshot-grid]')
      const empty = root.querySelector('[data-screenshots-empty]')
      if (!grid || !empty) return

      const load = async () => {
        const names = api ? await api.list() : []
        grid.innerHTML = names
          .map(
            (name) => `<button class="screenshot-card" type="button" data-shot="${escapeHtml(name)}" aria-label="View ${escapeHtml(name)}">
              <img src="${shotUrl(name)}" alt="${escapeHtml(name)}" loading="lazy" />
              <span>${escapeHtml(name)}</span>
            </button>`
          )
          .join('')
        empty.hidden = names.length !== 0
      }

      if (unsubscribeScreenshots) {
        unsubscribeScreenshots()
        unsubscribeScreenshots = null
      }
      if (api?.onChange) {
        unsubscribeScreenshots = api.onChange(() => {
          load().catch(() => FCRAFT.toast.error('Could not refresh screenshots.'))
        })
      }

      grid.addEventListener('click', (event) => {
        const card = event.target.closest('[data-shot]')
        if (!card) return
        openPreview(card.dataset.shot)
      })

      load().catch(() => FCRAFT.toast.error('Could not load screenshots.'))
    }
  }
})()
