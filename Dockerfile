FROM node:24-bookworm-slim
WORKDIR /game
COPY . .
RUN npm ci --no-audit --no-fund && npm run build && npm prune --omit=dev --no-audit --no-fund
ENV HOST=0.0.0.0 PORT=2567
USER node
EXPOSE 2567
CMD ["node","apps/server/dist/index.js"]
