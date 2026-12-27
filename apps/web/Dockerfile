FROM docker.io/library/node:24-slim AS build
WORKDIR /app
RUN npm install --global pnpm@12.5.1

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY packages/contract/package.json packages/contract/
RUN pnpm install --frozen-lockfile --filter "@joinsignal/web..."

COPY tsconfig.base.json ./
COPY packages/contract packages/contract
COPY apps/web apps/web
# Next.js fixes the address that /api is forwarded to when it builds.
ARG API_URL
RUN API_URL=$API_URL pnpm --filter @joinsignal/web build

FROM docker.io/library/node:24-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static apps/web/.next/static
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
