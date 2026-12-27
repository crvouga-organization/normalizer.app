FROM oven/bun:1.3.14-alpine

RUN apk add --no-cache curl

WORKDIR /app

COPY package.json bun.lock bunfig.toml ./

RUN bun install --frozen-lockfile --production

COPY . .

ENV NODE_ENV=production

CMD ["bun", "run", "src/worker.tsx"]
