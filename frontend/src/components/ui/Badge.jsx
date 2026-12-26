const COLOR_MAP = {
  default: 'bg-bg-elevated border-bg-border text-tx-secondary',
  accent:  'bg-accent/10  border-accent/20  text-accent',
  success: 'bg-success/10 border-success/20 text-success',
  warning: 'bg-warning/10 border-warning/20 text-warning',
  danger:  'bg-danger/10  border-danger/20  text-danger',
  info:    'bg-info/10    border-info/20    text-info',
  cyan:    'bg-cyan/10    border-cyan/20    text-cyan',
  purple:  'bg-purple/10  border-purple/20  text-purple',
}

const DOT_COLOR = {
  default: 'bg-tx-muted',
  success: 'bg-success',
  warning: 'bg-warning',
  danger:  'bg-danger',
  info:    'bg-info',
  cyan:    'bg-cyan',
  purple:  'bg-purple',
  accent:  'bg-accent',
}

export default function Badge({
  children,
  color     = 'default',
  dot       = false,
  className = '',
}) {
  return (
    <span
      className={`
        inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md
        text-2xs font-medium border
        ${COLOR_MAP[color] ?? COLOR_MAP.default}
        ${className}
      `}
    >
      {dot && (
        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${DOT_COLOR[color] ?? DOT_COLOR.accent}`} />
      )}
      {children}
    </span>
  )
}
