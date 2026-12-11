# ── CloudStorage WebBackend Dockerfile ──────────────────────────────────────────
FROM node:20-alpine

WORKDIR /usr/src/app

# Install dependencies first for better layer caching
COPY package*.json ./
RUN npm ci --omit=dev

# Copy application source
COPY . .

# Ensure uploads directory exists
RUN mkdir -p uploads/cloudstorage uploads/releases uploads/support_attachments

EXPOSE 3001

CMD ["node", "server.js"]

