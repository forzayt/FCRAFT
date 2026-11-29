import { motion } from 'framer-motion'
import Avatar from '../components/Avatar'
import Icon from '../components/Icons'
import Wordmark from '../components/Wordmark'

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } }
}

const item = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }
  }
}

const tones = {
  purple: 'text-violet-300 bg-violet-500/15',
  yellow: 'text-[#f5b83d] bg-[#f5b83d]/[0.13]',
  blurple: 'text-[#8b95ff] bg-[#5865f2]/15'
}

function Live() {
  return (
    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-500">
      <i className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Live
    </span>
  )
}

function Trend() {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-500">
      <Icon name="arrowUp" className="h-[11px] w-[11px]" />
      +12%
    </span>
  )
}

function Stat({ icon, label, value, children }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-[#120e1a]/50 py-2.5 pl-3 pr-5 backdrop-blur-xl">
      <span className="grid h-[38px] w-[38px] place-items-center rounded-full bg-white/[0.06] text-[#d6cfe4]">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <span className="flex flex-col gap-px">
        <span className="text-[10.5px] text-muted">{label}</span>
        <span className="flex items-center gap-2 text-xl font-bold leading-tight">
          {value}
          {children}
        </span>
      </span>
    </div>
  )
}

function ActionCard({ icon, tone, title, subtitle }) {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -2 }}
      transition={{ duration: 0.15 }}
      className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-[#120e1a]/55 px-4 py-[13px] text-left backdrop-blur-xl transition-colors hover:bg-[#20192d]/75"
    >
      <span
        className={`grid h-[38px] w-[38px] shrink-0 place-items-center rounded-xl ${tones[tone]}`}
      >
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <strong className="text-[13px] font-semibold">{title}</strong>
        <span className="truncate text-[11px] text-muted">{subtitle}</span>
      </span>
      <Icon name="chevronRight" className="h-4 w-4 text-muted" />
    </motion.button>
  )
}

export default function Home() {
  return (
    <motion.section
      variants={container}
      initial="hidden"
      animate="show"
      className="flex min-h-full flex-col gap-4 px-7 pb-6 pt-2"
    >
      <motion.div
        variants={item}
        className="flex items-center justify-between gap-4"
      >
        <div className="flex gap-3.5">
          <Stat icon="layers" label="Online Servers" value="24">
            <Live />
          </Stat>
          <Stat icon="cloud" label="Total Players" value="12.5K+">
            <Trend />
          </Stat>
        </div>

        <button
          type="button"
          className="flex items-center gap-2.5 rounded-2xl p-1 pr-3 transition-colors hover:bg-white/5"
        >
          <Avatar />
          <span className="flex flex-col items-start gap-0.5">
            <strong className="text-[13px] font-semibold">ForzaYT</strong>
            <span className="flex items-center gap-1.5 text-[10px] text-muted">
              <i className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Online
            </span>
          </span>
          <Icon name="chevronDown" className="h-4 w-4 text-muted" />
        </button>
      </motion.div>

      <div className="flex max-w-[620px] flex-1 flex-col items-start justify-center py-1">
        <motion.p
          variants={item}
          className="mb-4 flex items-center gap-2.5 text-[11px] font-bold tracking-[0.34em] text-[#cdc6db]"
        >
          <span className="h-[9px] w-[9px] rounded-full bg-violet-500 shadow-[0_0_14px_#8b5cf6]" />
          WELCOME BACK
        </motion.p>

        <motion.h1
          variants={item}
          className="hero-title flex items-center text-white"
        >
          <Wordmark />
        </motion.h1>

        <motion.p
          variants={item}
          className="mb-2 mt-4 text-[clamp(15px,1.5vw,19px)] font-bold"
        >
          Join the ultimate Minecraft experience!
        </motion.p>

        <motion.p
          variants={item}
          className="max-w-[430px] text-[13px] leading-[1.65] text-muted"
        >
          Explore, build, and play with your friends on our amazing community
          server.
        </motion.p>

        <motion.div variants={item} className="mt-6 flex gap-3">
          <button
            type="button"
            className="inline-flex items-center gap-2.5 rounded-2xl bg-linear-to-b from-[#9a6cff] to-[#7c3aed] px-6 py-[13px] text-[13px] font-semibold text-white shadow-[0_10px_26px_rgba(124,58,237,0.4),inset_0_1px_0_rgba(255,255,255,0.28)] transition hover:brightness-110"
          >
            <Icon name="play" className="h-[17px] w-[17px]" />
            Play Now
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#120e1a]/55 px-6 py-[13px] text-[13px] font-semibold backdrop-blur-xl transition-colors hover:bg-white/[0.07]"
          >
            <Icon name="sliders" className="h-[17px] w-[17px]" />
            Server Settings
          </button>
        </motion.div>
      </div>

      <motion.div variants={item} className="grid grid-cols-3 gap-3.5">
        <ActionCard
          icon="bolt"
          tone="purple"
          title="Quick Play"
          subtitle="Jump into your favorite server"
        />
        <ActionCard
          icon="gift"
          tone="yellow"
          title="Get Add-ons"
          subtitle="Enhance your gameplay"
        />
        <ActionCard
          icon="discord"
          tone="blurple"
          title="Join Discord"
          subtitle="Be part of our community"
        />
      </motion.div>
    </motion.section>
  )
}
