FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY src ./src
COPY public ./public
COPY index.html vite.render.mjs ./
RUN npm run build -- --config vite.render.mjs

FROM python:3.12-slim-bookworm
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=build /usr/local/bin/node /usr/local/bin/node
COPY requirements.txt ./
COPY ocr/requirements-api.txt ./ocr/
RUN pip install --no-cache-dir -r requirements.txt && node --version
COPY ocr/gemini_only.py ./ocr/
COPY server/*.mjs server/ddgs_search.py ./server/
COPY --from=build /app/dist ./dist
ENV NODE_ENV=production PYTHONUNBUFFERED=1 DDGS_PYTHON=python HOME=/tmp
USER 10001
EXPOSE 10000
CMD ["node","server/render.mjs"]
