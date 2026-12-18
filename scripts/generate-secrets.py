#!/usr/bin/env python3
"""scripts/generate-secrets.py — crea el .env a partir de .env.example con secretos aleatorios.

  python3 scripts/generate-secrets.py [--out .env] [--force]

- Rellena las líneas con __GENERAR__ (contraseña de Postgres, JWT_SECRET, contraseña de Studio, claves de cifrado...).
- Calcula ANON_KEY y SERVICE_ROLE_KEY: dos JWT (HS256) firmados con JWT_SECRET, con los roles `anon` y `service_role`.
- El fichero resultante queda con permisos 600 y NO se imprime ningún valor.
- Después edita a mano lo que depende de tu instalación: dominios, SMTP_* y SUPA_DIR.
"""
import argparse, base64, hashlib, hmac, json, os, secrets, sys, time

def b64url(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()

def jwt(payload: dict, secret: str) -> str:
    head = b64url(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    body = b64url(json.dumps(payload, separators=(",", ":")).encode())
    firma = hmac.new(secret.encode(), f"{head}.{body}".encode(), hashlib.sha256).digest()
    return f"{head}.{body}.{b64url(firma)}"

ap = argparse.ArgumentParser()
ap.add_argument("--example", default=os.path.join(os.path.dirname(__file__), "..", ".env.example"))
ap.add_argument("--out", default=".env")
ap.add_argument("--force", action="store_true", help="sobrescribir el .env si ya existe (¡cambia TODAS las claves!)")
a = ap.parse_args()
if os.path.exists(a.out) and not a.force:
    sys.exit(f"{a.out} ya existe; no lo toco (usa --force solo si quieres claves nuevas: invalida las sesiones y las claves del front).")

jwt_secret = base64.b64encode(secrets.token_bytes(30)).decode()
ahora = int(time.time()); caduca = ahora + 5 * 365 * 24 * 3600   # 5 años, como el script oficial
valores = {
    "POSTGRES_PASSWORD": secrets.token_hex(24),
    "JWT_SECRET": jwt_secret,
    "ANON_KEY": jwt({"role": "anon", "iss": "supabase", "iat": ahora, "exp": caduca}, jwt_secret),
    "SERVICE_ROLE_KEY": jwt({"role": "service_role", "iss": "supabase", "iat": ahora, "exp": caduca}, jwt_secret),
    "DASHBOARD_PASSWORD": secrets.token_urlsafe(18),
    "SECRET_KEY_BASE": base64.b64encode(secrets.token_bytes(48)).decode(),
    "REALTIME_DB_ENC_KEY": secrets.token_hex(8),       # 16 caracteres
    "VAULT_ENC_KEY": secrets.token_hex(16),            # 32 caracteres
    "PG_META_CRYPTO_KEY": base64.b64encode(secrets.token_bytes(24)).decode(),
    "S3_PROTOCOL_ACCESS_KEY_ID": secrets.token_hex(16),
    "S3_PROTOCOL_ACCESS_KEY_SECRET": secrets.token_hex(32),
}
salida, hechos = [], []
for linea in open(a.example, encoding="utf-8"):
    nombre = linea.split("=", 1)[0].strip()
    if "=__GENERAR__" in linea and nombre in valores:
        comentario = ""
        if "#" in linea.split("=__GENERAR__", 1)[1]:
            comentario = "  #" + linea.split("=__GENERAR__", 1)[1].split("#", 1)[1].rstrip("\n")
        linea = f"{nombre}={valores[nombre]}{comentario}\n"; hechos.append(nombre)
    salida.append(linea)
pendientes = [l.split("=")[0] for l in salida if "__GENERAR__" in l]
fd = os.open(a.out, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.writelines(salida)
print(f"{a.out} creado (600) con {len(hechos)} secretos generados: {', '.join(hechos)}")
if pendientes: print("SIN GENERAR (revisa):", ", ".join(pendientes))
print("Ahora edita a mano: dominios, SUPA_DIR y SMTP_*.")
