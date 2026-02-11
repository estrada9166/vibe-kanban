FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY . .

EXPOSE 3000

CMD ["sh", "-c", "npx tsx src/db/migrate.ts && npx tsx src/db/seed-runner.ts && npx tsx src/server.ts"]
