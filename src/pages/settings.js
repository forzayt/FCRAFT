(function () {
  const { pageShell, switchControl, bindSwitches } = FCRAFT

  FCRAFT.pages.settings = {
    id: 'settings',
    label: 'Settings',
    icon: 'settings',

    render() {
      return pageShell({
        title: 'Settings',
        subtitle: 'Adjust the launcher background.',
        body: `<div class="stack">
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
        </div>`
      })
    },

    mount(root) {
      bindSwitches(root, (name, enabled) => {
        if (name !== 'bgm') return

        const shouldMute = !enabled
        if (FCRAFT.audio.isMuted() !== shouldMute) FCRAFT.audio.toggle()

        const label = root.querySelector('[data-bgm-label]')
        if (label) label.textContent = shouldMute ? 'Muted' : 'Playing'
      })

      const bgRange = root.querySelector('[data-bg-transparency]')
      const bgLabel = root.querySelector('[data-bg-label]')

      if (bgRange && bgLabel) {
        bgRange.addEventListener('input', () => {
          const value = FCRAFT.background.set(bgRange.value)
          bgLabel.textContent = `${value}% transparent`
        })
      }
    }
  }
})()
