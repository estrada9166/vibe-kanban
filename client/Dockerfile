FROM node:22-alpine
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

# Copy workspace root files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY server/package.json server/
COPY client/package.json client/

RUN pnpm install --frozen-lockfile

COPY client/ client/

EXPOSE 4001

CMD ["pnpm", "--filter", "client", "dev", "--", "--port", "4001"]
