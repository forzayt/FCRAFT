(function () {
  FCRAFT.switchControl = function (options) {
    const settings = options || {}
    const checked = Boolean(settings.checked)
    const name = settings.name || ''

    return `<button type="button" class="switch${checked ? ' is-on' : ''}" role="switch" aria-checked="${checked}" data-switch="${name}"><span class="switch-knob"></span></button>`
  }

  // Shared click behaviour for every toggle rendered by switchControl().
  FCRAFT.bindSwitches = function (root, onChange) {
    root.querySelectorAll('[data-switch]').forEach((button) => {
      button.addEventListener('click', () => {
        const next = button.getAttribute('aria-checked') !== 'true'
        button.setAttribute('aria-checked', String(next))
        button.classList.toggle('is-on', next)
        if (onChange) onChange(button.dataset.switch, next)
      })
    })
  }
})()
