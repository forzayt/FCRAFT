import { useEffect, useState } from 'react'
import Page from '../components/Page'
import { asset } from '../lib/assets'

const pillClass =
  'rounded-[10px] border border-violet-500/30 bg-violet-500/15 px-4 py-2 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-500/30'

export default function About() {
  const [info, setInfo] = useState(null)

  useEffect(() => {
    let alive = true

    window.fcraft
      ?.getInfo()
      .then((data) => {
        if (alive) setInfo(data)
      })
      .catch(() => {})

    return () => {
      alive = false
    }
  }, [])

  return (
    <Page
      title="About"
      subtitle="A custom Minecraft client with cloud sync."
      className="flex flex-col items-start"
    >
      <img
        src={asset('logo.png')}
        alt="FCRAFT logo"
        className="mt-6 h-[76px] w-[76px] rounded-[20px]"
      />
      <h3 className="mt-3 text-[28px] tracking-[0.02em]">FCRAFT</h3>
      <p className="mt-2 max-w-[420px] text-[13px] leading-relaxed text-muted">
        Built for speed, mods and playing together.
      </p>
      <p className="mt-3 text-[11.5px] text-muted">
        Version {info?.version ?? '0.1.0'}
        {info ? ` · Electron ${info.electron}` : ''}
      </p>

      <div className="mt-4 flex gap-2.5">
        <button type="button" className={pillClass}>
          Website
        </button>
        <button type="button" className={pillClass}>
          Discord
        </button>
        <button type="button" className={pillClass}>
          GitHub
        </button>
      </div>
    </Page>
  )
}
