FROM node:22 AS base
WORKDIR /app
COPY package*.json ./

FROM base AS test
RUN npm ci
COPY --chown=node:node . .
RUN chown node:node /app
USER node
CMD ["npm", "test", "--", "--runInBand"]

FROM base AS production-dependencies
RUN npm ci --omit=dev

FROM node:22-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=production-dependencies --chown=node:node /app/package*.json ./
COPY --from=production-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node app.js server.js db.js migrate.js seed.js ./
COPY --chown=node:node controllers ./controllers
COPY --chown=node:node middleware ./middleware
COPY --chown=node:node routes ./routes
COPY --chown=node:node migrations ./migrations
COPY --chown=node:node seed ./seed
RUN chown node:node /app
USER node
EXPOSE 3000
CMD ["npm", "start"]
