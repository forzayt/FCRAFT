(function () {
  const { icon, pageShell } = FCRAFT

  const worlds = [
    { name: 'FCRAFT SMP', desc: 'Survival · 1.21 · EU', players: '128 / 200', ping: '24 ms' },
    { name: 'Skyblock Isles', desc: 'Skyblock · 1.20 · NA', players: '76 / 150', ping: '48 ms' },
    { name: 'Builders Hub', desc: 'Creative · 1.21 · EU', players: '12 / 100', ping: '31 ms' }
  ]

  FCRAFT.pages.worlds = {
    id: 'worlds',
    label: 'Worlds',
    icon: 'servers',

    render() {
      const rows = worlds
        .map(
          (world) => `<article class="row-card">
            <span class="server-badge">${icon('servers')}</span>
            <div class="grow">
              <strong>${world.name}</strong>
              <small>${world.desc} · ${world.players} players</small>
            </div>
            <span class="ping">${world.ping}</span>
            <button class="pill-btn" type="button">Join</button>
          </article>`
        )
        .join('')

      return pageShell({
        title: 'Worlds',
        subtitle: 'Pick a world and jump straight in.',
        body: `<div class="stack">${rows}</div>`
      })
    }
  }
})()
