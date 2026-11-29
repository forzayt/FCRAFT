(function () {
  const { icon, pageShell } = FCRAFT

  let unsubscribeGame = null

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
        <p>This permanently deletes the folder <strong>${escapeHtml(name)}</strong> and everything inside it.</p>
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
        subtitle: 'Pick a world and jump straight in.',
        body: `<div class="launch-progress" data-launch-progress hidden>
            <div class="launch-progress-track"><div class="launch-progress-fill" data-launch-fill></div></div>
            <div class="launch-progress-meta">
              <span data-launch-stage>Preparing…</span>
              <span data-launch-percent>0%</span>
            </div>
          </div>
          <p class="worlds-empty" data-worlds-empty hidden>No worlds found.</p>
          <div class="stack" data-world-list></div>`
      })
    },

    mount(root) {
      const api = window.fcraft?.worlds
      const listEl = root.querySelector('[data-world-list]')
      const emptyEl = root.querySelector('[data-worlds-empty]')
      const progressEl = root.querySelector('[data-launch-progress]')
      const progressFill = root.querySelector('[data-launch-fill]')
      const progressStage = root.querySelector('[data-launch-stage]')
      const progressPercent = root.querySelector('[data-launch-percent]')
      const gameApi = window.fcraft?.game
      if (!listEl || !emptyEl) return

      if (unsubscribeGame) {
        unsubscribeGame()
        unsubscribeGame = null
      }
      if (gameApi?.onProgress && progressEl) {
        unsubscribeGame = gameApi.onProgress(({ percent, stage, detail }) => {
          progressEl.hidden = false
          const value = Math.min(100, Math.max(0, Number(percent) || 0))
          progressFill.style.width = `${value}%`
          progressPercent.textContent = `${value}%`
          progressStage.textContent = detail ? `${stage} · ${detail}` : stage
        })
      }

      const hideProgress = () => {
        if (progressEl) progressEl.hidden = true
        if (unsubscribeGame) {
          unsubscribeGame()
          unsubscribeGame = null
        }
      }

      const load = async () => {
        const names = api ? await api.list() : []
        listEl.innerHTML = names
          .map(
            (name) => `<article class="row-card">
              <span class="server-badge">${icon('servers')}</span>
              <div class="grow">
                <strong>${escapeHtml(name)}</strong>
              </div>
              <button class="world-play" type="button" data-play="${escapeHtml(name)}" aria-label="Play ${escapeHtml(name)}">
                ${icon('play', 'ico ico--nav')}
              </button>
              <button class="world-delete" type="button" data-delete="${escapeHtml(name)}" aria-label="Delete ${escapeHtml(name)}">
                ${icon('trash', 'ico ico--nav')}
              </button>
            </article>`
          )
          .join('')
        emptyEl.hidden = names.length !== 0
      }

      listEl.addEventListener('click', async (event) => {
        const play = event.target.closest('[data-play]')
        if (play) {
          if (!gameApi) {
            FCRAFT.toast.error('Game launch is unavailable in this window.')
            return
          }

          const name = play.dataset.play
          play.disabled = true
          if (progressEl) progressEl.hidden = false

          let stopJavaProgress = null
          if (window.fcraft?.java?.onProgress) {
            stopJavaProgress = window.fcraft.java.onProgress(({ percent, stage, detail }) => {
              if (!progressEl) return
              const value = Math.round((Number(percent) || 0) * 0.05)
              progressEl.hidden = false
              progressFill.style.width = `${value}%`
              progressPercent.textContent = `${value}%`
              progressStage.textContent = detail ? `${stage} · ${detail}` : stage
            })
          }

          try {
            const result = await gameApi.launch(name, FCRAFT.username)
            FCRAFT.toast.success(
              result?.quickPlay ? `Launching ${name}.` : `Opening Minecraft for ${name}.`
            )
          } catch (error) {
            FCRAFT.toast.error(error.message || 'Could not launch the world.')
          } finally {
            if (stopJavaProgress) stopJavaProgress()
            hideProgress()
            play.disabled = false
          }
          return
        }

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
