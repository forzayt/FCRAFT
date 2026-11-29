import { useState } from 'react'
import Page from '../components/Page'
import Switch from '../components/Switch'

const rowClass =
  'flex items-center gap-3.5 rounded-2xl border border-white/[0.07] bg-[#120e1a]/55 px-[18px] py-[15px] backdrop-blur-xl'

const pillClass =
  'rounded-[10px] border border-violet-500/30 bg-violet-500/15 px-4 py-2 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-500/30'

export default function Settings() {
  const [closeOnLaunch, setCloseOnLaunch] = useState(false)
  const [hardwareAcceleration, setHardwareAcceleration] = useState(true)
  const [memory, setMemory] = useState(4)

  return (
    <Page
      title="Settings"
      subtitle="Configure the launcher and the game client."
    >
      <div className="mt-6 flex flex-col gap-3">
        <div className={rowClass}>
          <div className="min-w-0 flex-1">
            <strong className="block text-sm font-semibold">Game directory</strong>
            <small className="mt-0.5 block text-[11.5px] text-muted">
              C:/Users/Forza/AppData/Roaming/.fcraft
            </small>
          </div>
          <button type="button" className={pillClass}>
            Browse
          </button>
        </div>

        <div className={rowClass}>
          <div className="min-w-0 flex-1">
            <strong className="block text-sm font-semibold">Allocated memory</strong>
            <small className="mt-0.5 block text-[11.5px] text-muted">
              {memory} GB of 16 GB system memory
            </small>
          </div>
          <input
            type="range"
            min="1"
            max="12"
            value={memory}
            onChange={(event) => setMemory(Number(event.target.value))}
            className="w-[200px] accent-violet-500"
          />
        </div>

        <div className={rowClass}>
          <div className="min-w-0 flex-1">
            <strong className="block text-sm font-semibold">
              Close launcher when the game starts
            </strong>
            <small className="mt-0.5 block text-[11.5px] text-muted">
              Free up resources while playing
            </small>
          </div>
          <Switch
            checked={closeOnLaunch}
            onChange={() => setCloseOnLaunch((value) => !value)}
          />
        </div>

        <div className={rowClass}>
          <div className="min-w-0 flex-1">
            <strong className="block text-sm font-semibold">
              Hardware acceleration
            </strong>
            <small className="mt-0.5 block text-[11.5px] text-muted">
              Use the GPU to render the launcher
            </small>
          </div>
          <Switch
            checked={hardwareAcceleration}
            onChange={() => setHardwareAcceleration((value) => !value)}
          />
        </div>

        <div className={rowClass}>
          <div className="min-w-0 flex-1">
            <strong className="block text-sm font-semibold">Language</strong>
            <small className="mt-0.5 block text-[11.5px] text-muted">
              Interface language
            </small>
          </div>
          <select className="rounded-[10px] border border-white/[0.12] bg-white/[0.06] px-3 py-[9px] text-xs">
            <option className="bg-[#17121f]">English</option>
            <option className="bg-[#17121f]">Deutsch</option>
            <option className="bg-[#17121f]">Français</option>
          </select>
        </div>
      </div>
    </Page>
  )
}
