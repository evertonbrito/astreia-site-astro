import type { Draft, Dataset, Summary } from './analysis'

export type Brief = {
  id: string
  name: string
  created: string
  status: 'Submitted'
  service: string
  plan: string
  fields: Record<string, string>
  rights: string[]
  scope: Record<string, string>
}
export type RequestDraft = Omit<Brief, 'created' | 'status'>
export type Workspace = {
  account: { id: string; name: string; company: string; email: string }
  briefs: Brief[]
  datasets: Summary[]
  synced: string
}

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

// App keeps the briefs and dataset summaries in React state. Only the underlying
// readings need a separate store for Compare, Data releases and the export tools.
const datasets = new Map<string, Dataset>()
const account = { id: 'demo', name: 'Guest', company: 'Astreia Demo', email: 'guest@example.com' }

export function emptyWorkspace(): Workspace {
  datasets.clear()
  return { account, briefs: [], datasets: [], synced: new Date().toISOString() }
}

export const session = async () => ({ account })
export const submitStudy = async (_id: string, draft: RequestDraft): Promise<Brief> => ({
  ...draft,
  status: 'Submitted',
  created: new Date().toISOString(),
})
export const removeStudy = async (_id: string, _briefId: string) => null

export async function saveDataset(_id: string, draft: Draft): Promise<Dataset> {
  const { rows } = draft
  const observations = rows.reduce((n, r) => n + Number(r.qa === 'ok') + Number(r.qb === 'ok'), 0)
  const bytes = new TextEncoder().encode(JSON.stringify(rows))
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  const dataset = {
    ...draft,
    count: rows.length,
    points: new Set(rows.map(row => row.t)).size,
    observations,
    flagged: 2 * rows.length - observations,
    created: new Date().toISOString(),
    checksum: Array.from(hash, b => b.toString(16).padStart(2, '0')).join(''),
  }
  datasets.set(dataset.id, dataset)
  return dataset
}

export async function loadDataset(_id: string, key: string, signal?: AbortSignal) {
  signal?.throwIfAborted()
  const dataset = datasets.get(key)
  if (!dataset) throw new ApiError(404, 'This dataset is no longer in the demo.')
  return dataset
}

export async function removeDataset(_id: string, key: string) {
  datasets.delete(key)
  return null
}
