import { useState } from 'react'
import Icon from '../components/Icons'
import Page from '../components/Page'
import Switch from '../components/Switch'

const tones = {
  purple: 'text-violet-300 bg-violet-500/15',
  yellow: 'text-[#f5b83d] bg-[#f5b83d]/[0.13]',
  blurple: 'text-[#8b95ff] bg-[#5865f2]/15'
}

const initialMods = [
  {
    name: 'Sodium',
    desc: 'Rendering optimization · 0.6.5',
    icon: 'bolt',
    tone: 'purple',
    on: true
  },
  {
    name: 'Lithium',
    desc: 'Game logic optimization · 0.6.3',
    icon: 'mods',
    tone: 'blurple',
    on: true
  },
  {
    name: 'Iris Shaders',
    desc: 'Shader support · 1.8.1',
    icon: 'layers',
    tone: 'yellow',
    on: false
  },
  {
    name: 'Fabric API',
    desc: 'Core library · 0.16.9',
    icon: 'settings',
    tone: 'purple',
    on: true
  }
]

export default function Mods() {
  const [mods, setMods] = useState(initialMods)

  const toggle = (name) => {
    setMods((current) =>
      current.map((mod) =>
        mod.name === name ? { ...mod, on: !mod.on } : mod
      )
    )
  }

  return (
    <Page title="Mods" subtitle="Toggle the mods bundled with FCRAFT.">
      <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
        {mods.map((mod) => (
          <div
            key={mod.name}
            className="flex flex-col gap-2.5 rounded-2xl border border-white/[0.07] bg-[#120e1a]/55 p-4 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between">
              <span
                className={`grid h-[34px] w-[34px] place-items-center rounded-[10px] ${tones[mod.tone]}`}
              >
                <Icon name={mod.icon} className="h-5 w-5" />
              </span>
              <Switch checked={mod.on} onChange={() => toggle(mod.name)} />
            </div>
            <strong className="text-[13.5px] font-semibold">{mod.name}</strong>
            <small className="text-[11.5px] text-muted">{mod.desc}</small>
          </div>
        ))}
      </div>
    </Page>
  )
}
