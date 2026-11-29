import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Titlebar from './components/Titlebar'
import { asset } from './lib/assets'
import About from './pages/About'
import Home from './pages/Home'
import Mods from './pages/Mods'
import Servers from './pages/Servers'
import Settings from './pages/Settings'

function Background() {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      <video
        src={asset('bg_video.mp4')}
        autoPlay
        muted
        loop
        playsInline
        className="h-full w-full object-cover"
      />
      <div className="bg-shade absolute inset-0" />
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <div className="grid h-screen grid-cols-[88px_1fr] bg-[#0b0910] text-ink">
        <Sidebar />

        <div className="relative flex min-w-0 flex-col overflow-hidden">
          <Background />
          <Titlebar />

          <main className="relative z-10 min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/servers" element={<Servers />} />
              <Route path="/mods" element={<Mods />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/about" element={<About />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </HashRouter>
  )
}
