import { useLocation } from 'react-router-dom'
import { Wifi, WifiOff, ChevronRight } from 'lucide-react'
import { useStatus } from '../../StatusContext'

const PAGE_META = {
  '/encode':      { title: 'Encode',      subtitle: 'Hide a secret message inside an image' },
  '/decode':      { title: 'Decode',      subtitle: 'Read a hidden message from an image' },
  '/analyze':     { title: 'Analyze',     subtitle: 'Check an image for hidden data' },
  '/performance': { title: 'Performance', subtitle: 'How well the models work' },
}

export default function TopBar() {
  const { pathname } = useLocation()
  const meta   = PAGE_META[pathname] ?? { title: 'StegVault', subtitle: '' }
  const status = useStatus()

  // Breadcrumb segments
  const crumbs = pathname.split('/').filter(Boolean)

  return (
    <header
      className="flex items-center justify-between px-6 py-[14px] border-b border-bg-border flex-shrink-0"
      style={{ background: 'rgba(9,9,13,0.95)', backdropFilter: 'blur(12px)' }}
    >
      {/* Left — breadcrumb + title */}
      <div>
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 mb-0.5">
          <span className="text-2xs text-tx-disabled">StegVault</span>
          {crumbs.map((c, i) => (
            <span key={c} className="flex items-center gap-1.5">
              <ChevronRight size={10} className="text-tx-disabled" />
              <span className={`text-2xs font-medium ${i === crumbs.length - 1 ? 'text-accent' : 'text-tx-muted'}`}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </span>
            </span>
          ))}
        </div>
        <h1 className="text-[15px] font-bold text-tx-primary leading-none">{meta.title}</h1>
        <p className="text-2xs text-tx-muted mt-0.5">{meta.subtitle}</p>
      </div>

      {!status.loading && (
        <div className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-2xs font-medium border
          ${status.online ? 'bg-success/10 border-success/20 text-success' : 'bg-danger/10 border-danger/20 text-danger'}`}>
          {status.online ? <Wifi size={11} /> : <WifiOff size={11} />}
          <span>{status.online ? 'Connected' : 'Server offline'}</span>
        </div>
      )}
    </header>
  )
}
