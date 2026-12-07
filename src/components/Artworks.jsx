// Ilustrações geométricas em SVG — estética bauhausiana, sem assets externos.

const ink = '#213435'
const forest = '#46685b'
const sage = '#648a64'
const pale = '#a6b985'
const sand = '#e1e3ac'
const paper = '#fbf6e7'

export function HeroArt() {
  return (
    <svg viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="1000" height="420" fill={sand} />
      <path d="M0 0h430L110 420H0z" fill={forest} />
      <path d="M430 0h210L310 420H110z" fill={sage} />
      <path d="M640 0h220L530 420H310z" fill={sand} />
      <path d="M860 0h140v420H530z" fill={forest} />
      <path d="M0 0h70L0 150z" fill={ink} />
      <path d="M150 0h44L0 420H0L-10 340z" fill={ink} opacity="0.85" />
      <rect x="600" y="262" width="400" height="158" fill={ink} />
      <circle cx="812" cy="332" r="82" fill={pale} />
      <circle cx="812" cy="332" r="54" fill={forest} />
      <path d="M812 250a82 82 0 0 1 82 82h-82z" fill={sand} />
      <path d="M980 0v262" stroke={ink} strokeWidth="6" />
      <path d="M0 404h1000" stroke={ink} strokeWidth="6" />
      <path d="M470 0v262" stroke={ink} strokeWidth="3" />
      <rect x="676" y="62" width="126" height="126" fill="none" stroke={ink} strokeWidth="4" />
      <circle cx="739" cy="125" r="38" fill={sand} stroke={ink} strokeWidth="4" />
    </svg>
  )
}

export function CircleArt() {
  return (
    <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="300" height="300" fill={sand} />
      <circle cx="150" cy="150" r="108" fill={forest} />
      <path d="M150 42a108 108 0 0 1 108 108H150z" fill={paper} stroke={ink} strokeWidth="3" />
      <path d="M58 242 242 58" stroke={ink} strokeWidth="20" />
      <path d="M58 242 242 58" stroke={sand} strokeWidth="6" />
      <path d="M0 300h300" stroke={ink} strokeWidth="5" />
    </svg>
  )
}

export function TrianglesArt() {
  return (
    <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="300" height="300" fill={sand} />
      <path d="M34 46h126L34 170z" fill={pale} stroke={ink} strokeWidth="3" />
      <path d="M86 264V64l168 200z" fill={forest} stroke={ink} strokeWidth="3" />
      <path d="M206 34l68 68-68 68z" fill={sage} stroke={ink} strokeWidth="3" />
      <path d="M0 280h300" stroke={ink} strokeWidth="5" />
    </svg>
  )
}

export function TrianglePanelArt() {
  return (
    <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="300" height="300" fill={sand} />
      <path d="M30 36h220L30 256z" fill={sage} stroke={ink} strokeWidth="3" />
      <rect x="262" y="36" width="16" height="228" fill="none" stroke={ink} strokeWidth="3" />
      <path d="M30 282h248" stroke={ink} strokeWidth="5" />
    </svg>
  )
}

export function EyeArt() {
  return (
    <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="300" height="300" fill={sand} />
      <ellipse cx="150" cy="150" rx="126" ry="72" fill="none" stroke={ink} strokeWidth="4" />
      <circle cx="150" cy="150" r="60" fill={forest} stroke={ink} strokeWidth="3" />
      <circle cx="150" cy="150" r="36" fill={sage} stroke={ink} strokeWidth="3" />
      <circle cx="150" cy="150" r="15" fill={sand} stroke={ink} strokeWidth="3" />
      <path d="M0 282h300" stroke={ink} strokeWidth="5" />
    </svg>
  )
}
