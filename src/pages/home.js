(function () {
  const { icon, avatar, wordmark } = FCRAFT

  const cards = [
    {
      icon: 'bolt',
      tone: 'purple',
      title: 'Quick Play',
      subtitle: 'Jump into your favorite server'
    },
    {
      icon: 'gift',
      tone: 'yellow',
      title: 'Get Add-ons',
      subtitle: 'Enhance your gameplay'
    },
    {
      icon: 'discord',
      tone: 'blurple',
      title: 'Join Discord',
      subtitle: 'Be part of our community'
    }
  ]

  FCRAFT.pages.home = {
    id: 'home',
    label: 'Home',
    icon: 'home',

    render() {
      const actionCards = cards
        .map(
          (card) => `<button class="action-card" type="button">
            <span class="action-icon tone-${card.tone}">${icon(card.icon)}</span>
            <span class="action-text">
              <strong>${card.title}</strong>
              <span>${card.subtitle}</span>
            </span>
            ${icon('chevronRight', 'ico ico--sm muted')}
          </button>`
        )
        .join('')

      return `<section class="home">
        <div class="home-top">
          <div class="stats">
            <div class="stat">
              <span class="stat-icon">${icon('layers')}</span>
              <span class="stat-body">
                <span class="stat-label">Online Servers</span>
                <span class="stat-value">24 <span class="live"><i></i>Live</span></span>
              </span>
            </div>
            <div class="stat">
              <span class="stat-icon">${icon('cloud')}</span>
              <span class="stat-body">
                <span class="stat-label">Total Players</span>
                <span class="stat-value">12.5K+ <span class="trend">${icon('arrowUp', 'ico ico--xs')}+12%</span></span>
              </span>
            </div>
          </div>

          <button class="profile" type="button">
            ${avatar('avatar avatar--profile')}
            <span class="profile-text">
              <strong>ForzaYT</strong>
              <span class="online"><i></i>Online</span>
            </span>
            ${icon('chevronDown', 'ico ico--sm muted')}
          </button>
        </div>

        <div class="hero">
          <p class="eyebrow"><span class="eyebrow-dot"></span>WELCOME BACK</p>
          <h1 class="hero-title">${wordmark()}</h1>
          <p class="hero-tagline">Join the ultimate Minecraft experience!</p>
          <p class="hero-copy">Explore, build, and play with your friends on our amazing community server.</p>
          <div class="hero-actions">
            <button class="btn btn-primary" type="button">${icon('play', 'ico ico--btn')}Play Now</button>
            <button class="btn btn-ghost" type="button">${icon('sliders', 'ico ico--btn')}Server Settings</button>
          </div>
        </div>

        <div class="cards">${actionCards}</div>
      </section>`
    }
  }
})()
