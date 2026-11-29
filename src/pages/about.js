(function () {
  FCRAFT.pages.about = {
    id: 'about',
    label: 'About',
    icon: FCRAFT.icons.about,

    render() {
      return `
        <section class="page-simple about">
          <img class="about-logo" src="../public/logo.png" alt="FCRAFT logo" />
          <h2>FCRAFT</h2>
          <p>A custom Minecraft client with cloud sync. Built for speed, mods and playing together.</p>
          <p class="about-version" id="about-version">Version 0.1.0</p>
          <div class="about-links">
            <button class="pill-btn" type="button">Website</button>
            <button class="pill-btn" type="button">Discord</button>
            <button class="pill-btn" type="button">GitHub</button>
          </div>
        </section>`
    },

    mount(root) {
      const api = window.fcraft
      if (!api) return

      api
        .getInfo()
        .then((info) => {
          const el = root.querySelector('#about-version')
          if (el) el.textContent = `Version ${info.version} · Electron ${info.electron}`
        })
        .catch(() => {})
    }
  }
})()
