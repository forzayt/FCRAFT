const infoList = document.getElementById('info')
const statusEl = document.getElementById('status')
const clicker = document.getElementById('clicker')

const LABELS = {
  name: 'App',
  version: 'Version',
  electron: 'Electron',
  chrome: 'Chrome',
  node: 'Node',
  platform: 'Platform'
}

function addRow(label, value) {
  const row = document.createElement('div')
  const dt = document.createElement('dt')
  const dd = document.createElement('dd')
  dt.textContent = label
  dd.textContent = value
  row.append(dt, dd)
  infoList.append(row)
}

async function loadInfo() {
  const info = await window.fcraft.getInfo()
  for (const [key, label] of Object.entries(LABELS)) {
    if (info[key]) addRow(label, info[key])
  }
  statusEl.textContent = 'ready'
}

let clicks = 0
clicker.addEventListener('click', () => {
  clicks += 1
  clicker.textContent = `Clicked ${clicks} time${clicks === 1 ? '' : 's'}`
})

loadInfo().catch((error) => {
  statusEl.textContent = `failed: ${error.message}`
})
