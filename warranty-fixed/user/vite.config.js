/**
 * VITE CONFIGURATION - vite.config.js
 * ====================================
 * 
 * No bugs found in this file. Kept as-is.
 * This is the standard Vite + React configuration.
 */

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
})
