import { motion } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import { asset } from '../lib/assets'
import Icon from './Icons'

const items = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/servers', label: 'Servers', icon: 'servers' },
  { to: '/mods', label: 'Mods', icon: 'mods' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
  { to: '/about', label: 'About', icon: 'about' }
]

const spring = { type: 'spring', stiffness: 420, damping: 36 }

export default function Sidebar() {
  return (
    <aside className="relative z-20 flex flex-col border-r border-white/5 bg-[#0e0b14]">
      <div className="drag flex h-14 items-center justify-center">
        <img
          src={asset('logo.png')}
          alt="FCRAFT"
          className="no-drag h-10 w-10 rounded-xl"
        />
      </div>

      <nav className="flex flex-1 flex-col gap-1.5 p-2.5">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `relative flex flex-col items-center gap-1.5 rounded-xl px-1 pb-2.5 pt-3 text-[10.5px] tracking-[0.02em] transition-colors ${
                isActive
                  ? 'text-white'
                  : 'text-muted hover:bg-white/[0.045] hover:text-ink'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="nav-pill"
                    transition={spring}
                    className="absolute inset-0 rounded-xl bg-linear-to-b from-violet-500/35 to-violet-500/15 shadow-[inset_0_0_0_1px_rgba(139,92,246,0.35)]"
                  />
                )}
                {isActive && (
                  <motion.span
                    layoutId="nav-bar"
                    transition={spring}
                    className="absolute -left-2.5 bottom-3 top-3 w-[3px] rounded-r bg-violet-300 shadow-[0_0_14px_rgba(139,92,246,0.9)]"
                  />
                )}
                <span className="relative z-10">
                  <Icon name={item.icon} className="h-[21px] w-[21px]" />
                </span>
                <span className="relative z-10">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}

        <div className="flex-1" />

        <button
          type="button"
          onClick={() => window.fcraft?.win?.close()}
          className="flex flex-col items-center gap-1.5 rounded-xl px-1 pb-2.5 pt-3 text-[10.5px] text-[#8d859c] transition-colors hover:bg-white/[0.045] hover:text-ink"
        >
          <Icon name="exit" className="h-[21px] w-[21px]" />
          <span>Exit</span>
        </button>
      </nav>
    </aside>
  )
}
