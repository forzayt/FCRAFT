export default function Avatar({ className = 'h-10 w-10 rounded-xl' }) {
  return (
    <span className={`block overflow-hidden bg-[#1b1526] ${className}`}>
      <svg
        viewBox="0 0 8 8"
        shapeRendering="crispEdges"
        className="h-full w-full"
        aria-hidden="true"
      >
        <rect width="8" height="8" fill="#1b1526" />
        <rect x="1" y="1" width="6" height="1" fill="#2f1f14" />
        <rect x="0" y="2" width="2" height="2" fill="#2f1f14" />
        <rect x="6" y="2" width="2" height="2" fill="#2f1f14" />
        <rect x="2" y="2" width="4" height="4" fill="#c98e63" />
        <rect x="1" y="3" width="1" height="3" fill="#c98e63" />
        <rect x="6" y="3" width="1" height="3" fill="#c98e63" />
        <rect x="2" y="6" width="4" height="1" fill="#c98e63" />
        <rect x="2" y="3" width="1" height="1" fill="#f6f2ea" />
        <rect x="5" y="3" width="1" height="1" fill="#f6f2ea" />
        <rect x="2.5" y="3.2" width="0.6" height="0.7" fill="#3b5f8a" />
        <rect x="5" y="3.2" width="0.6" height="0.7" fill="#3b5f8a" />
        <rect x="3" y="5.2" width="2" height="0.5" fill="#7a4a2e" />
      </svg>
    </span>
  )
}
