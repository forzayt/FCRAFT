(function () {
  const { icon, avatar, wordmark } = FCRAFT

  let closeProfileMenu = null

  const safeAvatarUrl = (value) => {
    try {
      const url = new URL(String(value || ''))
      if (url.protocol !== 'https:' || url.hostname !== 'avatars.githubusercontent.com') {
        return ''
      }
      return url.href.replace(/"/g, '%22')
    } catch {
      return ''
    }
  }

  const profileAvatar = (className) => {
    const src = safeAvatarUrl(FCRAFT.github?.avatarUrl)
    return src ? `<img class="${className}" src="${src}" alt="" />` : avatar(className)
  }

  const COOLDOWN_MS = 2 * 60 * 1000
  let cooldownUntil = 0
  let cooldownTimer = null

  const formatCooldown = (ms) => {
    const total = Math.max(0, Math.ceil(ms / 1000))
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
  }

  function renderCooldown(play, label) {
    const remaining = cooldownUntil - Date.now()

    if (remaining <= 0) {
      if (cooldownTimer) {
        clearInterval(cooldownTimer)
        cooldownTimer = null
      }
      play.disabled = false
      if (label && play.dataset.launching !== 'true') label.textContent = 'Play Now'
      return
    }

    play.disabled = true
    if (label && play.dataset.launching !== 'true') {
      label.textContent = `Wait ${formatCooldown(remaining)}`
    }
  }

  function startCooldown(play, label) {
    if (cooldownTimer) {
      clearInterval(cooldownTimer)
      cooldownTimer = null
    }

    const tick = () => renderCooldown(play, label)
    tick()
    if (cooldownUntil > Date.now()) cooldownTimer = setInterval(tick, 250)
  }

  const cards = [
    {
      icon: 'bolt',
      tone: 'purple',
      title: 'Quick Play',
      subtitle: 'Jump into your favorite server'
    },
    {
      icon: 'discord',
      tone: 'blurple',
      title: 'Join Discord',
      subtitle: 'Be part of our community',
      url: 'https://discord.gg/DerHE3jJgh'
    }
  ]

  FCRAFT.pages.home = {
    id: 'home',
    label: 'Home',
    icon: 'home',

    render() {
      const actionCards = cards
        .map((card) => {
          const inner = `<span class="action-icon tone-${card.tone}">${icon(card.icon)}</span>
            <span class="action-text">
              <strong>${card.title}</strong>
              <span>${card.subtitle}</span>
            </span>
            ${icon('chevronRight', 'ico ico--sm muted')}`

          return card.url
            ? `<a class="action-card" href="${card.url}" target="_blank" rel="noopener noreferrer">${inner}</a>`
            : `<button class="action-card" type="button">${inner}</button>`
        })
        .join('')

      return `<section class="home">
        <div class="home-top">
          <div class="profile-wrap">
            <button class="profile" type="button" aria-haspopup="menu" aria-expanded="false">
              ${profileAvatar('avatar avatar--profile')}
              <span class="profile-text">
                <strong>${FCRAFT.github?.login || FCRAFT.username || 'Player'}</strong>
                <span class="online"><i></i>Online</span>
              </span>
              ${icon('chevronDown', 'ico ico--sm muted')}
            </button>

            <div class="profile-menu" role="menu" hidden>
              <div class="profile-menu-head">
                <strong>${FCRAFT.github?.login || FCRAFT.username || 'Player'}</strong>
                <span>Signed in</span>
              </div>
              <button class="profile-menu-item" type="button" role="menuitem" data-logout>
                ${icon('exit', 'ico ico--sm')}
                <span>Log out</span>
              </button>
            </div>
          </div>
        </div>

        <div class="hero">
          <p class="eyebrow"><span class="eyebrow-dot"></span>WELCOME BACK</p>
          <h1 class="hero-title">${wordmark()}</h1>
          <p class="hero-tagline">Join the ultimate Minecraft experience!</p>
          <p class="hero-copy">Explore, build, and play with your friends on our amazing community server.</p>
          <div class="hero-actions">
            <button class="btn btn-primary" type="button" data-play>${icon('play', 'ico ico--btn')}<span data-play-label>Play Now</span></button>
          </div>

          <div class="launch-progress" data-launch-progress hidden>
            <div class="launch-progress-track"><div class="launch-progress-fill" data-launch-fill></div></div>
            <div class="launch-progress-meta">
              <span data-launch-stage>Preparing…</span>
              <span data-launch-percent>0%</span>
            </div>
          </div>
        </div>

        <div class="cards">${actionCards}</div>
      </section>`
    },

    mount(root) {
      const play = root.querySelector('[data-play]')
      const label = play?.querySelector('[data-play-label]')
      if (play) startCooldown(play, label)

      if (play) {
        play.addEventListener('click', async () => {
          const game = window.fcraft?.game
          if (!game) {
            FCRAFT.toast.error('Game launch is unavailable in this window.')
            return
          }

          const progressEl = root.querySelector('[data-launch-progress]')
          const fill = root.querySelector('[data-launch-fill]')
          const stage = root.querySelector('[data-launch-stage]')
          const percent = root.querySelector('[data-launch-percent]')

          const update = (value, text, detail) => {
            if (!progressEl || !fill || !stage || !percent) return
            const amount = Math.min(100, Math.max(0, Math.round(Number(value) || 0)))
            progressEl.hidden = false
            fill.style.width = `${amount}%`
            percent.textContent = `${amount}%`
            stage.textContent = detail ? `${text} · ${detail}` : text
          }

          const stops = []
          if (game.onProgress) {
            stops.push(
              game.onProgress(({ percent: value, stage: text, detail }) => update(value, text, detail))
            )
          }
          if (window.fcraft?.java?.onProgress) {
            stops.push(
              window.fcraft.java.onProgress(({ percent: value, stage: text, detail }) => {
                update(Math.max(2, Math.min(5, Math.round((Number(value) || 0) / 20))), text, detail)
              })
            )
          }

          cooldownUntil = Date.now() + COOLDOWN_MS
          play.dataset.launching = 'true'
          play.disabled = true
          if (label) label.textContent = 'Launching…'
          if (progressEl) progressEl.hidden = false
          startCooldown(play, label)

          try {
            await game.launch(FCRAFT.username)
            FCRAFT.toast.success('Minecraft launched.')
          } catch (error) {
            FCRAFT.toast.error(error.message || 'Could not launch Minecraft.')
          } finally {
            stops.forEach((stop) => stop())
            delete play.dataset.launching
            renderCooldown(play, label)
            if (progressEl) progressEl.hidden = true
          }
        })
      }

      if (closeProfileMenu) {
        document.removeEventListener('click', closeProfileMenu)
        closeProfileMenu = null
      }

      const wrap = root.querySelector('.profile-wrap')
      const trigger = root.querySelector('.profile')
      const menu = root.querySelector('.profile-menu')
      const logout = root.querySelector('[data-logout]')
      if (!wrap || !trigger || !menu || !logout) return

      const setOpen = (open) => {
        menu.hidden = !open
        trigger.setAttribute('aria-expanded', String(open))
      }

      trigger.addEventListener('click', (event) => {
        event.stopPropagation()
        setOpen(menu.hidden)
      })

      const close = (event) => {
        if (event && wrap.contains(event.target)) return
        setOpen(false)
      }
      closeProfileMenu = close
      document.addEventListener('click', close)

      logout.addEventListener('click', () => {
        setOpen(false)
        confirmLogout()
      })
    }
  }

  function confirmLogout() {
    const overlay = document.createElement('div')
    overlay.className = 'confirm-overlay'
    overlay.innerHTML = `<div class="confirm-card" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <h3 id="confirm-title">Log out?</h3>
      <p>You'll need to enter your username again next time you open the launcher.</p>
      <div class="confirm-actions">
        <button class="btn btn-ghost" type="button" data-cancel>Cancel</button>
        <button class="btn btn-danger" type="button" data-confirm>Log out</button>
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
    overlay.querySelector('[data-confirm]').addEventListener('click', () => {
      cleanup()
      FCRAFT.logout()
    })
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) cleanup()
    })
    overlay.querySelector('[data-cancel]').focus()
  }
})()
