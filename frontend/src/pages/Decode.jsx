import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Unlock, Copy, CheckCheck, FileText, SearchX, KeyRound } from 'lucide-react'
import Card, { CardHeader } from '../components/ui/Card'
import Button from '../components/ui/Button'
import DropZone from '../components/ui/DropZone'
import Page, { Banner, EmptyState, ErrorCard } from '../components/ui/Page'
import { decodeMessage } from '../api'

/** Reveals the message one character at a time. */
function Typewriter({ text }) {
  const letters = Array.from(text)
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (count >= letters.length) return
    const id = setTimeout(() => setCount(count + 1), 30)
    return () => clearTimeout(id)
  }, [count, letters.length])
  return (
    <p className="text-lg text-tx-primary font-mono break-all whitespace-pre-wrap" aria-label={text}>
      {letters.slice(0, count).join('')}
      <span className="inline-block w-0.5 h-5 ml-0.5 align-middle animate-blink bg-cyan" />
    </p>
  )
}

export default function Decode() {
  const [file, setFile] = useState(null)
  const [password, setPassword] = useState('')
  const [locked, setLocked] = useState('')        // why a password is needed, or empty
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState(false)

  function pick(next) {
    setFile(next); setPassword(''); setLocked(''); setError(''); setResult(null)
  }

  async function submit(e) {
    e.preventDefault()
    if (!file || loading) return
    setLoading(true); setError(''); setResult(null); setCopied(false)
    try {
      setResult(await decodeMessage(file, password))
      setLocked('')
    } catch (err) {
      if (err.passwordNeeded) setLocked(err.message)
      else setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(result.message)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy. Please select the text instead.')
    }
  }

  return (
    <Page icon={Unlock} tone="cyan" title="Reveal a Hidden Message" subtitle="Reads messages hidden with this app">
      <Card style={{ border: '1px solid rgba(34,211,238,0.12)' }}>
        <form onSubmit={submit} className="space-y-5">
          <CardHeader title="Encoded Image" subtitle="The image that contains a hidden message" />
          <DropZone onFileSelect={pick} label="Drop encoded image here or browse" scanning={loading} />
          {locked && (
            <div className="space-y-2">
              <label htmlFor="password" className="flex items-center gap-1.5 text-xs font-semibold text-warning" role="alert">
                <KeyRound size={13} /> {locked}
              </label>
              <input id="password" type="password" className="input" placeholder="Enter the password" autoComplete="off" autoFocus
                value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          )}
          <Button type="submit" variant="cyan" icon={Unlock} loading={loading} disabled={!file || (locked && !password)} className="w-full" size="lg">
            {loading ? 'Decoding…' : 'Decode Message'}
          </Button>
        </form>
      </Card>

      {error ? (
        <ErrorCard title="Decoding failed" message={error} onDismiss={() => setError('')} />
      ) : result?.found ? (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card style={{ border: '1px solid rgba(34,211,238,0.14)' }}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileText size={15} className="text-cyan" />
                <span className="text-sm font-bold text-tx-primary">Hidden Message</span>
              </div>
              <Button variant="cyan" size="xs" icon={copied ? CheckCheck : Copy} onClick={copy}>{copied ? 'Copied!' : 'Copy'}</Button>
            </div>
            <div className="rounded-xl p-5" style={{ background: '#040507', border: '1px solid rgba(34,211,238,0.18)' }}>
              <Typewriter key={result.message} text={result.message} />
            </div>
          </Card>
        </motion.div>
      ) : result ? (
        <Banner icon={SearchX} rgb="245,158,11" title="No hidden message found"
          text="The image may not contain one, or it was cropped or compressed after encoding." />
      ) : !locked && (
        <EmptyState tone="cyan" title="The message will appear here" text="Upload an image that was encoded with this app" />
      )}
    </Page>
  )
}
