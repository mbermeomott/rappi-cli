FROM oven/bun:1

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production --omit=optional

COPY . .

ENV NODE_ENV=production
EXPOSE 3200

CMD ["bun", "run", "src/mcp/http.ts"]
