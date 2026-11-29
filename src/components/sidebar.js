(function () {
  const { icons, pages } = FCRAFT

  const items = Object.values(pages)
    .map(
      (page) => `
        <button class="side-item" type="button" data-route="${page.id}">
          ${page.icon}
          <span>${page.label}</span>
        </button>`
    )
    .join('')

  let root = null

  FCRAFT.components.sidebar = {
    init(el) {
      root = el
      el.innerHTML = `
        <div class="side-logo">
          <img src="../public/logo.png" alt="FCRAFT" />
        </div>
        <nav class="side-nav">
          ${items}
          <div class="side-spacer"></div>
          <button class="side-item side-exit" type="button" data-exit>
            ${icons.exit}
            <span>Exit</span>
          </button>
        </nav>`

      el.querySelectorAll('[data-route]').forEach((button) => {
        button.addEventListener('click', () => FCRAFT.router.go(button.dataset.route))
      })

      el.querySelector('[data-exit]').addEventListener('click', () => {
        window.fcraft?.win?.close()
      })
    },

    setActive(id) {
      if (!root) return
      root.querySelectorAll('[data-route]').forEach((button) => {
        button.classList.toggle('active', button.dataset.route === id)
      })
    }
  }
})()
