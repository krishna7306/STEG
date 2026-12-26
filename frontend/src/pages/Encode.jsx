import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Lock, Download, Sparkles } from 'lucide-react'
import Card, { CardHeader } from '../components/ui/Card'
import Button from '../components/ui/Button'
import DropZone from '../components/ui/DropZone'
import Page, { Banner, EmptyState, ErrorCard } from '../components/ui/Page'
import { encodeMessage } from '../api'

const MAX = 16
const byteLength = (text) => new TextEncoder().encode(text).length

function Compare({ before, after }) {
  const [split, setSplit] = useState(50)
  return (
    <div>
      <div className="relative w-fit max-w-full mx-auto rounded-xl overflow-hidden border border-accent/20">
        <img src={after} alt="Image with the hidden message" className="block max-w-full max-h-96" />
        <img src={before} alt="Original image" className="absolute inset-0 w-full h-full"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
        <div className="absolute inset-y-0 w-0.5 -ml-px bg-accent" style={{ left: `${split}%`, boxShadow: '0 0 8px rgba(79,140,255,0.8)' }} />
      </div>
      <input type="range" min="0" max="100" value={split} aria-label="Compare before and after"
        onChange={(e) => setSplit(Number(e.target.value))} className="w-full mt-4 accent-accent" />
      <div className="flex justify-between text-xs text-tx-secondary"><span>Before</span><span>After</span></div>
    </div>
  )
}

export default function Encode() {
  const [file, setFile] = useState(null)
  const [message, setMessage] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)      // { before, after } preview URLs

  useEffect(() => () => {
    if (result) { URL.revokeObjectURL(result.before); URL.revokeObjectURL(result.after) }
  }, [result])

  const used = byteLength(message)
  const over = used > MAX
  const fill = Math.min((used / MAX) * 100, 100)
  const ready = file && message.trim() && !over && !loading

  // Any edit makes the old result out of date
  const edit = (setter) => (value) => { setter(value); setResult(null); setError('') }

  async function submit(e) {
    e.preventDefault()
    if (!ready) return
    setLoading(true); setError(''); setResult(null)
    try {
      const png = await encodeMessage(file, message, password)
      setResult({ before: URL.createObjectURL(file), after: URL.createObjectURL(png) })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Page icon={Lock} tone="blue" title="Hide a Secret Message" width="max-w-6xl"
      subtitle={`Up to ${MAX} characters, with an optional password`}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <Card style={{ border: '1px solid rgba(79,140,255,0.12)' }}>
          <form onSubmit={submit} className="space-y-5">
            <CardHeader title="Cover Image" subtitle="The image that will carry the hidden message" />
            <DropZone onFileSelect={edit(setFile)} label="Drop cover image here or browse" scanning={loading} />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="message" className="text-xs font-semibold text-tx-secondary">Secret Message</label>
                <span className={`text-xs font-mono ${over ? 'text-danger' : 'text-tx-secondary'}`}>{used} / {MAX}</span>
              </div>
              <input id="message" className="input" placeholder="Type your secret message…" autoComplete="off"
                value={message} disabled={loading} onChange={(e) => edit(setMessage)(e.target.value)} />
              <div className="w-full h-1 rounded-full overflow-hidden bg-bg-border">
                <motion.div animate={{ width: `${fill}%` }} transition={{ duration: 0.2 }} className="h-full rounded-full"
                  style={{ background: over ? '#EF4444' : 'linear-gradient(90deg,#4F8CFF,#22D3EE)' }} />
              </div>
              {over && <p className="text-xs text-danger">Too long. Emoji and accented letters count as more than one character.</p>}
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-xs font-semibold text-tx-secondary">
                Password <span className="font-normal text-tx-muted">(optional)</span>
              </label>
              <input id="password" type="password" className="input" autoComplete="new-password"
                value={password} disabled={loading} onChange={(e) => edit(setPassword)(e.target.value)} />
            </div>

            <Button type="submit" icon={Lock} loading={loading} disabled={!ready} className="w-full" size="lg">
              {loading ? 'Encoding…' : 'Encode Message'}
            </Button>
          </form>
        </Card>

        {error ? (
          <ErrorCard title="Encoding failed" message={error} onDismiss={() => setError('')} />
        ) : result ? (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            <Banner icon={Sparkles} rgb="34,197,94" title="Message hidden successfully" />
            <Card padding="p-5">
              <CardHeader title="Image Comparison" subtitle="Drag the slider to compare" />
              <Compare {...result} />
            </Card>
            <a href={result.after} download="hidden-message.png"
              className="flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl text-sm font-medium bg-success/10 border border-success/25 text-success hover:border-success/50 transition-all">
              <Download size={14} /> Download Image
            </a>
            <p className="text-xs text-tx-secondary text-center">
              Send it as a file. Apps that compress images, like WhatsApp photos, can erase the message.
            </p>
          </motion.div>
        ) : (
          <EmptyState tone="blue" title="Your image will appear here" text="Upload an image and enter a message" />
        )}
      </div>
    </Page>
  )
}
