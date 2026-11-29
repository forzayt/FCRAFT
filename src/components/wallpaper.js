(function () {
  const KEY = 'fcraft.wallpaper'
  const DEFAULT =
    'https://www.desktophut.com/files/maX2Wol6etInAbi_Kazemi%20Black_5_170756.mp4'

  async function localSource(url) {
    const api = window.fcraft?.walls
    if (!api) return url

    try {
      const result = await api.ensure(url)
      return result?.url || url
    } catch {
      // Fall back to streaming the original URL if the cache cannot be made.
      return url
    }
  }

  async function apply(url, video) {
    const source = await localSource(url)
    if (!video || !source) return

    if (video.getAttribute('src') !== source) {
      video.src = source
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
      this.apply()
      return next
    },

    apply() {
      const video = document.querySelector('.background video')
      if (video) apply(this.get(), video)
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

      const api = window.fcraft?.walls
      let cached = []

      try {
        cached = (await api?.status?.(urls)) || []
      } catch {
        // Treat everything as uncached if the status check fails.
      }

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
          (url, index) => {
            const isCached = cached[index] === true
            return `<button class="wallpaper-card${url === current ? ' is-selected' : ''}${isCached ? '' : ' is-loading'}" type="button" data-url="${encodeURIComponent(url)}">
              <video class="wallpaper-preview" muted loop playsinline preload="none" data-src="${encodeURIComponent(url)}"></video>
              <span class="wallpaper-badge"${isCached ? '' : ' hidden'} role="img" aria-label="Cached" title="Cached">✓</span>
              <span class="wallpaper-ring" hidden><span data-ring>0%</span></span>
              <span class="wallpaper-label">${isCached ? 'Ready' : 'Queued…'}</span>
            </button>`
          }
        )
        .join('')

      const cards = new Map()
      grid.querySelectorAll('[data-url]').forEach((card) => {
        cards.set(decodeURIComponent(card.dataset.url), card)
      })

      let offProgress = null

      if (api?.onProgress) {
        offProgress = api.onProgress(({ url, percent }) => {
          const card = cards.get(url)
          if (!card) return

          const ring = card.querySelector('.wallpaper-ring')
          const ringLabel = card.querySelector('[data-ring]')
          const label = card.querySelector('.wallpaper-label')

          if (ring) {
            ring.hidden = false
            ring.style.setProperty('--progress', `${percent}%`)
          }
          if (ringLabel) ringLabel.textContent = `${percent}%`
          if (label) label.textContent = `Downloading ${percent}%`

          if (percent >= 100) {
            card.classList.remove('is-loading')
            const badge = card.querySelector('.wallpaper-badge')
            if (badge) badge.hidden = false
            if (ring) ring.hidden = true
            if (label) label.textContent = 'Ready'
          }
        })
      }

      const cleanup = () => {
        document.removeEventListener('keydown', onKey)
        observer.disconnect()
        if (offProgress) offProgress()
        overlay.querySelectorAll('video').forEach((video) => video.pause())
        overlay.remove()
      }
      const onKey = (event) => {
        if (event.key === 'Escape') cleanup()
      }

      // Cards only start downloading once they scroll into view.
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return

            const video = entry.target
            observer.unobserve(video)

            const card = video.closest('[data-url]')
            const label = card?.querySelector('.wallpaper-label')
            const url = decodeURIComponent(video.dataset.src)

            if (label && card?.classList.contains('is-loading')) label.textContent = 'Downloading…'
            localSource(url).then((source) => {
              if (!overlay.isConnected) return

              video.src = source
              video.load()
              video.play().catch(() => {})
              card?.classList.remove('is-loading')
              if (label) label.textContent = source.startsWith('wallpaper:') ? 'Ready' : 'Streaming'
            })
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
