(function () {
  const { icon, pages } = FCRAFT

  let navEl = null

  const sidebar = {
    render() {
      const items = Object.values(pages)
        .map(
          (page) => `<a class="nav-item" href="#/${page.id}" data-nav="${page.id}">
            ${icon(page.icon, 'ico ico--nav')}
            <span class="nav-label">${page.label}</span>
          </a>`
        )
        .join('')

      return `<div class="sidebar-logo drag">
          <img class="no-drag" src="../resources/logo.png" alt="FCRAFT" />
        </div>
        <nav class="sidebar-nav" id="nav">
          <span class="nav-pill" aria-hidden="true"></span>
          <span class="nav-bar" aria-hidden="true"></span>
          ${items}
          <div class="nav-spacer"></div>
          <button class="nav-item nav-exit" type="button" data-exit>
            ${icon('exit', 'ico ico--nav')}
            <span class="nav-label">Exit</span>
          </button>
        </nav>`
    },

    mount(root) {
      navEl = root.querySelector('.sidebar-nav')
      const exit = root.querySelector('[data-exit]')

      if (exit) {
        exit.addEventListener('click', () => {
          window.fcraft?.win?.close()
        })
      }
    },

    setActive(id) {
      if (!navEl) return

      navEl.querySelectorAll('[data-nav]').forEach((item) => {
        item.classList.toggle('is-active', item.dataset.nav === id)
      })

      const active = navEl.querySelector(`[data-nav="${id}"]`)
      const pill = navEl.querySelector('.nav-pill')
      const bar = navEl.querySelector('.nav-bar')

      if (!active || !pill || !bar) return

      const navRect = navEl.getBoundingClientRect()
      const itemRect = active.getBoundingClientRect()
      const top = itemRect.top - navRect.top
      const height = itemRect.height
      const first = !this.ready

      if (first) {
        pill.style.transition = 'none'
        bar.style.transition = 'none'
      }

      pill.style.setProperty('--pill-y', `${top}px`)
      pill.style.setProperty('--pill-h', `${height}px`)
      bar.style.setProperty('--bar-y', `${top + 12}px`)
      bar.style.setProperty('--bar-h', `${height - 24}px`)
      pill.classList.add('is-visible')
      bar.classList.add('is-visible')

      if (first) {
        this.ready = true
        void pill.offsetHeight
        requestAnimationFrame(() => {
          pill.style.transition = ''
          bar.style.transition = ''
        })
      }
    }
  }

  FCRAFT.components.sidebar = sidebar
})()
