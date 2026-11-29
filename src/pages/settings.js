(function () {
  const { icon, pageShell, switchControl, bindSwitches } = FCRAFT

  let unsubscribeJava = null
  let unsubscribeMinecraft = null
  let unsubscribeWalls = null
  let minecraftInfo = null

  const progressEls = (root, prefix) => ({
    progress: root.querySelector(`[data-${prefix}-progress]`),
    fill: root.querySelector(`[data-${prefix}-fill]`),
    percent: root.querySelector(`[data-${prefix}-percent]`),
    stage: root.querySelector(`[data-${prefix}-stage]`)
  })

  const beginProgress = (els) => {
    els.progress.hidden = false
    els.fill.style.width = '0%'
    els.percent.textContent = '0%'
    els.stage.textContent = 'Preparing…'
  }

  const formatBytes = (value) => {
    const bytes = Number(value) || 0
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1048576).toFixed(1)} MB`
  }

  const setProgress = (els, update) => {
    const value = Math.min(100, Math.max(0, Number(update.percent) || 0))
    els.fill.style.width = `${value}%`
    els.percent.textContent = `${value}%`
    els.stage.textContent = update.detail
      ? `${update.stage} · ${update.detail}`
      : update.stage
  }

  FCRAFT.pages.settings = {
    id: 'settings',
    label: 'Settings',
    icon: 'settings',

    render() {
      return pageShell({
        title: 'Settings',
        subtitle: 'Manage sync and launcher preferences.',
        body: `<div class="stack">
          <div class="row-card">
            <span class="cloud-badge">${icon('cloud', 'ico ico--nav')}</span>
            <div class="grow">
              <strong>Cloud sync</strong>
              <small>Keep your world data in sync.</small>
            </div>
            <div class="java-actions">
              <button class="pill-btn" type="button" data-cloud-sync>Sync</button>
            </div>
          </div>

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

          <div class="row-card">
            <div class="grow">
              <strong>Wallpaper</strong>
              <small data-wallpaper-label></small>
            </div>
            <div class="java-actions">
              <button class="pill-btn" type="button" data-wallpaper-change>Change</button>
            </div>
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

          <div class="row-card java-row">
            <div class="grow">
              <strong>Minecraft</strong>
              <small data-mc-status>Checking…</small>
              <div class="java-progress" data-mc-progress hidden>
                <div class="java-progress-track">
                  <div class="java-progress-fill" data-mc-fill></div>
                </div>
                <div class="java-progress-meta">
                  <span data-mc-stage>Preparing…</span>
                  <span data-mc-percent>0%</span>
                </div>
              </div>
            </div>
            <div class="java-actions">
              <button class="pill-btn" type="button" data-mc-install hidden>Install Minecraft</button>
              <span class="java-ready" data-mc-ready hidden>Ready</span>
              <button class="pill-btn pill-btn--danger" type="button" data-mc-uninstall hidden>Uninstall</button>
            </div>
          </div>

          <div class="row-card">
            <div class="grow">
              <strong>Wallpaper cache</strong>
              <small data-cache-size>Calculating…</small>
            </div>
            <div class="java-actions">
              <button class="pill-btn pill-btn--danger" type="button" data-cache-clear>Delete cache</button>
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
      if (unsubscribeMinecraft) {
        unsubscribeMinecraft()
        unsubscribeMinecraft = null
      }
      if (unsubscribeWalls) {
        unsubscribeWalls()
        unsubscribeWalls = null
      }

      const syncButton = root.querySelector('[data-cloud-sync]')

      if (syncButton) {
        syncButton.addEventListener('click', () => {
          if (document.querySelector('[data-cloud-sync-overlay]')) return

          const overlay = document.createElement('div')
          overlay.className = 'confirm-overlay cloud-sync-overlay'
          overlay.dataset.cloudSyncOverlay = 'true'
          overlay.innerHTML = `<div class="confirm-card sync-card" role="dialog" aria-modal="true" aria-labelledby="sync-title">
            <h3 id="sync-title">Cloud sync</h3>
            <p>Add your GitHub access token to sync with GitHub.</p>
            <label class="sync-label" for="gh-token">GitHub access token</label>
            <input id="gh-token" class="text-input" type="password" placeholder="ghp_..." autocomplete="off" spellcheck="false" data-sync-token />
            <div class="confirm-actions">
              <button class="btn btn-ghost" type="button" data-sync-cancel>Cancel</button>
              <button class="btn btn-primary" type="button" data-sync-save>Sync</button>
            </div>
          </div>`
          document.body.appendChild(overlay)

          const input = overlay.querySelector('[data-sync-token]')

          const close = () => {
            document.removeEventListener('keydown', onKey)
            overlay.remove()
          }
          const onKey = (event) => {
            if (event.key === 'Escape') close()
          }

          const save = async () => {
            const token = input?.value.trim()
            if (!token) {
              FCRAFT.toast.error('Enter a GitHub access token.')
              input?.focus()
              return
            }

            if (!window.fcraft?.user?.saveToken) {
              FCRAFT.toast.error('Saving is unavailable in this window.')
              return
            }

            try {
              await window.fcraft.user.saveToken(token)
              close()
              FCRAFT.toast.success('GitHub access token saved.')
            } catch (error) {
              FCRAFT.toast.error(error.message || 'Could not save the token.')
            }
          }

          document.addEventListener('keydown', onKey)
          overlay.querySelector('[data-sync-cancel]').addEventListener('click', close)
          overlay.querySelector('[data-sync-save]').addEventListener('click', save)
          overlay.addEventListener('click', (event) => {
            if (event.target === overlay) close()
          })
          input?.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') save()
          })
          input?.focus()
        })
      }

      const wallpaperLabel = root.querySelector('[data-wallpaper-label]')
      const wallpaperButton = root.querySelector('[data-wallpaper-change]')

      if (wallpaperLabel) wallpaperLabel.textContent = FCRAFT.wallpaper.get()
      if (wallpaperButton) {
        wallpaperButton.addEventListener('click', async () => {
          await FCRAFT.wallpaper.openPicker()
          if (wallpaperLabel) wallpaperLabel.textContent = FCRAFT.wallpaper.get()
        })
      }

      const cacheLabel = root.querySelector('[data-cache-size]')
      const cacheButton = root.querySelector('[data-cache-clear]')
      const cacheApi = window.fcraft?.walls

      const refreshCacheSize = async () => {
        if (!cacheLabel || !cacheApi?.cacheInfo) return
        try {
          const info = await cacheApi.cacheInfo()
          cacheLabel.textContent = info.count
            ? `${formatBytes(info.bytes)} · ${info.count} videos`
            : 'Empty'
        } catch {
          cacheLabel.textContent = 'Could not read cache'
        }
      }

      refreshCacheSize()

      if (cacheApi?.onProgress) {
        unsubscribeWalls = cacheApi.onProgress(({ percent }) => {
          if (percent >= 100) refreshCacheSize()
        })
      }

      if (cacheButton && cacheApi?.clear) {
        cacheButton.addEventListener('click', () => {
          const overlay = document.createElement('div')
          overlay.className = 'confirm-overlay'
          overlay.innerHTML = `<div class="confirm-card" role="dialog" aria-modal="true" aria-labelledby="cache-clear-title">
            <h3 id="cache-clear-title">Delete wallpaper cache?</h3>
            <p>This removes every downloaded wallpaper from the launcher. They will be downloaded again the next time they are used.</p>
            <div class="confirm-actions">
              <button class="btn btn-ghost" type="button" data-cancel>Cancel</button>
              <button class="btn btn-danger" type="button" data-confirm>Delete</button>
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
            cacheButton.disabled = true

            try {
              await cacheApi.clear()
              FCRAFT.toast.success('Wallpaper cache deleted.')
              await refreshCacheSize()
            } catch (error) {
              FCRAFT.toast.error(error.message || 'Could not delete the cache.')
            } finally {
              cacheButton.disabled = false
            }
          })
        })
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

          const els = progressEls(root, 'java')
          beginProgress(els)
          const offProgress = api.onProgress((update) => setProgress(els, update))

          try {
            await api.uninstall()
            showJava(await api.check())
          } catch (error) {
            javaStatus.textContent = `Uninstall failed: ${error.message || error}`
            javaReady.hidden = false
            javaUninstall.hidden = false
          } finally {
            els.progress.hidden = true
            offProgress()
            javaUninstall.disabled = false
          }
        })
      })

      // ---- Minecraft ----------------------------------------------------

      const mcStatus = root.querySelector('[data-mc-status]')
      const mcButton = root.querySelector('[data-mc-install]')
      const mcReady = root.querySelector('[data-mc-ready]')
      const mcUninstall = root.querySelector('[data-mc-uninstall]')
      const mcProgress = root.querySelector('[data-mc-progress]')
      const mcFill = root.querySelector('[data-mc-fill]')
      const mcStage = root.querySelector('[data-mc-stage]')
      const mcPercent = root.querySelector('[data-mc-percent]')
      const mcApi = window.fcraft?.minecraft

      const showMinecraft = (info) => {
        minecraftInfo = info

        if (!mcApi || !info || !info.installed) {
          mcStatus.textContent = mcApi ? 'Not installed' : 'Minecraft check unavailable'
          mcButton.hidden = !mcApi
          mcReady.hidden = true
          mcUninstall.hidden = true
          return
        }

        mcStatus.textContent = `Installed · ${info.version || 'Minecraft'}`
        mcButton.hidden = true
        mcReady.hidden = false
        mcUninstall.hidden = false
      }

      if (mcApi) {
        mcApi.check().then(showMinecraft).catch(() => {
          mcStatus.textContent = 'Could not check Minecraft'
          mcButton.hidden = false
        })
      } else {
        showMinecraft(null)
      }

      mcButton.addEventListener('click', async () => {
        if (!mcApi) return

        mcButton.disabled = true
        mcButton.textContent = 'Installing…'
        mcStatus.textContent = 'Installing Minecraft…'
        mcProgress.hidden = false
        mcFill.style.width = '0%'
        mcPercent.textContent = '0%'
        mcStage.textContent = 'Preparing…'

        unsubscribeMinecraft = mcApi.onProgress((update) => {
          const value = Math.min(100, Math.max(0, Number(update.percent) || 0))
          mcFill.style.width = `${value}%`
          mcPercent.textContent = `${value}%`
          mcStage.textContent = update.detail
            ? `${update.stage} · ${update.detail}`
            : update.stage
        })

        try {
          showMinecraft(await mcApi.install())
          mcProgress.hidden = true
        } catch (error) {
          mcStatus.textContent = `Install failed: ${error.message || error}`
          mcProgress.hidden = true
        } finally {
          mcButton.disabled = false
          mcButton.textContent = 'Install Minecraft'
          if (unsubscribeMinecraft) {
            unsubscribeMinecraft()
            unsubscribeMinecraft = null
          }
        }
      })

      mcUninstall.addEventListener('click', () => {
        const overlay = document.createElement('div')
        overlay.className = 'confirm-overlay'
        overlay.innerHTML = `<div class="confirm-card" role="dialog" aria-modal="true" aria-labelledby="mc-uninstall-title">
          <h3 id="mc-uninstall-title">Uninstall Minecraft?</h3>
          <p>This removes the Minecraft client and its version folder. Saves, mods and other versions are left alone. You can install it again any time.</p>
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

          mcUninstall.disabled = true
          mcReady.hidden = true
          mcStatus.textContent = 'Uninstalling Minecraft…'

          const els = progressEls(root, 'mc')
          beginProgress(els)
          const offProgress = mcApi.onProgress((update) => setProgress(els, update))

          try {
            await mcApi.uninstall(minecraftInfo)
            showMinecraft(await mcApi.check())
          } catch (error) {
            mcStatus.textContent = `Uninstall failed: ${error.message || error}`
            mcReady.hidden = false
            mcUninstall.hidden = false
          } finally {
            els.progress.hidden = true
            offProgress()
            mcUninstall.disabled = false
          }
        })
      })
    }
  }
})()
