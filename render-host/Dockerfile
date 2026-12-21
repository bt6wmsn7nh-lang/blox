# Optional — Render can deploy this as a Docker web service instead of Node.
FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
COPY public ./public
USER node
ENV NODE_ENV=production
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:${PORT:-3000}/health || exit 1
CMD ["node", "server.js"]
