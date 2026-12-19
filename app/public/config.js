// Configuración en tiempo de ejecución. En el contenedor, docker-entrypoint.d/40-config.sh sobrescribe este fichero
// con SUPABASE_URL y SUPABASE_ANON_KEY (la clave anon es pública: la seguridad la da la RLS, no esconderla).
window.__CONFIG__ = window.__CONFIG__ || { SUPABASE_URL: '', SUPABASE_ANON_KEY: '' }
