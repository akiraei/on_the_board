# nginx Configuration

## Development (HTTP only)

Current setup uses HTTP on port 80. This is the default and simplest for local development.

Access: http://localhost

## Development with HTTPS (Optional)

For testing with HTTPS locally:

### 1. Generate self-signed certificate

```bash
cd nginx
chmod +x generate-cert.sh
./generate-cert.sh
```

This creates `ssl/cert.pem` and `ssl/key.pem`.

### 2. Update docker-compose.dev.yml

```yaml
nginx:
  image: nginx:alpine
  container_name: ontheboard-nginx
  ports:
    - '80:80'
    - '443:443' # Add HTTPS port
  volumes:
    - ./nginx/nginx.conf:/etc/nginx/conf.d/default.conf:ro
    - ./nginx/nginx-ssl.conf:/etc/nginx/conf.d/ssl.conf:ro # Add SSL config
    - ./nginx/ssl:/etc/nginx/ssl:ro # Mount SSL certificates
  # ... rest of config
```

### 3. Restart nginx

```bash
docker-compose -f docker-compose.dev.yml restart nginx
```

### 4. Access via HTTPS

https://localhost

**Note**: Your browser will show a security warning because it's a self-signed certificate. This is normal for development. Click "Advanced" → "Proceed to localhost".

## Production SSL

For production, use:

- Let's Encrypt with certbot
- AWS Certificate Manager
- Cloudflare SSL

Never use self-signed certificates in production!

## nginx Configuration Files

- `nginx.conf` - HTTP only (default)
- `nginx-ssl.conf` - HTTPS configuration
- `generate-cert.sh` - Script to generate self-signed certificates
- `ssl/` - Certificate directory (gitignored)
