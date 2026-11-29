import Icon from './Icons'

const buttonClass =
  'grid w-[46px] place-items-center text-[#c9c3d6] transition-colors hover:bg-white/10'

export default function Titlebar() {
  return (
    <header className="drag relative z-20 flex h-[42px] items-center justify-between">
      <span className="pl-5 text-[13px] tracking-[0.01em] text-[#bdb6cb]">
        Fcraft Launcher
      </span>

      <div className="no-drag flex h-full">
        <button
          type="button"
          aria-label="Minimize"
          onClick={() => window.fcraft?.win?.minimize()}
          className={buttonClass}
        >
          <Icon name="winMin" className="h-2.5 w-2.5" />
        </button>
        <button
          type="button"
          aria-label="Maximize"
          onClick={() => window.fcraft?.win?.toggleMaximize()}
          className={buttonClass}
        >
          <Icon name="winMax" className="h-2.5 w-2.5" />
        </button>
        <button
          type="button"
          aria-label="Close"
          onClick={() => window.fcraft?.win?.close()}
          className="grid w-[46px] place-items-center text-[#c9c3d6] transition-colors hover:bg-[#e81123] hover:text-white"
        >
          <Icon name="winClose" className="h-2.5 w-2.5" />
        </button>
      </div>
    </header>
  )
}
