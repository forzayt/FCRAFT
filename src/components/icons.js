(function () {
  const stroke = (body) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`

  const filled = (body) =>
    `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${body}</svg>`

  const win = (body) =>
    `<svg viewBox="0 0 10 10" aria-hidden="true">${body}</svg>`

  FCRAFT.icons = {
    home: stroke(
      '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9.5"/>'
    ),
    servers: stroke(
      '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/>'
    ),
    mods: stroke(
      '<path d="M12 2.8 20.5 7v10L12 21.2 3.5 17V7z"/><path d="M3.5 7 12 11.2 20.5 7M12 11.2v10"/>'
    ),
    settings: stroke(
      '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'
    ),
    about: stroke(
      '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path d="M12 7.8h.01"/>'
    ),
    exit: stroke(
      '<path d="M9.5 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4.5"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9.5"/>'
    ),
    play: filled(
      '<path d="M8 5.2v13.6a1 1 0 0 0 1.54.84l10.4-6.8a1 1 0 0 0 0-1.68L9.54 4.36A1 1 0 0 0 8 5.2Z"/>'
    ),
    sliders: stroke(
      '<path d="M4 7h8M16 7h4M4 17h4M12 17h8"/><circle cx="14" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'
    ),
    bolt: filled('<path d="M13.2 2 4.5 13.4h6.1L9.5 22l8.9-11.4h-6.1L13.2 2Z"/>'),
    gift: stroke(
      '<rect x="3" y="8" width="18" height="4" rx="1.2"/><path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8"/><path d="M12 8v13"/><path d="M12 8S10.6 3.5 8.3 3.5a2.2 2.2 0 0 0 0 4.5M12 8s1.4-4.5 3.7-4.5a2.2 2.2 0 0 1 0 4.5"/>'
    ),
    discord: filled(
      '<path d="M7.2 6.4A13 13 0 0 1 12 5.5a13 13 0 0 1 4.8.9c2.3 3.3 3.1 6.7 2.8 10.2a13.4 13.4 0 0 1-4.1 2.1l-.8-1.3a9 9 0 0 1-5.4 0l-.8 1.3a13.4 13.4 0 0 1-4.1-2.1c-.3-3.5.5-6.9 2.8-10.2Z"/><circle cx="9.4" cy="12" r="1.3" fill="#12101a"/><circle cx="14.6" cy="12" r="1.3" fill="#12101a"/>'
    ),
    layers: stroke(
      '<rect x="3.5" y="4" width="17" height="4.5" rx="2.25"/><rect x="3.5" y="9.8" width="17" height="4.5" rx="2.25"/><rect x="3.5" y="15.6" width="17" height="4.5" rx="2.25"/>'
    ),
    cloud: stroke(
      '<path d="M17.5 19a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0 6.3 9.2 4 4 0 0 0 7 19z"/>'
    ),
    arrowUp: stroke('<path d="M12 19V5M6 11l6-6 6 6"/>'),
    chevronRight: stroke('<path d="m9 6 6 6-6 6"/>'),
    chevronDown: stroke('<path d="m6 9 6 6 6-6"/>'),
    winMin: win('<path d="M1 5h8" stroke="currentColor" stroke-width="1.1"/>'),
    winMax: win(
      '<rect x="1.3" y="1.3" width="7.4" height="7.4" fill="none" stroke="currentColor" stroke-width="1.1"/>'
    ),
    winClose: win(
      '<path d="M1.3 1.3l7.4 7.4M8.7 1.3 1.3 8.7" stroke="currentColor" stroke-width="1.1"/>'
    )
  }
})()
