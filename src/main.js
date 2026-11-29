(function () {
  const appEl = document.querySelector('.app')
  const sidebarEl = document.getElementById('sidebar')
  const titlebarEl = document.getElementById('titlebar')
  const loginEl = document.getElementById('login')

  let started = false

  FCRAFT.logout = async function () {
    try {
      await window.fcraft?.user?.clear()
    } catch {
      // Reloading is still enough to show the login screen.
    }
    FCRAFT.username = ''
    location.reload()
  }

  function startLauncher(animated) {
    if (started) return
    started = true

    const finish = () => {
      appEl.classList.remove('login-mode')
      loginEl.classList.remove('is-leaving')
      loginEl.hidden = true
      loginEl.innerHTML = ''

      sidebarEl.innerHTML = FCRAFT.components.sidebar.render()
      FCRAFT.components.sidebar.mount(sidebarEl)

      titlebarEl.innerHTML = FCRAFT.components.titlebar.render()
      FCRAFT.components.titlebar.mount(titlebarEl)

      FCRAFT.router.start()

      appEl.classList.add('entering')
      setTimeout(() => appEl.classList.remove('entering', 'switching'), 500)
    }

    if (animated) {
      // Fade the login out first, then let the video expand behind the app.
      appEl.classList.add('switching')
      loginEl.classList.add('is-leaving')
      setTimeout(finish, 320)
    } else {
      finish()
    }
  }

  function showLogin() {
    appEl.classList.add('login-mode')
    loginEl.hidden = false
    loginEl.innerHTML = FCRAFT.login.render()

    const bar = loginEl.querySelector('.login-titlebar')
    bar.innerHTML = FCRAFT.components.titlebar.render()
    FCRAFT.components.titlebar.mount(bar)

    FCRAFT.login.mount(loginEl, (username) => {
      FCRAFT.username = username
      startLauncher(true)
    })
  }

  async function boot() {
    FCRAFT.background.apply(FCRAFT.background.get())
    FCRAFT.wallpaper.apply()
    FCRAFT.audio.start()

    try {
      const saved = await window.fcraft?.user?.get()
      if (saved && saved.username) {
        FCRAFT.username = saved.username
        startLauncher(false)
        return
      }
    } catch {
      // Fall through to the login screen if the profile cannot be read.
    }

    showLogin()
  }

  boot()
})()
