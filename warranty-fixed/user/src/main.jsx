/**
 * MAIN ENTRY POINT - main.jsx
 * ============================
 * 
 * No bugs found in this file. Kept as-is with added documentation.
 * This is the standard React 18 root creation pattern.
 */

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
      <App />
  </StrictMode>,
)
