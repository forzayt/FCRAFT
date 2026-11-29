(function () {
  const stroke = (paths, options) => Object.assign({ paths, filled: false }, options)
  const filled = (paths, options) => Object.assign({ paths, filled: true }, options)

  const icons = {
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
    about: stroke('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path d="M12 7.8h.01"/>'),
    exit: stroke(
      '<path d="M9.5 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4.5"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9.5"/>'
    ),
    sliders: stroke(
      '<path d="M4 7h8M16 7h4M4 17h4M12 17h8"/><circle cx="14" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'
    ),
    gift: stroke(
      '<rect x="3" y="8" width="18" height="4" rx="1.2"/><path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8"/><path d="M12 8v13"/><path d="M12 8S10.6 3.5 8.3 3.5a2.2 2.2 0 0 0 0 4.5M12 8s1.4-4.5 3.7-4.5a2.2 2.2 0 0 1 0 4.5"/>'
    ),
    layers: stroke(
      '<rect x="3.5" y="4" width="17" height="4.5" rx="2.25"/><rect x="3.5" y="9.8" width="17" height="4.5" rx="2.25"/><rect x="3.5" y="15.6" width="17" height="4.5" rx="2.25"/>'
    ),
    cloud: stroke('<path d="M17.5 19a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0 6.3 9.2 4 4 0 0 0 7 19z"/>'),
    arrowUp: stroke('<path d="M12 19V5M6 11l6-6 6 6"/>'),
    chevronRight: stroke('<path d="m9 6 6 6-6 6"/>'),
    chevronDown: stroke('<path d="m6 9 6 6 6-6"/>'),
    winMin: stroke('<path d="M1 5h8"/>', { viewBox: '0 0 10 10', strokeWidth: 1.1 }),
    winMax: stroke('<rect x="1.3" y="1.3" width="7.4" height="7.4"/>', {
      viewBox: '0 0 10 10',
      strokeWidth: 1.1
    }),
    winClose: stroke('<path d="M1.3 1.3l7.4 7.4M8.7 1.3 1.3 8.7"/>', {
      viewBox: '0 0 10 10',
      strokeWidth: 1.1
    }),
    play: filled(
      '<path d="M8 5.2v13.6a1 1 0 0 0 1.54.84l10.4-6.8a1 1 0 0 0 0-1.68L9.54 4.36A1 1 0 0 0 8 5.2Z"/>'
    ),
    bolt: filled('<path d="M13.2 2 4.5 13.4h6.1L9.5 22l8.9-11.4h-6.1L13.2 2Z"/>'),
    discord: filled(
      '<path d="M20.317 4.3698a19.7913 19.7913 0 0 0-4.8851-1.5152.0741.0741 0 0 0-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 0 0-.0785-.037 19.7363 19.7363 0 0 0-4.8852 1.515.0699.0699 0 0 0-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 0 0 .0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 0 0 .0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 0 0-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 0 1-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 0 1 .0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 0 1 .0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 0 1-.0066.1276 12.2986 12.2986 0 0 1-1.873.8914.0766.0766 0 0 0-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 0 0 .0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 0 0 .0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 0 0-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189z"/>',
      { fillRule: 'evenodd' }
    )
  }

  FCRAFT.icons = icons

  // Renders an icon definition as an inline SVG string.
  FCRAFT.icon = function (name, className) {
    const def = icons[name]
    if (!def) return ''

    const paint = def.filled
      ? 'fill="currentColor" stroke="none"'
      : `fill="none" stroke="currentColor" stroke-width="${def.strokeWidth || 1.8}"`
    const rule = def.fillRule ? ` fill-rule="${def.fillRule}"` : ''

    return `<svg class="${className || 'ico'}" viewBox="${def.viewBox || '0 0 24 24'}" ${paint} stroke-linecap="round" stroke-linejoin="round"${rule} aria-hidden="true">${def.paths}</svg>`
  }
})()
