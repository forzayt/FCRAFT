(function () {
  const { icon, pageShell, switchControl, bindSwitches } = FCRAFT

  const tones = {
    purple: 'tone-purple',
    yellow: 'tone-yellow',
    blurple: 'tone-blurple'
  }

  const mods = [
    { name: 'Sodium', desc: 'Rendering optimization · 0.6.5', icon: 'bolt', tone: 'purple', on: true },
    { name: 'Lithium', desc: 'Game logic optimization · 0.6.3', icon: 'mods', tone: 'blurple', on: true },
    { name: 'Iris Shaders', desc: 'Shader support · 1.8.1', icon: 'layers', tone: 'yellow', on: false },
    { name: 'Fabric API', desc: 'Core library · 0.16.9', icon: 'settings', tone: 'purple', on: true }
  ]

  FCRAFT.pages.mods = {
    id: 'mods',
    label: 'Mods',
    icon: 'mods',

    render() {
      const cards = mods
        .map(
          (mod) => `<div class="mod-card">
            <div class="mod-head">
              <span class="mod-icon ${tones[mod.tone]}">${icon(mod.icon)}</span>
              ${switchControl({ checked: mod.on, name: mod.name })}
            </div>
            <strong>${mod.name}</strong>
            <small>${mod.desc}</small>
          </div>`
        )
        .join('')

      return pageShell({
        title: 'Mods',
        subtitle: 'Toggle the mods bundled with FCRAFT.',
        body: `<div class="mod-grid">${cards}</div>`
      })
    },

    mount(root) {
      bindSwitches(root, (name, enabled) => {
        const mod = mods.find((entry) => entry.name === name)
        if (mod) mod.on = enabled
      })
    }
  }
})()
