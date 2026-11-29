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

  function closePreview() {
    if (!activeOverlay) return

    const overlay = activeOverlay
    activeOverlay = null
    document.removeEventListener('keydown', overlay._onKey)
    overlay.remove()
  }

  async function openPreview(name) {
    const api = window.fcraft?.screenshots
    if (!api?.get) {
      FCRAFT.toast.error('Screenshot preview is unavailable in this window.')
      return
    }

    let src

    try {
      src = await api.get(name)
    } catch (error) {
      FCRAFT.toast.error(error.message || 'Could not open that screenshot.')
      return
    }

    closePreview()

    const overlay = document.createElement('div')
    overlay.className = 'shot-overlay'
    overlay.innerHTML = `<div class="shot-viewer" role="dialog" aria-modal="true" aria-label="${escapeHtml(name)}">
      <button class="shot-close" type="button" aria-label="Close preview">${icon('winClose', 'ico ico--sm')}</button>
      <img src="${src}" alt="${escapeHtml(name)}" />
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
        const items = api ? await api.list() : []
        grid.innerHTML = items
          .map(
            (item) => `<article class="screenshot-card">
              <button class="screenshot-open" type="button" data-shot="${escapeHtml(item.name)}" aria-label="View ${escapeHtml(item.name)}">
                <img src="${item.thumb}" alt="${escapeHtml(item.name)}" />
                <span>${escapeHtml(item.name)}</span>
              </button>
              <button class="screenshot-download" type="button" data-download="${escapeHtml(item.name)}" aria-label="Download ${escapeHtml(item.name)}">
                ${icon('download', 'ico ico--nav')}
              </button>
            </article>`
          )
          .join('')
        empty.hidden = items.length !== 0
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

      grid.addEventListener('click', async (event) => {
        const download = event.target.closest('[data-download]')
        if (download) {
          if (!api?.download) {
            FCRAFT.toast.error('Download is unavailable in this window.')
            return
          }

          const name = download.dataset.download
          download.disabled = true

          try {
            if (await api.download(name)) FCRAFT.toast.success(`Saved ${name}.`)
          } catch (error) {
            FCRAFT.toast.error(error.message || 'Could not download the screenshot.')
          } finally {
            download.disabled = false
          }
          return
        }

        const card = event.target.closest('[data-shot]')
        if (!card) return
        openPreview(card.dataset.shot)
      })

      load().catch(() => FCRAFT.toast.error('Could not load screenshots.'))
    }
  }
})()
