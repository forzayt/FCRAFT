(function () {
  const { icon } = FCRAFT

  FCRAFT.components.titlebar = {
    render() {
      return `<span class="titlebar-title">Fcraft Launcher</span>
        <div class="win-controls">
          <button class="win-btn" type="button" aria-label="Minimize" data-win="minimize">
            ${icon('winMin', 'ico ico--win')}
          </button>
          <button class="win-btn" type="button" aria-label="Maximize" data-win="maximize">
            ${icon('winMax', 'ico ico--win')}
          </button>
          <button class="win-btn win-close" type="button" aria-label="Close" data-win="close">
            ${icon('winClose', 'ico ico--win')}
          </button>
        </div>`
    },

    mount(root) {
      root.querySelectorAll('[data-win]').forEach((button) => {
        button.addEventListener('click', () => {
          const api = window.fcraft?.win
          if (!api) return

          const action = button.dataset.win
          if (action === 'minimize') api.minimize()
          else if (action === 'maximize') api.toggleMaximize()
          else api.close()
        })
      })
    }
  }
})()
