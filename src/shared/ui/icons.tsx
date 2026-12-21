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

/** External link marker (directional neutrality: not mirrored). */
export function ExternalIcon() {
  return (
    <svg {...base}>
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  )
}

/** Chat bubble used for WhatsApp (generic glyph, not the WhatsApp logo). */
export function ChatIcon() {
  return (
    <svg {...base}>
      <path d="M21 12a8 8 0 0 1-11.9 7L4 20.5l1.5-4.8A8 8 0 1 1 21 12z" />
    </svg>
  )
}

export function MailIcon() {
  return (
    <svg {...base}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  )
}

export function CheckIcon() {
  return (
    <svg {...base}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}
