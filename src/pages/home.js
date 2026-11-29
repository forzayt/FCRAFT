(function () {
  const { icon, avatar, wordmark } = FCRAFT

  let closeProfileMenu = null

  const cards = [
    {
      icon: 'bolt',
      tone: 'purple',
      title: 'Quick Play',
      subtitle: 'Jump into your favorite server'
    },
    {
      icon: 'gift',
      tone: 'yellow',
      title: 'Get Add-ons',
      subtitle: 'Enhance your gameplay'
    },
    {
      icon: 'discord',
      tone: 'blurple',
      title: 'Join Discord',
      subtitle: 'Be part of our community'
    }
  ]

  FCRAFT.pages.home = {
    id: 'home',
    label: 'Home',
    icon: 'home',

    render() {
      const actionCards = cards
        .map(
          (card) => `<button class="action-card" type="button">
            <span class="action-icon tone-${card.tone}">${icon(card.icon)}</span>
            <span class="action-text">
              <strong>${card.title}</strong>
              <span>${card.subtitle}</span>
            </span>
            ${icon('chevronRight', 'ico ico--sm muted')}
          </button>`
        )
        .join('')

      return `<section class="home">
        <div class="home-top">
          <div class="profile-wrap">
            <button class="profile" type="button" aria-haspopup="menu" aria-expanded="false">
              ${avatar('avatar avatar--profile')}
              <span class="profile-text">
                <strong>${FCRAFT.username || 'Player'}</strong>
                <span class="online"><i></i>Online</span>
              </span>
              ${icon('chevronDown', 'ico ico--sm muted')}
            </button>

            <div class="profile-menu" role="menu" hidden>
              <div class="profile-menu-head">
                <strong>${FCRAFT.username || 'Player'}</strong>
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
          const label = play.querySelector('[data-play-label]')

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

          play.disabled = true
          if (label) label.textContent = 'Launching…'
          if (progressEl) progressEl.hidden = false

          try {
            await game.launch(FCRAFT.username)
            FCRAFT.toast.success('Minecraft launched.')
          } catch (error) {
            FCRAFT.toast.error(error.message || 'Could not launch Minecraft.')
          } finally {
            stops.forEach((stop) => stop())
            play.disabled = false
            if (label) label.textContent = 'Play Now'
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
