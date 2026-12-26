import { motion } from 'framer-motion'

/* ── Base Card (unchanged API, upgraded visuals) ────────────────────── */
export default function Card({
  children,
  className = '',
  padding = 'p-6',
  elevated = false,
  noBorder = false,
  animate = true,
  glass = false,
  ...props
}) {
  const base   = glass ? 'glass' : elevated ? 'card-elevated' : 'card'
  const border = noBorder ? 'border-0' : ''

  if (!animate) {
    return (
      <div className={`${base} ${border} ${padding} ${className}`} {...props}>
        {children}
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className={`${base} ${border} ${padding} ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  )
}

/* ── Card subcomponents ─────────────────────────────────────────────── */
export function CardHeader({ title, subtitle, children, className = '' }) {
  return (
    <div className={`flex items-start justify-between mb-5 ${className}`}>
      <div>
        {title    && <h2 className="text-sm font-semibold text-tx-primary leading-none">{title}</h2>}
        {subtitle && <p className="text-xs text-tx-muted mt-1">{subtitle}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  )
}
