import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          minSize: 20000,
          groups: [
            {
              name: 'vendor-react',
              test: /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
            },
            {
              name: 'vendor-motion',
              test: /[\\/]node_modules[\\/]framer-motion[\\/]/,
            },
            {
              name: 'vendor-jspdf',
              test: /[\\/]node_modules[\\/]jspdf[\\/]/,
            },
            {
              name: 'vendor-pdf-extras',
              test: /[\\/]node_modules[\\/](html2canvas|fflate|canvg|dompurify|qrcode)[\\/]/,
            },
            {
              name: 'vendor-supabase',
              test: /[\\/]node_modules[\\/]@supabase[\\/]/,
            },
            {
              name: 'vendor-ui',
              test: /[\\/]node_modules[\\/](lucide-react|react-hook-form|@hookform|zod|idb)[\\/]/,
            },
          ],
        },
      },
    },
  },
})
