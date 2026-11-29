(function () {
  const { icon, pageShell } = FCRAFT

  const servers = [
    { name: 'FCRAFT SMP', desc: 'Survival · 1.21 · EU', players: '128 / 200', ping: '24 ms' },
    { name: 'Skyblock Isles', desc: 'Skyblock · 1.20 · NA', players: '76 / 150', ping: '48 ms' },
    { name: 'Builders Hub', desc: 'Creative · 1.21 · EU', players: '12 / 100', ping: '31 ms' }
  ]

  FCRAFT.pages.servers = {
    id: 'servers',
    label: 'Servers',
    icon: 'servers',

    render() {
      const rows = servers
        .map(
          (server) => `<article class="row-card">
            <span class="server-badge">${icon('servers')}</span>
            <div class="grow">
              <strong>${server.name}</strong>
              <small>${server.desc} · ${server.players} players</small>
            </div>
            <span class="ping">${server.ping}</span>
            <button class="pill-btn" type="button">Join</button>
          </article>`
        )
        .join('')

      return pageShell({
        title: 'Servers',
        subtitle: 'Pick a community server and jump straight in.',
        body: `<div class="stack">${rows}</div>`
      })
    }
  }
})()
