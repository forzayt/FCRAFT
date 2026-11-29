(function () {
  const { pageShell, switchControl, bindSwitches } = FCRAFT

  const state = {
    closeOnLaunch: false,
    hardwareAcceleration: true,
    memory: 4
  }

  FCRAFT.pages.settings = {
    id: 'settings',
    label: 'Settings',
    icon: 'settings',

    render() {
      return pageShell({
        title: 'Settings',
        subtitle: 'Configure the launcher and the game client.',
        body: `<div class="stack">
          <div class="row-card">
            <div class="grow">
              <strong>Game directory</strong>
              <small>C:/Users/Forza/AppData/Roaming/.fcraft</small>
            </div>
            <button class="pill-btn" type="button">Browse</button>
          </div>

          <div class="row-card">
            <div class="grow">
              <strong>Allocated memory</strong>
              <small data-memory-label>${state.memory} GB of 16 GB system memory</small>
            </div>
            <input class="range" type="range" min="1" max="12" value="${state.memory}" data-memory />
          </div>

          <div class="row-card">
            <div class="grow">
              <strong>Close launcher when the game starts</strong>
              <small>Free up resources while playing</small>
            </div>
            ${switchControl({ checked: state.closeOnLaunch, name: 'closeOnLaunch' })}
          </div>

          <div class="row-card">
            <div class="grow">
              <strong>Hardware acceleration</strong>
              <small>Use the GPU to render the launcher</small>
            </div>
            ${switchControl({ checked: state.hardwareAcceleration, name: 'hardwareAcceleration' })}
          </div>

          <div class="row-card">
            <div class="grow">
              <strong>Language</strong>
              <small>Interface language</small>
            </div>
            <select class="select">
              <option>English</option>
              <option>Deutsch</option>
              <option>Français</option>
            </select>
          </div>
        </div>`
      })
    },

    mount(root) {
      bindSwitches(root, (name, enabled) => {
        if (name === 'closeOnLaunch') state.closeOnLaunch = enabled
        if (name === 'hardwareAcceleration') state.hardwareAcceleration = enabled
      })

      const range = root.querySelector('[data-memory]')
      const label = root.querySelector('[data-memory-label]')

      if (range && label) {
        range.addEventListener('input', () => {
          state.memory = Number(range.value)
          label.textContent = `${state.memory} GB of 16 GB system memory`
        })
      }
    }
  }
})()
