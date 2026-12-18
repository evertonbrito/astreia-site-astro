import type { ChatSource } from './chatContext'

// The demo uses Parallax's normal chart renderer, with a fixed set of sample replies.
const signal = `**Signal volume with anomaly** — Cluster B peaks at 14:00 and returns to its usual range by 16:00.

\`\`\`chart
{"type":"line","title":"Signal Volume (Simulated Demo)","unit":"events/min","labels":["00:00","02:00","04:00","06:00","08:00","10:00","12:00","14:00","16:00","18:00","20:00","22:00"],"series":[{"name":"Cluster A","values":[42,38,35,40,58,74,81,78,70,64,55,48]},{"name":"Cluster B","values":[30,28,27,29,35,44,48,96,46,40,34,31]}]}
\`\`\``

const latency = `**Correlation pattern** — Above 60% load, the slowest requests take much longer while the median stays low.

\`\`\`chart
{"type":"area","title":"Latency Under Load (Simulated Demo)","unit":"ms","labels":["10%","20%","30%","40%","50%","60%","70%","80%","90%"],"series":[{"name":"p50","values":[12,13,14,15,18,20,24,30,38]},{"name":"p99","values":[45,51,59,70,87,110,145,190,260]}]}
\`\`\``

const anomalies = `**Anomaly concentration** — The ingestion service shows the largest change from its baseline.

\`\`\`chart
{"type":"bar","title":"Anomalies by Service (Simulated Demo)","unit":"count","labels":["Ingest","Queue","Storage","API"],"series":[{"name":"This week","values":[12,6,3,4]},{"name":"Baseline","values":[4,4,2,3]}]}
\`\`\``

export const dashboard = ['### Concept Dashboard (simulated data)', signal, latency, anomalies].join('\n\n')

function reply(question: string, context: ChatSource[]) {
  const dataset = context.find((source) => source.kind === 'Datasets')?.data
  if (dataset && 'values' in dataset && Array.isArray(dataset.values)) {
    const pairs = dataset.values.filter(([, a, b]) => Number.isFinite(a) && Number.isFinite(b))
    const last = pairs.at(-1)
    if (last)
      return `At the last shared time point (**${last[0]}**), the reference mean is **${last[1]}** and the test mean is **${last[2]}**. Open **Compare** to inspect all ${pairs.length} shared time points.`
  }
  if (/latency|load|p99/i.test(question)) return latency
  if (/anomal|service/i.test(question)) return anomalies
  if (/signal|cluster|plot|chart|graph/i.test(question)) return signal
  if (/dashboard/i.test(question)) return dashboard
  return 'Try asking for a **signal chart**, **latency** or **anomalies**. To explore your own example, use **+** to attach a dataset and compare its final readings.'
}

export async function streamChat(
  _accountId: string,
  messages: { role: 'user' | 'assistant'; content: string }[],
  context: ChatSource[],
  signal: AbortSignal,
  onText: (delta: string) => void,
) {
  const text = '**Demo reply**\n\n' + reply(messages.at(-1)?.content ?? '', context)
  for (let i = 0; i < text.length; i += 32) {
    await new Promise((resolve) => setTimeout(resolve, 30))
    signal.throwIfAborted()
    onText(text.slice(i, i + 32))
  }
}
