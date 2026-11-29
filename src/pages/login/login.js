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
            <h1>Welcome back</h1>
            <p>Enter your username to continue</p>

            <label for="login-username">Username</label>
            <input
              id="login-username"
              name="username"
              type="text"
              autocomplete="username"
              spellcheck="false"
              maxlength="32"
              placeholder="Your username"
              required
            />

            <button class="btn btn-primary login-submit" type="submit">Continue</button>
            <p class="login-error" data-error hidden></p>
          </form>
        </div>`
    },

    mount(root, onSubmit) {
      const form = root.querySelector('.login-form')
      const input = root.querySelector('#login-username')
      const errorEl = root.querySelector('[data-error]')

      form.addEventListener('submit', async (event) => {
        event.preventDefault()
        const name = input.value.trim()
        const notRegistered = () => {
          FCRAFT.toast.error('You are new, register first.')
          input.disabled = false
          input.focus()
        }

        if (!name) {
          notRegistered()
          return
        }

        errorEl.hidden = true
        input.disabled = true

        try {
          const saved = await window.fcraft?.user?.lookup?.()
          if (
            !saved ||
            String(saved).trim().toLowerCase() !== name.toLowerCase()
          ) {
            notRegistered()
            return
          }

          await window.fcraft.user.save(saved)
          await onSubmit(saved)
        } catch {
          errorEl.textContent = 'Could not check your account.'
          errorEl.hidden = false
          input.disabled = false
        }
      })

      input.focus()
    }
  }
})()
