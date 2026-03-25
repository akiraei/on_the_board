# Production Deployment Guide

## Prerequisites

1. Docker and Docker Compose installed
2. SSL certificates ready (Let's Encrypt recommended)
3. Environment variables configured

## Setup

### 1. Configure Environment

```bash
cp .env.production.example .env.production
nano .env.production  # Fill in all production values
```

**Important**: Set strong passwords and secrets!

### 2. Prepare SSL Certificates

For production, use Let's Encrypt:

```bash
# Install certbot
sudo apt-get install certbot

# Generate certificate
sudo certbot certonly --standalone -d yourdomain.com

# Certificates will be in /etc/letsencrypt/live/yourdomain.com/
```

Copy certificates to `nginx/ssl/`:

```bash
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem nginx/ssl/cert.pem
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem nginx/ssl/key.pem
sudo chmod 644 nginx/ssl/*.pem
```

### 3. Deploy

```bash
chmod +x deploy.sh
./deploy.sh
```

This will:

1. Build frontend static files
2. Build backend Docker image
3. Start all services
4. Run health checks

## Manual Deployment

If you prefer manual control:

### Build Frontend

```bash
docker build -t ontheboard-frontend-builder -f frontend/Dockerfile .
docker create --name temp-frontend ontheboard-frontend-builder
docker cp temp-frontend:/app/frontend/out ./frontend-build
docker rm temp-frontend

# Copy to nginx volume
docker volume create frontend-static
docker run --rm -v frontend-static:/target -v $(pwd)/frontend-build:/source alpine sh -c "cp -r /source/* /target/"
```

### Start Services

```bash
docker-compose -f docker-compose.prod.yml up -d
```

## Management

### View Logs

```bash
# All services
docker-compose -f docker-compose.prod.yml logs -f

# Specific service
docker-compose -f docker-compose.prod.yml logs -f backend
docker-compose -f docker-compose.prod.yml logs -f nginx
```

### Check Status

```bash
docker-compose -f docker-compose.prod.yml ps
```

### Restart Services

```bash
# All services
docker-compose -f docker-compose.prod.yml restart

# Specific service
docker-compose -f docker-compose.prod.yml restart backend
```

### Stop Services

```bash
docker-compose -f docker-compose.prod.yml down
```

### Update Application

```bash
# Pull latest code
git pull

# Rebuild and restart
./deploy.sh
```

## Database Backup

### Manual Backup

```bash
docker exec ontheboard-postgres-prod pg_dump -U postgres ontheboard > backup-$(date +%Y%m%d).sql
```

### Automated Backup (Cron)

```bash
# Add to crontab
0 2 * * * /path/to/backup-script.sh
```

Create `backup-script.sh`:

```bash
#!/bin/bash
BACKUP_DIR="/path/to/backups"
DATE=$(date +%Y%m%d_%H%M%S)
docker exec ontheboard-postgres-prod pg_dump -U postgres ontheboard | gzip > $BACKUP_DIR/backup-$DATE.sql.gz
# Keep only last 30 days
find $BACKUP_DIR -name "backup-*.sql.gz" -mtime +30 -delete
```

## Monitoring

### Health Checks

```bash
# Backend
curl https://yourdomain.com/health

# nginx
docker exec ontheboard-nginx-prod nginx -t
```

### Resource Usage

```bash
docker stats
```

## Troubleshooting

### Check Logs

```bash
docker-compose -f docker-compose.prod.yml logs --tail=100 backend
```

### Database Connection Issues

```bash
docker exec -it ontheboard-postgres-prod psql -U postgres -d ontheboard
```

### nginx Configuration Test

```bash
docker exec ontheboard-nginx-prod nginx -t
```

### Restart Everything

```bash
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d
```

## Security Checklist

- [ ] Strong database password set
- [ ] JWT secret changed from default
- [ ] SSL certificates installed
- [ ] Firewall configured (only 80, 443 open)
- [ ] Regular backups scheduled
- [ ] Environment variables secured
- [ ] Non-root user in containers
- [ ] Database not exposed externally

## GCP Deployment

1. Create GCP Compute Engine instance
2. Install Docker and Docker Compose
3. Clone repository
4. Follow setup steps above
5. Configure firewall rules (HTTP/HTTPS)
6. Set up Cloud Logging (optional)

## Scaling

For higher loads, consider:

- Multiple backend instances with load balancer
- Managed PostgreSQL (Cloud SQL)
- Managed Redis (Memorystore)
- CDN for static files
