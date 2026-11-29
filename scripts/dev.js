// Starts the Vite dev server (if it is not already running), waits until it
// accepts connections, then launches Electron pointed at it. Closing either
// process tears both down. No build step required.
const { spawn } = require('node:child_process')
const path = require('node:path')
const net = require('node:net')
const fs = require('node:fs')

const PORT = 5173
const DEV_URL = `http://localhost:${PORT}`
const VITE_BIN = path.join(__dirname, '..', 'node_modules', 'vite', 'bin', 'vite.js')
const ELECTRON_BIN = path.join(__dirname, '..', 'node_modules', 'electron')

let vite = null
let electron = null
let stopping = false

function stop(code = 0) {
  if (stopping) return
  stopping = true
  if (electron && !electron.killed) electron.kill()
  if (vite && !vite.killed) vite.kill()
  process.exit(code)
}

function probe(port) {
  return new Promise((resolve) => {
    const socket = net.connect(port, '127.0.0.1')
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => {
      socket.destroy()
      resolve(false)
    })
  })
}

async function waitForServer(attempt = 0) {
  if (stopping) return false
  if (attempt > 150) return false
  if (await probe(PORT)) return true
  await new Promise((resolve) => setTimeout(resolve, 200))
  return waitForServer(attempt + 1)
}

function startElectron() {
  if (stopping) return

  electron = spawn(require('electron'), ['.'], {
    stdio: 'inherit',
    env: { ...process.env, VITE_DEV_SERVER_URL: DEV_URL }
  })

  electron.on('close', (code) => stop(code ?? 0))
}

async function main() {
  if (!fs.existsSync(VITE_BIN)) {
    console.error(
      '\nVite is not installed. Run "npm install" once, then try again.\n'
    )
    stop(1)
    return
  }

  if (!fs.existsSync(ELECTRON_BIN)) {
    console.error(
      '\nElectron is not installed. Run "npm install" once, then try again.\n'
    )
    stop(1)
    return
  }

  // Reuse a dev server that is already running on the port.
  if (!(await probe(PORT))) {
    vite = spawn(process.execPath, [VITE_BIN], { stdio: 'inherit' })

    vite.on('error', (error) => {
      console.error(`Failed to start Vite: ${error.message}`)
      stop(1)
    })

    vite.on('close', (code) => {
      if (!stopping) stop(code ?? 1)
    })
  } else {
    console.log(`Vite already running on ${DEV_URL}`)
  }

  const ready = await waitForServer()

  if (!ready) {
    console.error(`Vite dev server did not start on ${DEV_URL}.`)
    stop(1)
    return
  }

  startElectron()
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))

main()
