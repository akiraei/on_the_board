# Frontend Dockerfile for building static files
FROM node:20-alpine AS builder

WORKDIR /app

# Copy workspace root package files
COPY package*.json ./
COPY types ./types
COPY frontend ./frontend

# Install dependencies
RUN npm ci

# Build frontend (static export)
WORKDIR /app/frontend
RUN npm run build

# The output will be in /app/frontend/out
# This gets copied to nginx in docker-compose
