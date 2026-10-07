import React from 'react'

export function GlassBoxLogoSVG({ size = 36, showGlow = true, style = {} }) {
  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        filter: showGlow ? 'drop-shadow(0 0 10px rgba(0, 242, 254, 0.45))' : 'none',
        flexShrink: 0,
        ...style
      }}
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ width: '100%', height: '100%', overflow: 'visible' }}
      >
        <defs>
          {/* Cyan Node Glow Filter */}
          <filter id="cyanGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Blue Wireframe Glow */}
          <filter id="cubeEdgeGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Subtle Glass Fill Gradients */}
          <linearGradient id="topFaceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.04" />
          </linearGradient>

          <linearGradient id="leftFaceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.05" />
          </linearGradient>

          <linearGradient id="rightFaceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.03" />
          </linearGradient>
        </defs>

        {/* Isometric Cube Faces */}
        {/* Top Face */}
        <polygon
          points="50,12 88,31 50,50 12,31"
          fill="url(#topFaceGrad)"
          stroke="#38bdf8"
          strokeWidth="3"
          strokeLinejoin="round"
          filter="url(#cubeEdgeGlow)"
        />

        {/* Left Face (where the node graph lives) */}
        <polygon
          points="12,31 50,50 50,88 12,69"
          fill="url(#leftFaceGrad)"
          stroke="#3b82f6"
          strokeWidth="3.2"
          strokeLinejoin="round"
          filter="url(#cubeEdgeGlow)"
        />

        {/* Right Face */}
        <polygon
          points="50,50 88,31 88,69 50,88"
          fill="url(#rightFaceGrad)"
          stroke="#2563eb"
          strokeWidth="3"
          strokeLinejoin="round"
          filter="url(#cubeEdgeGlow)"
        />

        {/* Internal 3D depth structural lines */}
        <line
          x1="50"
          y1="12"
          x2="50"
          y2="50"
          stroke="#38bdf8"
          strokeWidth="2.5"
          opacity="0.75"
        />

        {/* --- Node Cube Network (Cyan Z-Pattern) --- */}
        {/* Connection Segment 1: Node 1 -> Node 2 */}
        <line
          x1="26"
          y1="44"
          x2="40"
          y2="53"
          stroke="#00f2fe"
          strokeWidth="2.8"
          strokeLinecap="round"
          filter="url(#cyanGlow)"
        />

        {/* Connection Segment 2: Node 2 -> Node 3 */}
        <line
          x1="40"
          y1="53"
          x2="32"
          y2="67"
          stroke="#00f2fe"
          strokeWidth="2.8"
          strokeLinecap="round"
          filter="url(#cyanGlow)"
        />

        {/* Connection Segment 3: Node 3 -> Node 4 */}
        <line
          x1="32"
          y1="67"
          x2="44"
          y2="76"
          stroke="#00f2fe"
          strokeWidth="2.8"
          strokeLinecap="round"
          filter="url(#cyanGlow)"
        />

        {/* Glowing Cyan Nodes */}
        {/* Node 1 */}
        <circle cx="26" cy="44" r="3.8" fill="#00f2fe" filter="url(#cyanGlow)" />
        <circle cx="26" cy="44" r="2.0" fill="#ffffff" />

        {/* Node 2 */}
        <circle cx="40" cy="53" r="3.8" fill="#00f2fe" filter="url(#cyanGlow)" />
        <circle cx="40" cy="53" r="2.0" fill="#ffffff" />

        {/* Node 3 */}
        <circle cx="32" cy="67" r="3.8" fill="#00f2fe" filter="url(#cyanGlow)" />
        <circle cx="32" cy="67" r="2.0" fill="#ffffff" />

        {/* Node 4 */}
        <circle cx="44" cy="76" r="3.8" fill="#00f2fe" filter="url(#cyanGlow)" />
        <circle cx="44" cy="76" r="2.0" fill="#ffffff" />
      </svg>
    </div>
  )
}

function GlassBoxLogo({ size = 36, showGlow = true, withText = false, subtitle = "Node cube", style = {} }) {
  if (!withText) {
    return <GlassBoxLogoSVG size={size} showGlow={showGlow} style={style} />
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', ...style }}>
      <GlassBoxLogoSVG size={size} showGlow={showGlow} />
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span
          style={{
            fontSize: `${Math.max(16, Math.round(size * 0.55))}px`,
            fontWeight: 800,
            letterSpacing: '1px',
            color: '#ffffff',
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            lineHeight: 1.1
          }}
        >
          Glass Box
        </span>
        {subtitle && (
          <span
            style={{
              fontSize: `${Math.max(10, Math.round(size * 0.3))}px`,
              color: '#94a3b8',
              letterSpacing: '0.5px',
              fontWeight: 500,
              lineHeight: 1.2
            }}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  )
}

export default GlassBoxLogo
