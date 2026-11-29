(function () {
  const sidebarEl = document.getElementById('sidebar')
  sidebarEl.innerHTML = FCRAFT.components.sidebar.render()
  FCRAFT.components.sidebar.mount(sidebarEl)

  const titlebarEl = document.getElementById('titlebar')
  titlebarEl.innerHTML = FCRAFT.components.titlebar.render()
  FCRAFT.components.titlebar.mount(titlebarEl)

  FCRAFT.audio.start()
  FCRAFT.router.start()
})()
