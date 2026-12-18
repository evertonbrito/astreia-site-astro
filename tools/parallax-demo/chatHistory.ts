import { dashboard } from './aiClient'
import type { ContextOption } from './chatContext'

export type Turn = {
  question: string
  answer: string
  error?: string
  firstText?: number
  start: number
  elapsed: number
  sources: ContextOption[]
}

export type Conversation = { id: string; updated: number; turns: Turn[]; revision?: string }
export type ChatSummary = { id: string; updated: number; title: string }

export const demoChat: Conversation = {
  id: 'sample-dashboard',
  updated: Date.now(),
  turns: [{
    question: 'Show a sample dashboard.',
    answer: dashboard,
    start: 0,
    elapsed: 0,
    sources: [],
  }],
}

// Each preview has its own in-memory history. Reloading the preview clears it.
const chats = new Map([[demoChat.id, demoChat]])

export const chatTitle = (question: string) => question.trim().replace(/\s+/g, ' ').slice(0, 160)

export async function listChats(_accountId: string): Promise<ChatSummary[]> {
  return Array.from(chats.values(), ({ id, updated, turns }) => ({
    id,
    updated,
    title: chatTitle(turns[0].question),
  })).sort((a, b) => b.updated - a.updated)
}

export async function getChat(_accountId: string, id: string) {
  return chats.get(id) ?? null
}

export async function deleteChat(_accountId: string, id: string) {
  chats.delete(id)
  return null
}

export async function saveChat(_accountId: string, chat: Conversation) {
  const { id, updated } = chat
  const revision = String(updated)
  chats.set(id, { ...chat, revision })
  return { id, updated, revision }
}
