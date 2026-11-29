(function () {
  const { icons } = FCRAFT

  const mods = [
    { name: 'Sodium', desc: 'Rendering optimization · 0.6.5', icon: icons.bolt, tone: 'purple', on: true },
    { name: 'Lithium', desc: 'Game logic optimization · 0.6.3', icon: icons.mods, tone: 'blurple', on: true },
    { name: 'Iris Shaders', desc: 'Shader support · 1.8.1', icon: icons.layers, tone: 'yellow', on: false },
    { name: 'Fabric API', desc: 'Core library · 0.16.9', icon: icons.settings, tone: 'purple', on: true }
  ]

  FCRAFT.pages.mods = {
    id: 'mods',
    label: 'Mods',
    icon: icons.mods,

    render() {
      const tiles = mods
        .map(
          (mod) => `
            <div class="tile">
              <div class="tile-head">
                <span class="card-icon ${mod.tone}">${mod.icon}</span>
                <label class="switch">
                  <input type="checkbox" ${mod.on ? 'checked' : ''} />
                  <span></span>
                </label>
              </div>
              <strong>${mod.name}</strong>
              <small>${mod.desc}</small>
            </div>`
        )
        .join('')

      return `
        <section class="page-simple">
          <header class="page-head">
            <h2>Mods</h2>
            <p>Toggle the mods bundled with FCRAFT.</p>
          </header>
          <div class="grid">${tiles}</div>
        </section>`
    }
  }
})()
