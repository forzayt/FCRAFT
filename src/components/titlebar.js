(function () {
  const { icons } = FCRAFT

  FCRAFT.components.titlebar = {
    init(el) {
      el.innerHTML = `
        <span class="titlebar-title">Fcraft Launcher</span>
        <div class="win-controls">
          <button class="win-btn" type="button" data-win="minimize" aria-label="Minimize">${icons.winMin}</button>
          <button class="win-btn" type="button" data-win="maximize" aria-label="Maximize">${icons.winMax}</button>
          <button class="win-btn win-close" type="button" data-win="close" aria-label="Close">${icons.winClose}</button>
        </div>`

      el.querySelector('[data-win="minimize"]').addEventListener('click', () =>
        window.fcraft?.win?.minimize()
      )
      el.querySelector('[data-win="maximize"]').addEventListener('click', () =>
        window.fcraft?.win?.toggleMaximize()
      )
      el.querySelector('[data-win="close"]').addEventListener('click', () =>
        window.fcraft?.win?.close()
      )
    }
  }
})()
