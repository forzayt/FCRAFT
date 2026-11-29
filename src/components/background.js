(function () {
  const KEY = 'fcraft.bgTransparency'
  const DEFAULT = 0 // no dimming by default

  function clamp(value) {
    return Math.min(100, Math.max(0, Number(value) || 0))
  }

  function alphaFor(value) {
    // 0 -> no overlay, 100 -> dark .9 overlay.
    return ((0.9 * clamp(value)) / 100).toFixed(3)
  }

  FCRAFT.background = {
    get() {
      const raw = localStorage.getItem(KEY)
      return raw === null ? DEFAULT : clamp(raw)
    },

    apply(value) {
      document.documentElement.style.setProperty('--bg-overlay-alpha', alphaFor(value))
    },

    set(value) {
      const next = clamp(value)
      localStorage.setItem(KEY, String(next))
      this.apply(next)
      return next
    }
  }
})()
