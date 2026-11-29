(function () {
  const DEFAULT_PAGE = 'home'

  function currentId() {
    const raw = location.hash.replace(/^#\/?/, '').split('/')[0]
    return FCRAFT.pages[raw] ? raw : DEFAULT_PAGE
  }

  function render() {
    const id = currentId()
    const page = FCRAFT.pages[id]
    const outlet = document.getElementById('page')

    if (!page || !outlet) return

    outlet.innerHTML = page.render()
    outlet.scrollTop = 0

    if (page.mount) page.mount(outlet)
    FCRAFT.components.sidebar.setActive(id)
  }

  FCRAFT.router = {
    start() {
      window.addEventListener('hashchange', render)
      render()
    }
  }
})()
