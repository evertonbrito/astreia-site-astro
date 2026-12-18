// Refresh the self-contained client from the Parallax checkout with dependencies installed.
// node tools/parallax-demo/build.mjs ../Parallax
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'

const here = import.meta.dirname
const original = resolve(process.argv[2] || '../Parallax')
const output = resolve(here, '../../public/parallax-demo')
const dir = mkdtempSync(join(tmpdir(), 'parallax-client-'))
const src = join(dir, 'src')

// Only patch the disposable build copy. Fail loudly when the upstream integration changes.
function adapt(name, replacements) {
  const file = join(src, name)
  let text = readFileSync(file, 'utf8')
  for (const [from, to] of replacements) {
    if (!text.includes(from)) throw new Error('Check Parallax integration in ' + name + ' for ' + from)
    text = text.replaceAll(from, to)
  }
  writeFileSync(file, text)
}

try {
  cpSync(join(original, 'src'), src, { recursive: true })
  cpSync(join(original, 'tsconfig.json'), join(dir, 'tsconfig.json'))
  symlinkSync(join(original, 'node_modules'), join(dir, 'node_modules'), 'dir')
  for (const asset of ['fonts', 'mark.svg', 'evilcharts-license.txt', 'shadcn-license.txt']) {
    cpSync(join(original, 'public', asset), join(dir, 'public', asset), { recursive: true })
  }
  cpSync(join(here, 'index.html'), join(dir, 'index.html'))
  for (const file of ['entry.tsx', 'workspace.ts', 'aiClient.ts', 'chatHistory.ts']) {
    cpSync(join(here, file), join(src, file))
  }
  writeFileSync(join(src, 'migrateChats.ts'), 'export async function migrateChats(_id: string) { return true }')
  writeFileSync(join(src, 'docsRoute.ts'), 'export const isDocsPath = () => false; export const preloadDocs = () => {}')

  // React handles page changes inside the preview. Do not add iframe routes to site history.
  adapt('App.tsx', [
    ['const [chat, setChat] = useState(false)', 'const [chat, setChat] = useState(!overlayChat.matches)'],
    ['const resize = () => setOverlay(overlayChat.matches)', 'const resize = () => { setOverlay(overlayChat.matches); if (overlayChat.matches) setChat(false) }'],
    ["const overlayChat =", "let currentPath = '/overview'\nconst overlayChat ="],
    ['location.pathname', 'currentPath'],
    ["history.pushState(null, '', path)", 'currentPath = path'],
    ["history.replaceState(null, '', path + location.search + location.hash)", 'currentPath = path'],
    ['href="/docs"', 'href="https://parallax.astreia.space/docs/"'],
    ['Sign out', 'Reset demo'],
    ['Submitted ·', 'Demo ·'],
  ])
  adapt('AIChat.tsx', [
    ['import { saveChat,', 'import { demoChat, saveChat,'],
    ["const [chatId, setChatId] = useState('')", 'const [chatId, setChatId] = useState(demoChat.id)'],
    ['useState<Turn[]>([])', 'useState<Turn[]>(demoChat.turns)'],
    ['const follow = useRef(true)', 'const follow = useRef(false)'],
    ['if (open) input.current?.focus', 'if (open && chatId !== demoChat.id) input.current?.focus'],
    ['className="aiTurn"', 'className="aiTurn" data-sample={turn === demoChat.turns[0] || undefined}'],
    ['Amazon Bedrock', 'Simulated replies'],
    ['Kimi K3', 'Demo'],
  ])
  for (const name of ['App.tsx', 'AIChat.tsx']) {
    adapt(name, [['src="/mark.svg"', "src={import.meta.env.BASE_URL + 'mark.svg'}"]])
  }
  adapt('WorkspaceSettings.tsx', [
    ['localStorage', 'demoPrefs'],
    ['export const defaults', 'const prefs = new Map<string,string>()\nconst demoPrefs = { getItem: (k: string) => prefs.get(k), setItem: (k: string, v: string) => prefs.set(k,v), removeItem: (k: string) => prefs.delete(k) }\nexport const defaults'],
    ['Sign out', 'Reset demo'],
    ['Saved in this browser.', 'Saved for this demo.'],
    ['Preferences apply to this account in this browser.', 'Preferences last until you reload this demo.'],
  ])
  adapt('Services.tsx', [
    ['Your request will be submitted to Astreia. Pricing and delivery depend on scientific\n                review and sample eligibility.', 'This example stays in your browser. Reloading the demo clears it.'],
    ['Request feasibility review', 'Save in demo'],
  ])
  adapt('Desk.tsx', [['Study submitted','Demo study saved']])
  writeFileSync(join(src, 'ai-chat.css'), '\n.aiTurn[data-sample] :is(.aiQuestion, .aiActivity) { display: none }\n', {flag:'a'})

  writeFileSync(join(dir, 'tsconfig.demo.json'), JSON.stringify({ extends: './tsconfig.json', include: ['src/entry.tsx', 'src/vendor.d.ts'] }))
  const run = (tool, args) => execFileSync(join(dir, 'node_modules/.bin', tool), args, { cwd: dir, stdio: 'inherit' })
  run('tsc', ['-p', 'tsconfig.demo.json'])
  run('vite', ['build', '--base', './'])
  // The generated bundle lives with the site so ordinary Astro builds need no second checkout.
  rmSync(output, { force: true, recursive: true })
  mkdirSync(output, {recursive:true})
  cpSync(join(dir, 'dist'), output, { recursive: true })
} finally {
  rmSync(dir, { recursive: true, force: true })
}
