(function () {
  // Standalone entry view — deliberately not registered in FCRAFT.pages so it
  // never appears as an item in the launcher sidebar.
  FCRAFT.login = {
    render() {
      return `<div class="login-left">
          <div class="login-brand">
            <img src="../resources/logo.png" alt="FCRAFT" />
            <span>FCRAFT</span>
          </div>

          <div class="login-caption">
            <span>WELCOME TO</span>
            <h2 class="login-wordmark">${FCRAFT.wordmark()}</h2>
            <p>Join the ultimate Minecraft experience.</p>
          </div>
        </div>

        <div class="login-right">
          <header class="titlebar login-titlebar"></header>

          <form class="login-form" novalidate>
            <img class="login-mark" src="../resources/logo.png" alt="" />
            <h1>Connect with GitHub</h1>
            <p>Enter a GitHub access token to continue and sync your worlds to the cloud</p>

            <label for="login-token">GitHub access token</label>
            <input
              id="login-token"
              name="token"
              type="password"
              autocomplete="off"
              spellcheck="false"
              placeholder="ghp_..."
              required
            />

            <button class="btn btn-primary login-submit" type="submit">Validate &amp; Continue</button>
            <a class="login-help" href="https://www.youtube.com/watch?v=KYm2DR9e9Ec" target="_blank" rel="noopener noreferrer">How to get access token ? <strong>Watch</strong></a>
            <p class="login-error" data-error hidden></p>
          </form>
        </div>`
    },

    mount(root, onSubmit) {
      const form = root.querySelector('.login-form')
      const input = root.querySelector('#login-token')
      const errorEl = root.querySelector('[data-error]')

      form.addEventListener('submit', async (event) => {
        event.preventDefault()
        const token = input.value.trim()

        if (!token) {
          errorEl.textContent = 'Enter a GitHub access token.'
          errorEl.hidden = false
          input.focus()
          return
        }

        errorEl.hidden = true
        input.disabled = true

        try {
          const profile = await window.fcraft?.auth?.login?.(token)
          if (!profile) throw new Error('Could not sign in with that token.')
          await onSubmit(profile)
        } catch (error) {
          const message = error?.message || 'Could not validate that token.'
          errorEl.textContent = message
          errorEl.hidden = false
          FCRAFT.toast.error(message)
          input.disabled = false
          input.focus()
        }
      })

      input.focus()
    }
  }
})()
