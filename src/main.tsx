import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { CustomOverlayProvider } from './CustomOverlay.tsx'
import { EditorProvider } from './EditorProvider'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CustomOverlayProvider>
      <EditorProvider>
        <App />
      </EditorProvider>
    </CustomOverlayProvider>
  </StrictMode>,
)
