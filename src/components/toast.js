(function () {
  const DURATION = 3600

  function show(message, type) {
    let host = document.querySelector('.toast-host')
    if (!host) {
      host = document.createElement('div')
      host.className = 'toast-host'
      document.body.appendChild(host)
    }

    const toast = document.createElement('div')
    toast.className = `toast toast--${type}`
    toast.setAttribute('role', 'alert')
    toast.innerHTML = `<span class="toast-mark" aria-hidden="true">${type === 'error' ? '!' : '✓'}</span>
      <span class="toast-message"></span>
      <button class="toast-close" type="button" aria-label="Dismiss">×</button>`
    toast.querySelector('.toast-message').textContent = message

    let timer = null
    const remove = () => {
      if (timer) clearTimeout(timer)
      toast.classList.add('toast--out')
      setTimeout(() => toast.remove(), 220)
    }

    toast.querySelector('.toast-close').addEventListener('click', remove)
    host.appendChild(toast)
    timer = setTimeout(remove, DURATION)
  }

  FCRAFT.toast = {
    error: (message) => show(message, 'error'),
    success: (message) => show(message, 'success')
  }
})()
