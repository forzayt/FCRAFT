(function () {
  const { icon, pageShell } = FCRAFT

  let unsubscribeWorlds = null

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char])

  function confirmDelete(name) {
    return new Promise((resolve) => {
      const overlay = document.createElement('div')
      overlay.className = 'confirm-overlay'
      overlay.innerHTML = `<div class="confirm-card" role="dialog" aria-modal="true" aria-labelledby="world-delete-title">
        <h3 id="world-delete-title">Delete world?</h3>
        <p>This permanently deletes the save <strong>${escapeHtml(name)}</strong> and everything inside it.</p>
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

  FCRAFT.pages.worlds = {
    id: 'worlds',
    label: 'Worlds',
    icon: 'servers',

    render() {
      return pageShell({
        title: 'Worlds',
        subtitle: 'Your Minecraft saves.',
        body: `<p class="worlds-empty" data-worlds-empty hidden>No worlds found.</p>
          <div class="stack" data-world-list></div>`
      })
    },

    mount(root) {
      const api = window.fcraft?.worlds
      const listEl = root.querySelector('[data-world-list]')
      const emptyEl = root.querySelector('[data-worlds-empty]')
      if (!listEl || !emptyEl) return

      const load = async () => {
        const names = api ? await api.list() : []
        listEl.innerHTML = names
          .map(
            (name) => `<article class="row-card">
              <span class="server-badge">${icon('servers')}</span>
              <div class="grow">
                <strong>${escapeHtml(name)}</strong>
              </div>
              <button class="world-delete" type="button" data-delete="${escapeHtml(name)}" aria-label="Delete ${escapeHtml(name)}">
                ${icon('trash', 'ico ico--nav')}
              </button>
            </article>`
          )
          .join('')
        emptyEl.hidden = names.length !== 0
      }

      if (unsubscribeWorlds) {
        unsubscribeWorlds()
        unsubscribeWorlds = null
      }
      if (api?.onChange) {
        unsubscribeWorlds = api.onChange(() => {
          load().catch(() => FCRAFT.toast.error('Could not refresh worlds.'))
        })
      }

      listEl.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-delete]')
        if (!button || !api) return

        const name = button.dataset.delete
        if (!(await confirmDelete(name))) return

        button.disabled = true
        try {
          await api.remove(name)
          await load()
          FCRAFT.toast.success(`World "${name}" deleted.`)
        } catch (error) {
          FCRAFT.toast.error(error.message || 'Could not delete the world.')
          button.disabled = false
        }
      })

      load().catch(() => FCRAFT.toast.error('Could not load worlds.'))
    }
  }
})()
