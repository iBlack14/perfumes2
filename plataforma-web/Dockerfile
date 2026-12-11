FROM node:20.19.5-bookworm-slim

WORKDIR /app
RUN npm install -g pnpm@10.34.9
COPY . .
RUN pnpm install --frozen-lockfile

# La API se migra al iniciar; Next compila sin depender de datos de la API.
ARG NEXT_PUBLIC_SITE_URL=https://tienda.example.com
ARG NEXT_PUBLIC_ADMIN_URL=https://admin.example.com
ARG API_INTERNAL_URL=http://api:4000
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
ENV NEXT_PUBLIC_ADMIN_URL=${NEXT_PUBLIC_ADMIN_URL}
ENV API_INTERNAL_URL=${API_INTERNAL_URL}
RUN pnpm --filter @atelier/api build \
 && pnpm --filter @atelier/site build \
 && pnpm --filter @atelier/admin build

ENV NODE_ENV=production
EXPOSE 3000 3001 4000
