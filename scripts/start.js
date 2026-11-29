// The only entry point: `npm start` runs this file, which boots the Vite dev
// server (unless one is already running on the port), waits for it, then opens
// the Electron app against it. No build step required.
const { spawn } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')

const HOST = '127.0.0.1'
const PORT = 5173
const DEV_URL = `http://${HOST}:${PORT}`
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

// HTTP check instead of a raw TCP check: Vite may listen on IPv4 or IPv6 only,
// and fetch() follows the same resolution the Electron window will use.
async function isServerUp() {
  try {
    const response = await fetch(DEV_URL, { method: 'GET' })
    if (response.body) response.body.cancel().catch(() => {})
    return response.ok
  } catch {
    return false
  }
}

async function waitForServer(attempt = 0) {
  if (stopping) return false
  if (attempt > 150) return false
  if (await isServerUp()) return true
  await new Promise((resolve) => setTimeout(resolve, 200))
  return waitForServer(attempt + 1)
}

function openApp() {
  if (stopping) return

  console.log(`Opening Electron on ${DEV_URL}`)

  electron = spawn(require('electron'), ['.'], {
    stdio: 'inherit',
    env: { ...process.env, VITE_DEV_SERVER_URL: DEV_URL }
  })

  electron.on('error', (error) => {
    console.error(`Failed to open Electron: ${error.message}`)
    stop(1)
  })

  electron.on('close', (code) => stop(code ?? 0))
}

async function main() {
  if (!fs.existsSync(VITE_BIN) || !fs.existsSync(ELECTRON_BIN)) {
    console.error('\nDependencies are missing. Run "npm install" once, then "npm start".\n')
    stop(1)
    return
  }

  // Reuse a dev server that is already running on the port.
  if (!(await isServerUp())) {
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

  if (!(await waitForServer())) {
    console.error(`Vite dev server did not start on ${DEV_URL}.`)
    stop(1)
    return
  }

  openApp()
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))

main()
