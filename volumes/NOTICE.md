# Procedencia de estos ficheros

Los ficheros de `volumes/` (scripts SQL de la base de datos, configuración del gateway Envoy, entrypoint de Realtime y
Edge Functions de ejemplo `main/` y `hello/`) vienen del proyecto oficial **[Supabase](https://github.com/supabase/supabase)**
(`docker/`, etiqueta `self-hosted/v0.8.6`), con licencia **Apache-2.0**, y se han dejado como están salvo:

- `api/envoy/docker-entrypoint.sh` y `api/envoy/lds.template.yaml`: el CORS ya no es `*`, se limita con la variable `CORS_ORIGIN_REGEX`.
- `functions/resumen/`: Edge Function propia (MIT, como el resto del repositorio).

Se ha quitado el pooler (Supavisor), que publicaba Postgres en el host, y los proxies alternativos (Kong, Caddy, nginx).
