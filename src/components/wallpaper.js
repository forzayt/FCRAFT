(function () {
  const KEY = 'fcraft.wallpaper'
  const DEFAULT =
    'https://www.desktophut.com/files/maX2Wol6etInAbi_Kazemi%20Black_5_170756.mp4'

  function apply(url) {
    const video = document.querySelector('.background video')
    if (!video || !url) return

    if (video.getAttribute('src') !== url) {
      video.src = url
      video.load()
    }
    video.play().catch(() => {
      // Autoplay may be blocked until the first interaction.
    })
  }

  FCRAFT.wallpaper = {
    default: DEFAULT,

    get() {
      return localStorage.getItem(KEY) || DEFAULT
    },

    set(url) {
      const next = String(url || '').trim()
      if (!next) return this.get()
      localStorage.setItem(KEY, next)
      apply(next)
      return next
    },

    apply() {
      apply(this.get())
    },

    async openPicker() {
      let urls = []
      try {
        urls = (await window.fcraft?.walls?.list()) || []
      } catch {
        // Fall back to the built-in default below.
      }
      if (!urls.length) urls = [DEFAULT]

      const current = this.get()
      if (!urls.includes(current)) urls.unshift(current)

      const overlay = document.createElement('div')
      overlay.className = 'wallpaper-overlay'
      overlay.innerHTML = `<div class="wallpaper-modal" role="dialog" aria-modal="true" aria-labelledby="wallpaper-title">
        <header class="wallpaper-head">
          <div>
            <h3 id="wallpaper-title">Change wallpaper</h3>
            <p>Choose a video to play behind the launcher.</p>
          </div>
          <button class="toast-close" type="button" data-close aria-label="Close">×</button>
        </header>
        <div class="wallpaper-grid" data-grid></div>
      </div>`
      document.body.appendChild(overlay)

      const grid = overlay.querySelector('[data-grid]')
      grid.innerHTML = urls
        .map(
          (url, index) => `<button class="wallpaper-card${url === current ? ' is-selected' : ''}" type="button" data-url="${encodeURIComponent(url)}">
            <video class="wallpaper-preview" muted loop playsinline preload="none" data-src="${encodeURIComponent(url)}"></video>
            <span class="wallpaper-label">Wallpaper ${index + 1}${url === current ? ' · Current' : ''}</span>
          </button>`
        )
        .join('')

      const cleanup = () => {
        document.removeEventListener('keydown', onKey)
        observer.disconnect()
        overlay.querySelectorAll('video').forEach((video) => video.pause())
        overlay.remove()
      }
      const onKey = (event) => {
        if (event.key === 'Escape') cleanup()
      }

      // Only attach a preview source once its card scrolls into view.
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const video = entry.target
            if (!entry.isIntersecting) {
              video.pause()
              return
            }
            if (!video.src) {
              video.src = decodeURIComponent(video.dataset.src)
              video.load()
            }
            video.play().catch(() => {})
          })
        },
        { root: grid, rootMargin: '80px' }
      )
      grid.querySelectorAll('video').forEach((video) => observer.observe(video))

      document.addEventListener('keydown', onKey)
      overlay.querySelector('[data-close]').addEventListener('click', cleanup)
      overlay.addEventListener('click', (event) => {
        if (event.target === overlay) cleanup()
      })

      grid.addEventListener('click', (event) => {
        const card = event.target.closest('[data-url]')
        if (!card) return

        const url = decodeURIComponent(card.dataset.url)
        FCRAFT.wallpaper.set(url)
        cleanup()
        FCRAFT.toast.success('Wallpaper updated.')
      })
    }
  }
})()
