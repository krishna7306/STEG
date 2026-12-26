import { useState } from 'react'
import { motion } from 'framer-motion'
import { ScanSearch, ShieldAlert, ShieldCheck } from 'lucide-react'
import Card, { CardHeader } from '../components/ui/Card'
import Button from '../components/ui/Button'
import DropZone from '../components/ui/DropZone'
import Page, { Banner, EmptyState, ErrorCard } from '../components/ui/Page'
import { analyzeImage } from '../api'

function Ring({ value, color }) {
  const r = 58
  const length = 2 * Math.PI * r
  return (
    <div className="relative w-40 h-40 flex-shrink-0">
      <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90 confidence-ring">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#1A1D27" strokeWidth="10" />
        <motion.circle cx="70" cy="70" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={length} initial={{ strokeDashoffset: length }}
          animate={{ strokeDashoffset: length * (1 - value / 100) }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-2xl font-black font-mono" style={{ color }}>{value.toFixed(1)}%</p>
        <p className="text-xs text-tx-secondary mt-1">hidden data</p>
      </div>
      <div className="absolute inset-0 rounded-full pointer-events-none" style={{ boxShadow: `0 0 32px ${color}40` }} />
    </div>
  )
}

function Bar({ label, value, color }) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-tx-secondary">{label}</span>
        <span className="font-mono font-bold text-tx-primary">{value.toFixed(1)}%</span>
      </div>
      <div className="w-full h-2 rounded-full overflow-hidden bg-bg-border">
        <motion.div className="h-full rounded-full" style={{ background: color }}
          initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
      </div>
    </div>
  )
}

export default function Analyze() {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  async function submit(e) {
    e.preventDefault()
    if (!file || loading) return
    setLoading(true); setError(''); setResult(null)
    try {
      setResult(await analyzeImage(file))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // The model is never fully certain, so do not show 0% or 100%
  const hidden = result && Math.min(99.9, Math.max(0.1, result.probability * 100))

  return (
    <Page icon={ScanSearch} tone="purple" title="Check for Hidden Data" subtitle="Estimates whether an image contains a hidden message">
      <Card style={{ border: '1px solid rgba(167,139,250,0.14)' }}>
        <form onSubmit={submit} className="space-y-5">
          <CardHeader title="Target Image" subtitle="Upload any image to check it" />
          <DropZone onFileSelect={(f) => { setFile(f); setResult(null); setError('') }}
            label="Drop image to analyze or browse" scanning={loading} />
          <Button type="submit" variant="purple" icon={ScanSearch} loading={loading} disabled={!file} className="w-full" size="lg">
            {loading ? 'Analyzing…' : 'Analyze Image'}
          </Button>
        </form>
      </Card>

      {error ? (
        <ErrorCard title="Analysis failed" message={error} onDismiss={() => setError('')} />
      ) : result ? (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
          <Banner
            icon={result.hidden ? ShieldAlert : ShieldCheck}
            rgb={result.hidden ? '239,68,68' : '34,197,94'}
            title={result.hidden ? 'Hidden data detected' : 'No hidden data found'}
            text="This check is trained on images made by this app and can miss other hiding methods."
          />
          <Card className="flex flex-col sm:flex-row items-center gap-8">
            <Ring value={hidden} color={result.hidden ? '#EF4444' : '#22C55E'} />
            <div className="w-full space-y-4">
              <Bar label="Has hidden data" value={hidden} color="linear-gradient(90deg,#EF4444,#F87171)" />
              <Bar label="Clean image" value={100 - hidden} color="linear-gradient(90deg,#22C55E,#4ADE80)" />
            </div>
          </Card>
        </motion.div>
      ) : (
        <EmptyState tone="purple" title="The result will appear here" text="Upload an image and click Analyze Image" />
      )}
    </Page>
  )
}
