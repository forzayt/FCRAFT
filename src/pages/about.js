(function () {
  const { pageShell } = FCRAFT

  FCRAFT.pages.about = {
    id: 'about',
    label: 'About',
    icon: 'about',

    render() {
      return pageShell({
        title: 'About',
        subtitle: 'A custom Minecraft client with cloud sync.',
        className: 'about',
        body: `<img class="about-logo" src="../resources/logo.png" alt="FCRAFT logo" />
          <h3>FCRAFT</h3>
          <p class="about-copy">Built for speed and mods.</p>
          <p class="about-version" data-version>Version 0.1.1</p>
          <div class="about-links">
            <a class="pill-btn" href="https://forzayt.github.io/FCRAFT/" target="_blank" rel="noopener noreferrer">Website</a>
            <a class="pill-btn" href="https://github.com/forzayt/FCRAFT" target="_blank" rel="noopener noreferrer">GitHub</a>
          </div>`
      })
    },

    mount(root) {
      const version = root.querySelector('[data-version]')
      if (!version || !window.fcraft) return

      window.fcraft
        .getInfo()
        .then((info) => {
          if (info) version.textContent = `Version ${info.version} · Electron ${info.electron}`
        })
        .catch(() => {})
    }
  }
})()
