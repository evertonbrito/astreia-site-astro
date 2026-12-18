import 'lenis/dist/lenis.css'
import './index.css'
import './ui/motion.css'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { emptyWorkspace } from './workspace'

function Demo() {
  const [workspace, setWorkspace] = useState(emptyWorkspace)
  return (
    <div className="workspaceBody">
      <App
        workspace={workspace}
        revealed
        revise={(patch) => setWorkspace((prev) => ({ ...prev, ...patch }))}
        logout={() => location.reload()}
        openDocs={() => window.open('https://parallax.astreia.space/docs/', '_blank', 'noopener,noreferrer')}
      />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Demo />)
