FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY . .

EXPOSE 4001

CMD ["npx", "next", "dev", "--port", "4001"]
