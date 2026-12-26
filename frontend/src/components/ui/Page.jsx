import { motion } from 'framer-motion'
import { AlertCircle, ChevronRight } from 'lucide-react'
import Button from './Button'

const TONES = {
  blue: { rgb: '79,140,255', text: 'text-accent' },
  cyan: { rgb: '34,211,238', text: 'text-cyan' },
  purple: { rgb: '167,139,250', text: 'text-purple' },
  green: { rgb: '34,197,94', text: 'text-success' },
}

/** Page wrapper with the coloured icon heading. */
export default function Page({ icon: Icon, tone, title, subtitle, width = 'max-w-4xl', children }) {
  const { rgb, text } = TONES[tone]
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.32, ease: 'easeOut' } }}
      className={`space-y-5 mx-auto ${width}`}
    >
      <div className="flex items-center gap-3">
        <motion.div
          whileHover={{ rotate: -8, scale: 1.1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 18 }}
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{
            background: `rgba(${rgb},0.12)`,
            border: `1px solid rgba(${rgb},0.25)`,
            boxShadow: `0 0 16px rgba(${rgb},0.18)`,
          }}
        >
          <Icon size={18} className={text} />
        </motion.div>
        <div>
          <h2 className="text-sm font-bold text-tx-primary">{title}</h2>
          <p className="text-xs text-tx-secondary">{subtitle}</p>
        </div>
      </div>
      {children}
    </motion.div>
  )
}

export function EmptyState({ tone, title, text }) {
  const { rgb } = TONES[tone]
  return (
    <div className="card flex flex-col items-center justify-center text-center gap-4 px-6 py-16">
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center"
        style={{ background: `rgba(${rgb},0.08)`, border: `1px solid rgba(${rgb},0.18)` }}
      >
        <ChevronRight size={24} className="text-tx-muted" />
      </div>
      <div>
        <p className="text-sm font-semibold text-tx-secondary">{title}</p>
        <p className="text-xs text-tx-muted mt-1">{text}</p>
      </div>
    </div>
  )
}

export function ErrorCard({ title, message, onDismiss }) {
  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      className="card p-6 space-y-4 self-start"
      style={{ border: '1px solid rgba(239,68,68,0.20)' }}
    >
      <div
        className="flex items-center gap-2.5 px-4 py-3 rounded-xl"
        style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.22)' }}
      >
        <AlertCircle size={15} className="text-danger flex-shrink-0" />
        <p className="text-sm font-semibold text-danger">{title}</p>
      </div>
      <p className="text-sm text-tx-secondary px-1">{message}</p>
      <Button variant="secondary" size="sm" onClick={onDismiss}>Dismiss</Button>
    </motion.div>
  )
}

/** Coloured result banner. rgb is the status colour. */
export function Banner({ icon: Icon, rgb, title, text }) {
  return (
    <div
      className="flex items-start gap-3 px-5 py-4 rounded-xl"
      style={{ background: `rgba(${rgb},0.07)`, border: `1px solid rgba(${rgb},0.22)` }}
    >
      <Icon size={18} className="mt-0.5 flex-shrink-0" style={{ color: `rgb(${rgb})` }} />
      <div>
        <p className="text-sm font-bold" style={{ color: `rgb(${rgb})` }}>{title}</p>
        {text && <p className="text-xs text-tx-secondary mt-1 leading-relaxed">{text}</p>}
      </div>
    </div>
  )
}
