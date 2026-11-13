import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const allowedHosts = (process.env.VITE_ALLOWED_HOSTS || '')
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean)

const server = {
  host: '0.0.0.0',
  port: 3000,
  strictPort: true,
}
if (allowedHosts.length) server.allowedHosts = allowedHosts

export default defineConfig({
  plugins: [react()],
  server,
})
