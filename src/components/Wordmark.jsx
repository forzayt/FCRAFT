import { useId } from 'react'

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

export default function Wordmark() {
  const gradientId = `wm-a-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <>
      <span>FCR</span>
      <svg className="wm-a" viewBox="0 0 6 7" shapeRendering="crispEdges" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f5e9ff" />
            <stop offset="0.45" stopColor="#c084fc" />
            <stop offset="1" stopColor="#7c3aed" />
          </linearGradient>
        </defs>
        <g fill={`url(#${gradientId})`}>
          {CELLS.map(([x, y, w, h], index) => (
            <rect key={index} x={x} y={y} width={w} height={h} />
          ))}
        </g>
      </svg>
      <span>FT</span>
    </>
  )
}
