# Debian 13 has glibc 2.41. The native engine needs glibc 2.39 or later, otherwise @cesdk/node starts the WASM engine.
FROM node:24-trixie-slim
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates libcurl4t64 libegl1 libgl1 libx11-6 \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.ts ./
ENV PORT=8080
EXPOSE 8080
USER node
CMD ["node", "server.ts"]
