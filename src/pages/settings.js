(function () {
  const { pageShell, switchControl, bindSwitches } = FCRAFT

  const STORAGE_KEY = 'fcraft.settings'
  const languages = ['English', 'Deutsch', 'Français']
  const defaults = {
    closeOnLaunch: false,
    hardwareAcceleration: true,
    memory: 4,
    language: 'English'
  }

  let state = { ...defaults }

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    state = {
      memory: Math.min(12, Math.max(1, Number(saved.memory) || defaults.memory)),
      closeOnLaunch:
        typeof saved.closeOnLaunch === 'boolean' ? saved.closeOnLaunch : defaults.closeOnLaunch,
      hardwareAcceleration:
        typeof saved.hardwareAcceleration === 'boolean'
          ? saved.hardwareAcceleration
          : defaults.hardwareAcceleration,
      language: languages.includes(saved.language) ? saved.language : defaults.language
    }
  } catch {
    // Corrupt or missing value — keep the defaults.
  }

  const persist = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state))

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
              <strong>Background music</strong>
              <small data-bgm-label>${FCRAFT.audio.isMuted() ? 'Muted' : 'Playing'}</small>
            </div>
            ${switchControl({ checked: !FCRAFT.audio.isMuted(), name: 'bgm' })}
          </div>

          <div class="row-card">
            <div class="grow">
              <strong>Background transparency</strong>
              <small data-bg-label>${FCRAFT.background.get()}% transparent</small>
            </div>
            <input class="range" type="range" min="0" max="100" value="${FCRAFT.background.get()}" data-bg-transparency />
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
            <select class="select" data-language>
              ${languages
                .map((language) => `<option${state.language === language ? ' selected' : ''}>${language}</option>`)
                .join('')}
            </select>
          </div>
        </div>`
      })
    },

    mount(root) {
      bindSwitches(root, (name, enabled) => {
        if (name === 'closeOnLaunch') {
          state.closeOnLaunch = enabled
          persist()
        }
        if (name === 'hardwareAcceleration') {
          state.hardwareAcceleration = enabled
          persist()
        }

        if (name === 'bgm') {
          const shouldMute = !enabled
          if (FCRAFT.audio.isMuted() !== shouldMute) FCRAFT.audio.toggle()
          const label = root.querySelector('[data-bgm-label]')
          if (label) label.textContent = shouldMute ? 'Muted' : 'Playing'
        }
      })

      const bgRange = root.querySelector('[data-bg-transparency]')
      const bgLabel = root.querySelector('[data-bg-label]')

      if (bgRange && bgLabel) {
        bgRange.addEventListener('input', () => {
          const value = FCRAFT.background.set(bgRange.value)
          bgLabel.textContent = `${value}% transparent`
        })
      }

      const range = root.querySelector('[data-memory]')
      const label = root.querySelector('[data-memory-label]')

      if (range && label) {
        range.addEventListener('input', () => {
          state.memory = Number(range.value)
          label.textContent = `${state.memory} GB of 16 GB system memory`
          persist()
        })
      }

      const language = root.querySelector('[data-language]')

      if (language) {
        language.addEventListener('change', () => {
          state.language = language.value
          persist()
        })
      }
    }
  }
})()
