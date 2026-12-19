# Etapa 1: compilar con Node. Etapa 2: servir los ficheros estáticos con nginx.
FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/15-supabase.envsh nginx/40-config.sh /docker-entrypoint.d/
RUN chmod +x /docker-entrypoint.d/15-supabase.envsh /docker-entrypoint.d/40-config.sh
COPY --from=build /src/dist /usr/share/nginx/html
COPY email /usr/share/nginx/html/email
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1/healthz >/dev/null || exit 1
