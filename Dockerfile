# Tout s'exécute sur la machine qui construit, même pour une autre architecture
# (BUILDPLATFORM) : émulée, la construction arm64 est lente et peut se bloquer.

# ---- pnpm (Node 25+ ne fournit plus corepack) ----
FROM --platform=$BUILDPLATFORM node:26-alpine AS pnpm
WORKDIR /app
COPY package.json ./
RUN npm install -g "$(node -p "require('./package.json').packageManager")"

# ---- Build ----
FROM pnpm AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

# ---- Dépendances de prod uniquement ----
# Modules natifs de l'architecture de l'image (Docker dit amd64, Node.js x64)
FROM pnpm AS prod-deps
ARG TARGETARCH
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod --os=linux --libc=musl --cpu="${TARGETARCH/amd64/x64}"

# ---- Image finale ----
# Aucun RUN ici : il s'exécuterait dans l'architecture de l'image
FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY drizzle ./drizzle
COPY migrate.mjs package.json ./

# Non-root (numérique pour que Kubernetes vérifie runAsNonRoot) = user `node`
USER 1000:1000

EXPOSE 3000
# ENTRYPOINT node : l'init container peut passer ["migrate.mjs"] en args
ENTRYPOINT ["node"]
# srvx sert dist/client en statique et route le reste vers le handler SSR
CMD ["node_modules/srvx/bin/srvx.mjs", "--prod", "-s", "../client", "dist/server/server.js"]
