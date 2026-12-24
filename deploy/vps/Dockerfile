# Holdtil API image (server/ only). Build context = repo root. See docs/vps.md.
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
# npm needs every workspace's package.json to match the lockfile; only the server's packages are installed.
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
COPY scout/package.json scout/
COPY bankr/package.json bankr/
RUN npm ci -w server --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY server/src server/src
COPY server/scripts server/scripts
USER node
WORKDIR /app/server
CMD ["node", "src/index.js"]
