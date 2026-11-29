(function () {
  const appEl = document.querySelector('.app')
  const sidebarEl = document.getElementById('sidebar')
  const titlebarEl = document.getElementById('titlebar')
  const loginEl = document.getElementById('login')

  let started = false

  // GitHub logins can contain hyphens; Minecraft offline names cannot.
  const gameName = (login) =>
    String(login || 'Player')
      .replace(/[^A-Za-z0-9_]/g, '_')
      .slice(0, 16) || 'Player'

  FCRAFT.github = null

  FCRAFT.logout = async function () {
    try {
      await window.fcraft?.auth?.logout?.()
    } catch {
      // Reloading is still enough to show the login screen.
    }
    FCRAFT.username = ''
    FCRAFT.github = null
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

    FCRAFT.login.mount(loginEl, (profile) => {
      FCRAFT.github = profile
      FCRAFT.username = gameName(profile.login)
      startLauncher(true)
    })
  }

  async function boot() {
    FCRAFT.background.apply(FCRAFT.background.get())
    FCRAFT.wallpaper.apply()
    FCRAFT.audio.start()

    try {
      const session = await window.fcraft?.auth?.session?.()
      if (session && session.token) {
        FCRAFT.github = session
        FCRAFT.username = gameName(session.login)
        startLauncher(false)
        return
      }
    } catch {
      // Fall through to the login screen if the saved token cannot be read.
    }

    showLogin()
  }

  boot()
})()
