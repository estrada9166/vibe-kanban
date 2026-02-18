FROM node:22-alpine
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

# Copy workspace root files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY server/package.json server/
COPY client/package.json client/

RUN pnpm install --frozen-lockfile

COPY server/ server/

EXPOSE 1234

CMD ["sh", "-c", "pnpm --filter @agentic-manager/server migrate up && pnpm --filter @agentic-manager/server seed && pnpm --filter @agentic-manager/server dev"]
