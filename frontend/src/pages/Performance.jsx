import { useEffect, useState } from 'react'
import { BarChart2 } from 'lucide-react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import Card, { CardHeader } from '../components/ui/Card'
import Page, { ErrorCard } from '../components/ui/Page'
import { getMetrics } from '../api'

// Rounds down, so 100% only ever means every single one
const pct = (v, digits = 1) => {
  const scale = 10 ** digits
  return `${v === 1 ? 100 : (Math.floor(v * 100 * scale + 1e-6) / scale).toFixed(digits)}%`
}

const TOP = { blue: 'border-t-accent', cyan: 'border-t-cyan', green: 'border-t-success', purple: 'border-t-purple' }

function Metric({ label, value, note, tone }) {
  return (
    <div className={`card p-4 border-t-2 ${TOP[tone]}`}>
      <p className="text-xs text-tx-secondary">{label}</p>
      <p className="text-2xl font-bold text-tx-primary font-mono my-1">{value}</p>
      <p className="text-xs text-tx-secondary leading-snug">{note}</p>
    </div>
  )
}

function Table({ head, rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-bg-border">
            {head.map((h, i) => (
              <th key={i} scope="col" className={`py-2.5 pl-3 first:pl-0 font-semibold text-tx-secondary ${i ? 'text-right' : 'text-left'}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, ...cells]) => (
            <tr key={label} className="border-b border-bg-border">
              <th scope="row" className="py-2.5 text-left font-normal text-tx-secondary">{label}</th>
              {cells.map((c, i) => <td key={i} className="py-2.5 pl-3 text-right font-mono text-tx-primary whitespace-nowrap">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Cell({ value, good, note }) {
  return (
    <div className={`py-4 rounded-xl text-center border ${good ? 'bg-success/10 border-success/25' : 'bg-danger/10 border-danger/20'}`}>
      <p className={`text-lg font-bold font-mono ${good ? 'text-success' : 'text-danger'}`}>{value.toLocaleString()}</p>
      <p className="text-xs text-tx-secondary">{note}</p>
    </div>
  )
}

const ChartTip = ({ active, payload }) => active && payload?.length ? (
  <div className="card p-3 text-xs">
    <p className="text-tx-secondary">Step {payload[0].payload.step.toLocaleString()}</p>
    <p className="font-mono font-semibold text-tx-primary">{payload[0].value.toFixed(2)}%</p>
  </div>
) : null

export default function Performance() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { getMetrics().then(setData, (err) => setError(err.message)) }, [])

  const { test, photos, previous, training } = data ?? {}
  const det = test?.detector
  const both = (label, get) => [label, get(test), ...(photos ? [get(photos)] : [])]

  return (
    <Page icon={BarChart2} tone="green" title="Model Performance" width="max-w-6xl"
      subtitle={test ? `Measured on ${test.images.toLocaleString()} images not used in training, each with a new random message` : 'Loading results…'}>
      {error && <ErrorCard title="Could not load results" message={error} onDismiss={() => setError('')} />}
      {data && (
        <>
          <h3 className="text-sm font-semibold text-tx-primary pt-2">Hiding and reading messages</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Metric tone="blue" label="Bit accuracy" value={pct(test.bit_accuracy, 2)} note="Bits read correctly, before error correction" />
            <Metric tone="blue" label="Messages recovered" value={pct(test.recovered)} note="Whole message read back exactly" />
            <Metric tone="blue" label="PSNR" value={`${test.psnr.toFixed(1)} dB`} note="Closeness to the original. Above 40 is very hard to see" />
            <Metric tone="blue" label="SSIM" value={test.ssim.toFixed(3)} note="Similarity to the original. 1 is identical" />
          </div>

          <h3 className="text-sm font-semibold text-tx-primary pt-2">Detecting hidden data</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Metric tone="purple" label="Accuracy" value={pct(det.accuracy)} note="All images judged correctly" />
            <Metric tone="purple" label="Precision" value={pct(det.precision)} note="Flagged images that really had data" />
            <Metric tone="purple" label="Recall" value={pct(det.recall)} note="Images with data that were caught" />
            <Metric tone="purple" label="ROC AUC" value={det.auc.toFixed(3)} note="Separation of the two groups. 1 is perfect" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader title="Confusion Matrix" subtitle="What the detector said about each test image" />
              <div className="grid grid-cols-[auto_1fr_1fr] gap-2 items-center text-xs text-tx-secondary">
                <span /><span className="text-center">Judged clean</span><span className="text-center">Judged hidden</span>
                <span className="pr-2">Clean image</span><Cell good value={det.tn} note="Correct" /><Cell value={det.fp} note="Wrong" />
                <span className="pr-2">Hidden data</span><Cell value={det.fn} note="Wrong" /><Cell good value={det.tp} note="Correct" />
              </div>
            </Card>
            <Card>
              <CardHeader title="Bit Accuracy During Training" subtitle="Checked on separate images as training went on" />
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={training.map((p) => ({ step: p.step, accuracy: p.bit_accuracy * 100 }))} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="#1A1D27" vertical={false} />
                    <XAxis dataKey="step" type="number" domain={[0, 'dataMax']} tickFormatter={(v) => v.toLocaleString()} tick={{ fill: '#8E99B5', fontSize: 11 }} stroke="#1A1D27" />
                    <YAxis domain={[95, 100]} ticks={[95, 96, 97, 98, 99, 100]} unit="%" width={44} tick={{ fill: '#8E99B5', fontSize: 11 }} stroke="#1A1D27" />
                    <Tooltip content={<ChartTip />} />
                    <Area dataKey="accuracy" stroke="#4F8CFF" strokeWidth={2} fill="#4F8CFF" fillOpacity={0.1} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-tx-secondary mt-2">Horizontal: training steps. Vertical axis starts at 95%.</p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            <Card>
              <CardHeader title="All Results" subtitle="Test images and real photos" />
              <Table head={['', 'Test images', ...(photos ? ['Real photos'] : [])]} rows={[
                both('Images', (m) => m.images.toLocaleString()),
                both('Bit accuracy', (m) => pct(m.bit_accuracy, 2)),
                both('Messages recovered', (m) => pct(m.recovered)),
                both('PSNR', (m) => `${m.psnr.toFixed(1)} dB`),
                both('SSIM', (m) => m.ssim.toFixed(3)),
                both('Detection accuracy', (m) => pct(m.detector.accuracy)),
                both('Recovered after light JPEG (quality 95)', (m) => pct(m.jpeg['95'])),
                both('Recovered after JPEG (quality 75)', (m) => pct(m.jpeg['75'])),
              ]} />
            </Card>
            {previous && (
              <Card>
                <CardHeader title="Improvement" subtitle="Compared with the previous model, on new messages" />
                <Table head={['', 'Previous', 'Now']} rows={[
                  ['Bit accuracy', pct(previous.bit_accuracy), pct(test.bit_accuracy, 2)],
                  ['Messages recovered', pct(previous.recovered), pct(test.recovered)],
                ]} />
                <p className="text-xs text-tx-secondary leading-relaxed mt-4">
                  The previous model had memorised one fixed set of messages, so new ones came out at 50%, the same as guessing.
                  The new model sees new random messages at every training step. The previous model was measured on {previous.images} images.
                </p>
              </Card>
            )}
          </div>
        </>
      )}
    </Page>
  )
}
