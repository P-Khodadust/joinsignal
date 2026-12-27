FROM docker.io/library/node:24-slim
WORKDIR /app
# Prisma's migration engine needs OpenSSL, which the slim image leaves out.
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
RUN npm install --global pnpm@12.5.1

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY packages/contract/package.json packages/contract/
RUN pnpm install --frozen-lockfile --prod --filter "@joinsignal/api..."

COPY packages/contract packages/contract
COPY apps/api apps/api
WORKDIR /app/apps/api
RUN pnpm db:generate

ENV NODE_ENV=production
USER node
EXPOSE 4000
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node src/server.ts"]
