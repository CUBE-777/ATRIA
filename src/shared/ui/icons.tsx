const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
} as const

export function MenuIcon() {
  return (
    <svg {...base}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}

export function CloseIcon() {
  return (
    <svg {...base}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

/** Points toward the end of the line (right in LTR, left in RTL). */
export function ArrowForwardIcon() {
  return (
    <svg {...base} className="icon-forward">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

/** Points toward the start of the line (left in LTR, right in RTL). */
export function ArrowBackIcon() {
  return (
    <svg {...base} className="icon-back">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}
