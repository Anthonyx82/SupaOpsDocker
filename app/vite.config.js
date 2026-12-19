import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Desarrollo: copia .env.example a .env.local (VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY) y ejecuta `npm run dev`.
// Producción (Docker): la configuración se inyecta al arrancar el contenedor en /config.js, no al compilar.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
})
