(function () {
  const TARGET_VOLUME = 0.35
  const FADE_MS = 1600
  const MUTE_KEY = 'fcraft.muted'

  let element = null
  let fadeTimer = null

  function fadeTo(target) {
    if (!element) return
    clearInterval(fadeTimer)

    const from = element.volume
    const steps = 24
    let step = 0

    fadeTimer = setInterval(() => {
      step += 1
      element.volume = from + (target - from) * (step / steps)
      if (step >= steps) {
        clearInterval(fadeTimer)
        element.volume = target
      }
    }, FADE_MS / steps)
  }

  function play() {
    if (!element || !element.paused) return

    const attempt = element.play()
    if (attempt && attempt.then) {
      attempt.then(() => fadeTo(TARGET_VOLUME)).catch(() => {})
    } else {
      fadeTo(TARGET_VOLUME)
    }
  }

  const audio = {
    start() {
      element = document.getElementById('bgm')
      if (!element) return

      element.volume = 0
      // First launch is silent; only an explicit "0" means the user unmuted it.
      element.muted = localStorage.getItem(MUTE_KEY) !== '0'

      play()

      // If autoplay is ever blocked, start on the first interaction instead.
      document.addEventListener('pointerdown', play, { once: true })
    },

    toggle() {
      if (!element) return false
      element.muted = !element.muted
      localStorage.setItem(MUTE_KEY, element.muted ? '1' : '0')
      return element.muted
    },

    isMuted() {
      return element ? element.muted : localStorage.getItem(MUTE_KEY) !== '0'
    },

    setVolume(value) {
      if (!element) return
      element.volume = Math.min(1, Math.max(0, Number(value) || 0))
    }
  }

  FCRAFT.audio = audio
})()
