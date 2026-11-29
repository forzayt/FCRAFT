// Starts the Vite dev server, waits until it accepts connections, then launches
// Electron pointed at it. Closing either process tears both down.
const { spawn } = require('node:child_process')
const path = require('node:path')
const net = require('node:net')

const PORT = 5173
const DEV_URL = `http://localhost:${PORT}`
const VITE_BIN = path.join(__dirname, '..', 'node_modules', 'vite', 'bin', 'vite.js')

const vite = spawn(process.execPath, [VITE_BIN], { stdio: 'inherit' })

let electron = null
let stopping = false

function stop(code = 0) {
  if (stopping) return
  stopping = true
  if (electron && !electron.killed) electron.kill()
  if (!vite.killed) vite.kill()
  process.exit(code)
}

function startElectron() {
  if (stopping) return

  electron = spawn(require('electron'), ['.'], {
    stdio: 'inherit',
    env: { ...process.env, VITE_DEV_SERVER_URL: DEV_URL }
  })

  electron.on('close', (code) => stop(code ?? 0))
}

function waitForServer(attempt = 0) {
  if (stopping) return

  if (attempt > 150) {
    console.error('Vite dev server did not start in time.')
    stop(1)
    return
  }

  const socket = net.connect(PORT, '127.0.0.1')
  socket.once('connect', () => {
    socket.destroy()
    startElectron()
  })
  socket.once('error', () => {
    socket.destroy()
    setTimeout(() => waitForServer(attempt + 1), 200)
  })
}

vite.on('close', (code) => {
  if (!stopping) stop(code ?? 1)
})

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))

waitForServer()
