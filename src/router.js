(function () {
  const routes = FCRAFT.pages
  let container = null

  function currentId() {
    const id = location.hash.replace(/^#\/?/, '')
    return routes[id] ? id : 'home'
  }

  function render() {
    const id = currentId()
    const page = routes[id]
    if (!page || !container) return

    container.innerHTML = page.render()
    container.scrollTop = 0
    if (typeof page.mount === 'function') page.mount(container)
    FCRAFT.components.sidebar.setActive(id)
  }

  FCRAFT.router = {
    init(el) {
      container = el
      window.addEventListener('hashchange', render)
      render()
    },

    go(id) {
      if (!routes[id]) return
      if (location.hash === `#/${id}`) render()
      else location.hash = `#/${id}`
    }
  }
})()
