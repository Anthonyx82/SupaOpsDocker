# Tareas 82 · Supabase autoalojado

Proyecto final de DAM de Antonio Martin Sosa. La aplicación es un gestor de tareas;
el objetivo es poder operar el backend de Supabase en un servidor propio, desde
el primer correo de confirmación hasta la sincronización de dos pestañas.

[Abrir la demo](https://tareas.web82.es) · [Guía del proyecto](https://www.web82.es/html/programacion/supabaseReact/supabaseReact.html)

Es una demo, no un servicio de custodia de datos. Usa datos de prueba.

## Qué hay detrás

```text
Navegador ──HTTPS── Traefik ─┬─ tareas.dominio   → nginx: React + /config.js
                            └─ supabase.dominio → Envoy
                                                  ├─ Auth → SMTP
                                                  ├─ PostgREST → PostgreSQL
                                                  ├─ Realtime → WebSocket
                                                  ├─ Storage → ficheros + imgproxy
                                                  ├─ Edge Runtime → resumen
                                                  └─ Studio → postgres-meta
```

El [Compose del backend](docker-compose.yml) parte de `self-hosted/v0.8.6`.
No expone PostgreSQL al host. El [frontend](app/docker-compose.yml) se compila
con Node 22 y Vite; nginx genera la configuración pública al arrancar y sirve
las [plantillas de correo](app/email). No hace falta recompilar para cambiar la URL.

- **Auth:** registro confirmado, contraseña, enlace mágico y recuperación en `/reset`.
- **Postgres:** perfiles, grupos y tareas con seguridad por filas (RLS). Al borrar
  un grupo se conservan las tareas. La RPC `task_stats` calcula el progreso.
- **Storage:** `avatars` es público (2 MiB); `task-images` es privado (5 MiB)
  y se visualiza mediante enlaces firmados temporales.
- **Realtime:** los cambios de tareas y grupos se reflejan en otras pestañas.
- **Edge Functions:** [`resumen`](volumes/functions/resumen/index.ts) consulta
  hasta 200 pendientes con la sesión del usuario. El PDF de la lista filtrada se genera en el navegador.

## Primera instalación con Portainer

Necesitas Docker con Compose v2, Portainer con soporte de compilación, una red
externa `web`, Traefik conectado a ella, dos nombres DNS y un servidor SMTP
con credenciales y permiso de envío. Ajusta `websecure` y `myresolver` en ambos
Compose si tu proxy utiliza otros nombres. El DNS de las webs apunta a Traefik;
los MX del correo apuntan al servidor de **recepción**, no a la aplicación.

1. Clona el proyecto **en el host Docker**. Portainer clona otra copia para leer
   el Compose, pero los montajes del backend parten de `SUPA_DIR` en el host.

   ```sh
   git clone https://github.com/Anthonyx82/SupaOpsDocker.git /mnt/raid0/supabase
   cd /mnt/raid0/supabase
   python3 scripts/generate-secrets.py
   ```

2. Edita `.env` localmente. Revisa [todas las variables](.env.example), en
   particular `SUPA_DIR`, `SUPABASE_DOMAIN`, `APP_DOMAIN`, `SUPABASE_PUBLIC_URL`,
   `API_EXTERNAL_URL` (termina en `/auth/v1`), `SITE_URL`, `ADDITIONAL_REDIRECT_URLS`,
   `CORS_ORIGIN_REGEX` y `SMTP_*`. El remitente debe estar autorizado en tu SMTP.
   No vuelvas a generar las claves al actualizar. No subas `.env` a Git.
3. En **Stacks → Add stack → Repository**, usa este repositorio y `refs/heads/main`.
   Crea `supabase` con `docker-compose.yml` e importa las variables del `.env`
   en el stack. Espera a que los diez servicios estén sanos.
4. Ejecuta el [esquema](sql/schema.sql) en el host, una vez inicializados Auth y Storage:

   ```sh
   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -1 < sql/schema.sql
   ```

5. Crea `tareas` desde el mismo repositorio con `app/docker-compose.yml`.
   Pasa **solo** `APP_DOMAIN`, `SUPABASE_PUBLIC_URL` y `ANON_KEY`. Nunca
   `SERVICE_ROLE_KEY`, la contraseña SMTP ni el secreto JWT. Auth carga las
   plantillas por `http://tareas-app/email/` en la red compartida.
6. Restringe el acceso administrativo a Studio, usa contraseñas únicas y
   configura los límites de registro y correo de acuerdo con tu proveedor.
   Antes de actualizar, guarda una copia consistente de Postgres, los objetos
   de Storage y la configuración privada. Sincroniza la copia del host con el
   mismo commit que Portainer y redespliega solo el stack afectado.

## Comprobación

Abre la demo por HTTPS. Crea una cuenta y confirma el enlace del correo.
Comprueba el acceso por contraseña, el enlace mágico y la recuperación. Abre
dos pestañas: crea un grupo, añade una tarea con imagen y fecha y márcala como
hecha. Deben cambiar ambas listas y el progreso. Prueba el resumen y descarga
un PDF. Una segunda cuenta no debe ver los grupos ni las tareas de la primera.

Si no llega el correo, comprueba primero `supabase-auth`, la disponibilidad de
las plantillas y el registro de entrega SMTP. Una respuesta HTTP satisfactoria
al registrarse no confirma que el mensaje llegara a la bandeja de entrada.

En la demo, Auth envía por `in-v3.mailjet.com:587` con STARTTLS y un remitente
de dominio verificado (SPF y DKIM). Las credenciales SMTP se configuran solo
en el stack `supabase`. El MX de recepción sigue siendo independiente.
Los enlaces de un solo uso llevan [`rel="notrack"`](https://documentation.mailjet.com/hc/en-us/articles/360042751854-How-to-exclude-a-link-from-being-tracked-when-click-tracking-is-enabled)
para evitar que Mailjet los reescriba. Ante un rebote permanente, corrige el
envío y pulsa **Reenviar confirmación** sin crear una segunda cuenta.

## Studio y bloqueos 429

Studio está en `https://supabase.dominio/project/default`, protegido por el HTTP
Basic de Envoy (`DASHBOARD_USERNAME` y `DASHBOARD_PASSWORD`). Si el desafío
llega en una ruta profunda, como `/project/default/editor`, el navegador vuelve
a pedir sin credenciales cada recurso hermano y cada uno recibe un 401 legítimo.
Un Fail2ban delante del proxy que cuente los 401 acaba bloqueando la IP del
administrador y todas sus webs responden 429.

Por eso Envoy redirige las navegaciones sin credenciales bajo `/project/` a
`/studio-login?next=…`: el desafío se resuelve una vez en la raíz y, tras
autenticarse, solo vuelve a rutas locales `/project/…`. En el editor se pasa de
24 desafíos a uno. Si aparecen 429 tras abrir Studio, revisa el registro del
proxy antes de subir límites globales.

## Desarrollo del frontend

En `app/`, copia `.env.example` a `.env.local`, configura una instancia de
desarrollo y ejecuta `npm ci`, `npm run dev` o `npm run build`. Autoriza el origen
local de Vite y sus redirecciones **solo** en esa instancia.

Código propio bajo [MIT](LICENSE). Consulta la [procedencia de los componentes
de Supabase](volumes/NOTICE.md) y su [licencia Apache 2.0](volumes/LICENSE-APACHE-2.0).
