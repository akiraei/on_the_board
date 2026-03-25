#!/bin/bash

# Deployment script for OnTheBoard
# Usage: ./deploy.sh [dev|prod]

set -e

ENV=${1:-prod}

if [ "$ENV" != "dev" ] && [ "$ENV" != "prod" ]; then
    echo "❌ Error: Invalid environment. Use 'dev' or 'prod'"
    echo "Usage: ./deploy.sh [dev|prod]"
    exit 1
fi

echo "🚀 OnTheBoard ${ENV^^} Deployment"
echo "===================================="

# Check if .env file exists
if [ ! -f .env.$ENV ]; then
    echo "❌ Error: .env.$ENV file not found"
    echo "Please create .env.$ENV from .env.$ENV.example"
    exit 1
fi

# Load environment variables
export $(grep -v '^#' .env.$ENV | xargs)

echo "1️⃣  Building frontend static files..."
docker build -t ontheboard-frontend-builder -f frontend/Dockerfile .
docker create --name temp-frontend ontheboard-frontend-builder
docker cp temp-frontend:/app/frontend/out ./frontend-build
docker rm temp-frontend

echo "2️⃣  Copying frontend static files to nginx volume..."
docker volume create frontend-static
docker run --rm -v frontend-static:/target -v $(pwd)/frontend-build:/source alpine sh -c "cp -r /source/* /target/"
rm -rf ./frontend-build

echo "3️⃣  Building backend image..."
docker-compose -f docker-compose.$ENV.yml build backend

echo "4️⃣  Starting services..."
docker-compose -f docker-compose.$ENV.yml up -d

echo "5️⃣  Waiting for services to be healthy..."
sleep 10
docker-compose -f docker-compose.$ENV.yml ps

echo ""
echo "✅ Deployment complete!"
echo ""
echo "Environment: $ENV"
echo "Services:"
echo "  - Frontend: https://localhost"
echo "  - Backend API: https://localhost/api"
echo "  - Health check: https://localhost/health"
echo ""
echo "Logs:"
echo "  docker-compose -f docker-compose.$ENV.yml logs -f"
echo ""
echo "Stop:"
echo "  docker-compose -f docker-compose.$ENV.yml down"
