import { createClient } from '@supabase/supabase-js'

// En el contenedor la configuración llega por /config.js (window.__CONFIG__); en desarrollo, por variables VITE_*.
const cfg = window.__CONFIG__ || {}
const url = cfg.SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL
const key = cfg.SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY

export const configurado = Boolean(url && key)

export const supabase = createClient(url || 'http://localhost:54321', key || 'sin-configurar', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  realtime: { params: { eventsPerSecond: 10 } },
})

export const BUCKET_TAREAS = 'task-images'
export const BUCKET_AVATARES = 'avatars'
