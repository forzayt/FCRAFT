(function () {
  const { icon, pageShell } = FCRAFT

  let unsubscribeScreenshots = null
  let unsubscribeSyncStatus = null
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

  function confirmDelete(name) {
    return new Promise((resolve) => {
      const overlay = document.createElement('div')
      overlay.className = 'confirm-overlay'
      overlay.innerHTML = `<div class="confirm-card" role="dialog" aria-modal="true" aria-labelledby="shot-delete-title">
        <h3 id="shot-delete-title">Delete screenshot?</h3>
        <p>This permanently deletes <strong>${escapeHtml(name)}</strong>.</p>
        <div class="confirm-actions">
          <button class="btn btn-ghost" type="button" data-cancel>Cancel</button>
          <button class="btn btn-danger" type="button" data-confirm>Delete</button>
        </div>
      </div>`
      document.body.appendChild(overlay)

      const finish = (value) => {
        document.removeEventListener('keydown', onKey)
        overlay.remove()
        resolve(value)
      }
      const onKey = (event) => {
        if (event.key === 'Escape') finish(false)
      }

      document.addEventListener('keydown', onKey)
      overlay.querySelector('[data-cancel]').addEventListener('click', () => finish(false))
      overlay.querySelector('[data-cancel]').focus()
      overlay.querySelector('[data-confirm]').addEventListener('click', () => finish(true))
      overlay.addEventListener('click', (event) => {
        if (event.target === overlay) finish(false)
      })
    })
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

  function applySyncStatus(status, el) {
    if (!el) return

    const label = el.querySelector('[data-sync-label]')
    const state = status?.state || 'off'
    el.dataset.state = state
    if (label) label.textContent = status?.message || 'Sync off'
    el.title = status?.detail || status?.message || ''
  }

  FCRAFT.pages.screenshots = {
    id: 'screenshots',
    label: 'Screenshots',
    icon: 'image',

    render() {
      return pageShell({
        title: 'Screenshots',
        subtitle: 'Images saved by Minecraft.',
        headRight: `<div class="page-head-actions">
          <button class="pill-btn" type="button" data-sync-now>Sync</button>
          <div class="sync-status" data-sync-status data-state="off"><i aria-hidden="true"></i><span data-sync-label>Sync off</span></div>
        </div>`,
        body: `<p class="screenshots-hint">In game, press <kbd>F2</kbd> to take a screenshot.</p>
          <p class="screenshots-empty" data-screenshots-empty hidden>No screenshots yet.</p>
          <div class="screenshot-grid" data-screenshot-grid></div>`
      })
    },

    mount(root) {
      const api = window.fcraft?.screenshots
      const grid = root.querySelector('[data-screenshot-grid]')
      const empty = root.querySelector('[data-screenshots-empty]')
      const statusEl = root.querySelector('[data-sync-status]')
      const syncButton = root.querySelector('[data-sync-now]')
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
              <button class="screenshot-delete" type="button" data-delete="${escapeHtml(item.name)}" aria-label="Delete ${escapeHtml(item.name)}">
                ${icon('trash', 'ico ico--nav')}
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

      if (unsubscribeSyncStatus) {
        unsubscribeSyncStatus()
        unsubscribeSyncStatus = null
      }
      if (api?.onSyncStatus) {
        unsubscribeSyncStatus = api.onSyncStatus((status) => applySyncStatus(status, statusEl))
      }
      if (api?.status) {
        api.status().then((status) => applySyncStatus(status, statusEl)).catch(() => {})
      }

      if (syncButton) {
        syncButton.addEventListener('click', async () => {
          if (!api?.sync) {
            FCRAFT.toast.error('Sync is unavailable in this window.')
            return
          }

          syncButton.disabled = true
          try {
            await api.sync()
            await load()
          } catch (error) {
            FCRAFT.toast.error(error.message || 'Could not sync screenshots.')
          } finally {
            syncButton.disabled = false
          }
        })
      }

      grid.addEventListener('click', async (event) => {
        const remove = event.target.closest('[data-delete]')
        if (remove) {
          if (!api?.remove) {
            FCRAFT.toast.error('Delete is unavailable in this window.')
            return
          }

          const name = remove.dataset.delete
          if (!(await confirmDelete(name))) return

          remove.disabled = true
          try {
            await api.remove(name)
            await load()
            FCRAFT.toast.success(`Screenshot "${name}" deleted.`)
          } catch (error) {
            FCRAFT.toast.error(error.message || 'Could not delete the screenshot.')
            remove.disabled = false
          }
          return
        }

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
