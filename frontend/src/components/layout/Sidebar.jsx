import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Lock, Unlock, ScanSearch, BarChart2, ShieldCheck } from 'lucide-react'
import { useStatus } from '../../StatusContext'

const NAV = [
  { to: '/encode',      icon: Lock,       label: 'Encode',      color: 'text-accent'  },
  { to: '/decode',      icon: Unlock,     label: 'Decode',      color: 'text-cyan'    },
  { to: '/analyze',     icon: ScanSearch, label: 'Analyze',     color: 'text-purple'  },
  { to: '/performance', icon: BarChart2,  label: 'Performance', color: 'text-success' },
]

export default function Sidebar() {
  const location = useLocation()
  const status   = useStatus()

  return (
    <aside
      className="w-16 md:w-[224px] flex-shrink-0 flex flex-col border-r border-bg-border"
      style={{ background: 'linear-gradient(180deg, #09090D 0%, #0A0C13 100%)' }}
    >
      {/* ── Logo ── */}
      <div className="flex items-center justify-center md:justify-start gap-3 px-3 md:px-5 py-[18px] border-b border-bg-border">
        <motion.div
          whileHover={{ rotate: 8, scale: 1.08 }}
          transition={{ type: 'spring', stiffness: 400, damping: 18 }}
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{
            background: 'linear-gradient(135deg, rgba(79,140,255,0.20), rgba(34,211,238,0.12))',
            border: '1px solid rgba(79,140,255,0.25)',
            boxShadow: '0 0 14px rgba(79,140,255,0.18)',
          }}
        >
          <ShieldCheck size={17} className="text-accent" />
        </motion.div>
        <div className="hidden md:block">
          <p
            className="text-sm font-bold leading-none"
            style={{
              background: 'linear-gradient(135deg,#ffffff,#4F8CFF)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            StegVault
          </p>
          <p className="text-2xs text-tx-muted mt-0.5">Image Steganography</p>
        </div>
      </div>

      {/* ── Nav ── */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto no-scrollbar">
        <p className="hidden md:block px-3 mb-2.5 text-2xs font-semibold text-tx-disabled uppercase tracking-widest">
          Workspace
        </p>

        {NAV.map(({ to, icon: Icon, label, color }) => {
          const active = location.pathname === to
          return (
            <NavLink key={to} to={to} className="block" aria-label={label}>
              <motion.div
                whileHover={{ x: active ? 0 : 3 }}
                whileTap={{ scale: 0.97 }}
                className={`nav-item ${active ? 'active' : ''}`}
              >
                <Icon
                  size={16}
                  className={`transition-colors duration-200 ${active ? color : 'text-tx-muted group-hover:text-tx-secondary'}`}
                />
                <span className={`hidden md:inline ${active ? 'text-tx-primary' : ''}`}>{label}</span>

                {active && (
                  <motion.div
                    layoutId="active-indicator"
                    className="hidden md:block ml-auto w-1.5 h-1.5 rounded-full bg-accent"
                    style={{ boxShadow: '0 0 6px rgba(79,140,255,0.8)' }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
              </motion.div>
            </NavLink>
          )
        })}

      </nav>

      {/* ── Bottom Status ── */}
      <div className="border-t border-bg-border px-4 py-4">
        {/* Backend indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center justify-center md:justify-start gap-2"
        >
          <AnimatePresence mode="wait">
            {status.loading ? (
              <motion.span key="loading" className="status-dot status-dot-idle" />
            ) : status.online ? (
              <motion.span key="online"
                initial={{ scale: 0 }} animate={{ scale: 1 }}
                className="status-dot status-dot-online" />
            ) : (
              <motion.span key="offline"
                initial={{ scale: 0 }} animate={{ scale: 1 }}
                className="status-dot status-dot-offline" />
            )}
          </AnimatePresence>
          <div className="hidden md:block flex-1 min-w-0">
            <p className="text-xs font-medium text-tx-secondary truncate">
              {status.loading ? 'Connecting…' : status.online ? 'Ready' : 'Server offline'}
            </p>
            <p className="text-2xs text-tx-muted">
              {status.online ? `Running on ${status.device === 'cuda' ? 'GPU' : 'CPU'}` : !status.loading && 'Start app.py'}
            </p>
          </div>
        </motion.div>

      </div>
    </aside>
  )
}
