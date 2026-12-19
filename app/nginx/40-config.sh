#!/bin/sh
# Escribe /config.js con la URL y la clave anon: así la MISMA imagen sirve en cualquier servidor sin recompilar.
set -eu
esc() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'; }
cat > /usr/share/nginx/html/config.js <<CFG
window.__CONFIG__ = { SUPABASE_URL: "$(esc "$SUPABASE_URL")", SUPABASE_ANON_KEY: "$(esc "$SUPABASE_ANON_KEY")" }
CFG
echo "config.js generado para $SUPABASE_HOST"
