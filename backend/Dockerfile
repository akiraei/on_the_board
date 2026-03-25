# Backend Dockerfile for production
FROM node:20-alpine AS builder

WORKDIR /app

# Copy workspace root package files
COPY package*.json ./
COPY types ./types
COPY backend ./backend

# Install dependencies
RUN npm ci

# Build backend
WORKDIR /app/backend
RUN npm run build

# Production image
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/types ./types
COPY --from=builder /app/backend/package.json ./backend/

# Install production dependencies only
RUN npm ci --workspace=backend --omit=dev

# Copy built files
COPY --from=builder /app/backend/dist ./backend/dist

WORKDIR /app/backend

# Run as non-root user
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001
USER nodejs

EXPOSE 3001

CMD ["node", "dist/index.js"]
