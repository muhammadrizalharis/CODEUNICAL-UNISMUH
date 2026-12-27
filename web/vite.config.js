import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const server = `http://127.0.0.1:${process.env.PORT ?? 8000}`

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // CSP melarang alamat data: untuk skrip dan gaya, jadi berkas kecil tidak disisipkan.
  build: { assetsInlineLimit: 0 },
  server: {
    // Ditulis sebagai alamat, karena "localhost" bisa berarti IPv6 yang tidak dibuka oleh sebagian peramban.
    host: '127.0.0.1',
    port: Number(process.env.PORT_TAMPILAN ?? 5173),
    strictPort: true,
    // Halaman sandbox selalu datang dari server, karena CSP-nya disusun di sana.
    proxy: { '/api': server, '/sandbox': server },
  },
})
