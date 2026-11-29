(function () {
  FCRAFT.pages.settings = {
    id: 'settings',
    label: 'Settings',
    icon: FCRAFT.icons.settings,

    render() {
      return `
        <section class="page-simple">
          <header class="page-head">
            <h2>Settings</h2>
            <p>Configure the launcher and the game client.</p>
          </header>

          <div class="list">
            <div class="setting-row">
              <div class="grow">
                <strong>Game directory</strong>
                <small>C:/Users/Forza/AppData/Roaming/.fcraft</small>
              </div>
              <button class="pill-btn" type="button">Browse</button>
            </div>

            <div class="setting-row">
              <div class="grow">
                <strong>Allocated memory</strong>
                <small>4 GB of 16 GB system memory</small>
              </div>
              <input class="range" type="range" min="1" max="12" value="4" />
            </div>

            <div class="setting-row">
              <div class="grow">
                <strong>Close launcher when the game starts</strong>
                <small>Free up resources while playing</small>
              </div>
              <label class="switch">
                <input type="checkbox" />
                <span></span>
              </label>
            </div>

            <div class="setting-row">
              <div class="grow">
                <strong>Hardware acceleration</strong>
                <small>Use the GPU to render the launcher</small>
              </div>
              <label class="switch">
                <input type="checkbox" checked />
                <span></span>
              </label>
            </div>

            <div class="setting-row">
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
          </div>
        </section>`
    }
  }
})()
