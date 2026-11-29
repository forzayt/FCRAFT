(function () {
  const CELLS = [
    [1, 0, 4, 1],
    [0, 1, 2, 1],
    [4, 1, 2, 1],
    [0, 2, 2, 1],
    [4, 2, 2, 1],
    [0, 3, 6, 1],
    [0, 4, 2, 1],
    [4, 4, 2, 1],
    [0, 5, 2, 1],
    [4, 5, 2, 1],
    [0, 6, 2, 1],
    [4, 6, 2, 1]
  ]

  const rects = CELLS.map(
    ([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`
  ).join('')

  // The pixel "A" inside the FCRAFT wordmark, kept as a gradient-filled SVG.
  FCRAFT.wordmark = function () {
    return `<span>FCR</span><svg class="wm-a" viewBox="0 0 6 7" shape-rendering="crispEdges" aria-hidden="true"><defs><linearGradient id="wm-a-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f5e9ff"/><stop offset="0.45" stop-color="#c084fc"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs><g fill="url(#wm-a-grad)">${rects}</g></svg><span>FT</span>`
  }
})()
