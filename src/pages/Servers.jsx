import Icon from '../components/Icons'
import Page from '../components/Page'

const servers = [
  { name: 'FCRAFT SMP', desc: 'Survival · 1.21 · EU', players: '128 / 200', ping: '24 ms' },
  { name: 'Skyblock Isles', desc: 'Skyblock · 1.20 · NA', players: '76 / 150', ping: '48 ms' },
  { name: 'Builders Hub', desc: 'Creative · 1.21 · EU', players: '12 / 100', ping: '31 ms' }
]

export default function Servers() {
  return (
    <Page title="Servers" subtitle="Pick a community server and jump straight in.">
      <div className="mt-6 flex flex-col gap-3">
        {servers.map((server) => (
          <article
            key={server.name}
            className="flex items-center gap-3.5 rounded-2xl border border-white/[0.07] bg-[#120e1a]/55 px-[18px] py-[15px] backdrop-blur-xl"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-500/15 text-violet-300">
              <Icon name="servers" className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <strong className="block text-sm font-semibold">{server.name}</strong>
              <small className="mt-0.5 block text-[11.5px] text-muted">
                {server.desc} · {server.players} players
              </small>
            </div>
            <span className="text-[11.5px] text-emerald-500">{server.ping}</span>
            <button
              type="button"
              className="rounded-[10px] border border-violet-500/30 bg-violet-500/15 px-4 py-2 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-500/30"
            >
              Join
            </button>
          </article>
        ))}
      </div>
    </Page>
  )
}
