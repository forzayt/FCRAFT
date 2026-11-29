(function () {
  const { pageShell, switchControl, bindSwitches } = FCRAFT

  let unsubscribeJava = null

  FCRAFT.pages.settings = {
    id: 'settings',
    label: 'Settings',
    icon: 'settings',

    render() {
      return pageShell({
        title: 'Settings',
        subtitle: 'Adjust the launcher background.',
        body: `<div class="stack">
          <div class="row-card">
            <div class="grow">
              <strong>Background music</strong>
              <small data-bgm-label>${FCRAFT.audio.isMuted() ? 'Muted' : 'Playing'}</small>
            </div>
            ${switchControl({ checked: !FCRAFT.audio.isMuted(), name: 'bgm' })}
          </div>

          <div class="row-card">
            <div class="grow">
              <strong>Background transparency</strong>
              <small data-bg-label>${FCRAFT.background.get()}% transparent</small>
            </div>
            <input class="range" type="range" min="0" max="100" value="${FCRAFT.background.get()}" data-bg-transparency />
          </div>

          <div class="row-card java-row">
            <div class="grow">
              <strong>Java runtime</strong>
              <small data-java-status>Checking…</small>
              <div class="java-progress" data-java-progress hidden>
                <div class="java-progress-track">
                  <div class="java-progress-fill" data-java-fill></div>
                </div>
                <div class="java-progress-meta">
                  <span data-java-stage>Preparing…</span>
                  <span data-java-percent>0%</span>
                </div>
              </div>
            </div>
            <div class="java-actions">
              <button class="pill-btn" type="button" data-java-install hidden>Install Java</button>
              <span class="java-ready" data-java-ready hidden>Ready</span>
              <button class="pill-btn pill-btn--danger" type="button" data-java-uninstall hidden>Uninstall</button>
            </div>
          </div>
        </div>`
      })
    },

    mount(root) {
      if (unsubscribeJava) {
        unsubscribeJava()
        unsubscribeJava = null
      }

      bindSwitches(root, (name, enabled) => {
        if (name !== 'bgm') return

        const shouldMute = !enabled
        if (FCRAFT.audio.isMuted() !== shouldMute) FCRAFT.audio.toggle()

        const label = root.querySelector('[data-bgm-label]')
        if (label) label.textContent = shouldMute ? 'Muted' : 'Playing'
      })

      const bgRange = root.querySelector('[data-bg-transparency]')
      const bgLabel = root.querySelector('[data-bg-label]')

      if (bgRange && bgLabel) {
        bgRange.addEventListener('input', () => {
          const value = FCRAFT.background.set(bgRange.value)
          bgLabel.textContent = `${value}% transparent`
        })
      }

      const javaStatus = root.querySelector('[data-java-status]')
      const javaButton = root.querySelector('[data-java-install]')
      const javaReady = root.querySelector('[data-java-ready]')
      const javaUninstall = root.querySelector('[data-java-uninstall]')
      const javaProgress = root.querySelector('[data-java-progress]')
      const javaFill = root.querySelector('[data-java-fill]')
      const javaStage = root.querySelector('[data-java-stage]')
      const javaPercent = root.querySelector('[data-java-percent]')
      const api = window.fcraft?.java

      const showJava = (info) => {
        if (!api || !info || !info.installed) {
          javaStatus.textContent = api ? 'Not installed' : 'Java check unavailable'
          javaButton.hidden = !api
          javaReady.hidden = true
          javaUninstall.hidden = true
          return
        }

        javaStatus.textContent = `Installed · ${info.version || 'Java'}`
        javaButton.hidden = true
        javaReady.hidden = false
        // Only the launcher-managed copy can be removed from here.
        javaUninstall.hidden = info.source !== 'launcher'
      }

      if (api) {
        api.check().then(showJava).catch(() => {
          javaStatus.textContent = 'Could not check Java'
          javaButton.hidden = false
        })
      } else {
        showJava(null)
      }

      javaButton.addEventListener('click', async () => {
        if (!api) return

        javaButton.disabled = true
        javaButton.textContent = 'Installing…'
        javaStatus.textContent = 'Installing Java…'
        javaProgress.hidden = false
        javaFill.style.width = '0%'
        javaPercent.textContent = '0%'
        javaStage.textContent = 'Preparing…'

        unsubscribeJava = api.onProgress((update) => {
          const value = Math.min(100, Math.max(0, Number(update.percent) || 0))
          javaFill.style.width = `${value}%`
          javaPercent.textContent = `${value}%`
          javaStage.textContent = update.detail
            ? `${update.stage} · ${update.detail}`
            : update.stage
        })

        try {
          showJava(await api.install())
          javaProgress.hidden = true
        } catch (error) {
          javaStatus.textContent = `Install failed: ${error.message || error}`
          javaProgress.hidden = true
        } finally {
          javaButton.disabled = false
          javaButton.textContent = 'Install Java'
          if (unsubscribeJava) {
            unsubscribeJava()
            unsubscribeJava = null
          }
        }
      })

      javaUninstall.addEventListener('click', () => {
        const overlay = document.createElement('div')
        overlay.className = 'confirm-overlay'
        overlay.innerHTML = `<div class="confirm-card" role="dialog" aria-modal="true" aria-labelledby="java-uninstall-title">
          <h3 id="java-uninstall-title">Uninstall Java?</h3>
          <p>This removes the Java runtime installed by the launcher. You can install it again any time.</p>
          <div class="confirm-actions">
            <button class="btn btn-ghost" type="button" data-cancel>Cancel</button>
            <button class="btn btn-danger" type="button" data-confirm>Uninstall</button>
          </div>
        </div>`
        document.body.appendChild(overlay)

        const cleanup = () => {
          document.removeEventListener('keydown', onKey)
          overlay.remove()
        }
        const onKey = (event) => {
          if (event.key === 'Escape') cleanup()
        }
        document.addEventListener('keydown', onKey)

        overlay.querySelector('[data-cancel]').addEventListener('click', cleanup)
        overlay.querySelector('[data-cancel]').focus()
        overlay.addEventListener('click', (event) => {
          if (event.target === overlay) cleanup()
        })
        overlay.querySelector('[data-confirm]').addEventListener('click', async () => {
          cleanup()

          javaUninstall.disabled = true
          javaReady.hidden = true
          javaStatus.textContent = 'Uninstalling Java…'

          try {
            await api.uninstall()
            showJava(await api.check())
          } catch (error) {
            javaStatus.textContent = `Uninstall failed: ${error.message || error}`
            javaReady.hidden = false
            javaUninstall.hidden = false
          } finally {
            javaUninstall.disabled = false
          }
        })
      })
    }
  }
})()
