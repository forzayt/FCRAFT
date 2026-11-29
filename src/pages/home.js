(function () {
  const { icons } = FCRAFT

  const avatar = `
    <svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">
      <rect width="8" height="8" fill="#1b1526"/>
      <rect x="1" y="1" width="6" height="1" fill="#2f1f14"/>
      <rect x="0" y="2" width="2" height="2" fill="#2f1f14"/>
      <rect x="6" y="2" width="2" height="2" fill="#2f1f14"/>
      <rect x="2" y="2" width="4" height="4" fill="#c98e63"/>
      <rect x="1" y="3" width="1" height="3" fill="#c98e63"/>
      <rect x="6" y="3" width="1" height="3" fill="#c98e63"/>
      <rect x="2" y="6" width="4" height="1" fill="#c98e63"/>
      <rect x="2" y="3" width="1" height="1" fill="#f6f2ea"/>
      <rect x="5" y="3" width="1" height="1" fill="#f6f2ea"/>
      <rect x="2.5" y="3.2" width="0.6" height="0.7" fill="#3b5f8a"/>
      <rect x="5" y="3.2" width="0.6" height="0.7" fill="#3b5f8a"/>
      <rect x="3" y="5.2" width="2" height="0.5" fill="#7a4a2e"/>
    </svg>`

  const pixelA = `
    <svg class="wm-a" viewBox="0 0 6 7" shape-rendering="crispEdges" aria-hidden="true">
      <defs>
        <linearGradient id="wm-a-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#f5e9ff"/>
          <stop offset="0.45" stop-color="#c084fc"/>
          <stop offset="1" stop-color="#7c3aed"/>
        </linearGradient>
      </defs>
      <g fill="url(#wm-a-grad)">
        <rect x="1" y="0" width="4" height="1"/>
        <rect x="0" y="1" width="2" height="1"/>
        <rect x="4" y="1" width="2" height="1"/>
        <rect x="0" y="2" width="2" height="1"/>
        <rect x="4" y="2" width="2" height="1"/>
        <rect x="0" y="3" width="6" height="1"/>
        <rect x="0" y="4" width="2" height="1"/>
        <rect x="4" y="4" width="2" height="1"/>
        <rect x="0" y="5" width="2" height="1"/>
        <rect x="4" y="5" width="2" height="1"/>
        <rect x="0" y="6" width="2" height="1"/>
        <rect x="4" y="6" width="2" height="1"/>
      </g>
    </svg>`

  FCRAFT.pages.home = {
    id: 'home',
    label: 'Home',
    icon: icons.home,

    render() {
      return `
        <section class="page-home">
          <div class="home-head">
            <div class="stats">
              <div class="stat">
                <span class="stat-icon">${icons.layers}</span>
                <span class="stat-body">
                  <span class="stat-label">Online Servers</span>
                  <span class="stat-value">24 <span class="live"><i></i>Live</span></span>
                </span>
              </div>
              <div class="stat">
                <span class="stat-icon">${icons.cloud}</span>
                <span class="stat-body">
                  <span class="stat-label">Total Players</span>
                  <span class="stat-value">12.5K+ <span class="trend">${icons.arrowUp}+12%</span></span>
                </span>
              </div>
            </div>

            <button class="profile" type="button">
              <span class="avatar">${avatar}</span>
              <span class="profile-text">
                <strong>ForzaYT</strong>
                <span class="online"><i></i>Online</span>
              </span>
              <span class="chev">${icons.chevronDown}</span>
            </button>
          </div>

          <div class="hero">
            <p class="eyebrow"><span class="dot"></span>WELCOME BACK</p>
            <h1 class="hero-title"><span>FCR</span>${pixelA}<span>FT</span></h1>
            <p class="hero-lead">Join the ultimate Minecraft experience!</p>
            <p class="hero-copy">Explore, build, and play with your friends on our amazing community server.</p>
            <div class="hero-actions">
              <button class="btn btn-primary" type="button">${icons.play}<span>Play Now</span></button>
              <button class="btn btn-ghost" type="button">${icons.sliders}<span>Server Settings</span></button>
            </div>
          </div>

          <div class="home-cards">
            <button class="action-card" type="button">
              <span class="card-icon purple">${icons.bolt}</span>
              <span class="card-body">
                <strong>Quick Play</strong>
                <span>Jump into your favorite server</span>
              </span>
              <span class="card-chev">${icons.chevronRight}</span>
            </button>

            <button class="action-card" type="button">
              <span class="card-icon yellow">${icons.gift}</span>
              <span class="card-body">
                <strong>Get Add-ons</strong>
                <span>Enhance your gameplay</span>
              </span>
              <span class="card-chev">${icons.chevronRight}</span>
            </button>

            <button class="action-card" type="button">
              <span class="card-icon blurple">${icons.discord}</span>
              <span class="card-body">
                <strong>Join Discord</strong>
                <span>Be part of our community</span>
              </span>
              <span class="card-chev">${icons.chevronRight}</span>
            </button>
          </div>
        </section>`
    }
  }
})()
