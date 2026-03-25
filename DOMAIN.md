# Domain Configuration Guide

## 환경 구분

ontheboard는 3가지 환경으로 구성됩니다:

1. **Local Development** - 개발자 로컬 머신 (localhost)
2. **Development Server** - 온라인 개발/테스트 환경 (dev.ontheboard.com - GCP 인스턴스 1)
3. **Production Server** - 실제 운영 환경 (ontheboard.com - GCP 인스턴스 2)

---

## 1. Local Development Environment

로컬 개발 시 모든 서비스는 localhost에서 실행됩니다:

```
http://localhost:3000       → Frontend (Next.js)
http://localhost:3001       → Backend API (Express)
                              모든 API 라우트: /api/auth, /api/backoffice, /api/app
http://localhost:3002       → Backoffice (Next.js) - 선택사항
localhost:5432              → PostgreSQL
localhost:6379              → Redis
```

**로컬 개발 설정:**

```bash
# 1. 인프라 시작 (PostgreSQL, Redis)
npm run docker:local

# 2. 백엔드 실행
cd backend
npm run dev

# 3. 프론트엔드 실행 (별도 터미널)
cd frontend
npm run dev
```

**환경 변수 (.env.local):**

```bash
# Backend
FRONTEND_URL=http://localhost:3000
API_URL=http://localhost:3001
GOOGLE_CALLBACK_URL=http://localhost:3001/api/auth/google/callback

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:3001
```

---

## 2. Development Server (Online)

**GCP 인스턴스 1** - 온라인 개발/테스트 환경

```
dev.ontheboard.com                      → Landing site
├── *.dev.ontheboard.com               → App (app.dev, demo.dev 등)
├── api.dev.ontheboard.com             → API
└── backoffice.dev.ontheboard.com      → Backoffice
```

**용도:**

- 최신 기능 테스트
- 통합 테스트 환경
- 팀원 간 기능 확인
- 프로덕션 배포 전 최종 검증

**배포:**

```bash
./deploy.sh dev
```

**환경 변수 (.env.dev):**

```bash
# Backend
FRONTEND_URL=https://app.dev.ontheboard.com
BACKOFFICE_URL=https://backoffice.dev.ontheboard.com
API_URL=https://api.dev.ontheboard.com
GOOGLE_CALLBACK_URL=https://api.dev.ontheboard.com/api/auth/google/callback

# Frontend
NEXT_PUBLIC_API_URL=https://api.dev.ontheboard.com
```

---

## 3. Production Server

**GCP 인스턴스 2** - 실제 운영 환경

```
ontheboard.com                      → Landing site (정적 마케팅 사이트)
├── *.ontheboard.com               → App (frontend - Next.js)
├── api.ontheboard.com             → API (backend - Express)
└── backoffice.ontheboard.com      → Backoffice (관리자 대시보드)
## 3. Production Server

**GCP 인스턴스 2** - 실제 운영 환경

```

ontheboard.com → Landing site (정적 마케팅 사이트)
├── \*.ontheboard.com → App (frontend - Next.js)
├── api.ontheboard.com → API (backend - Express)
└── backoffice.ontheboard.com → Backoffice (관리자 대시보드)

````

**용도:**
- 실제 사용자 서비스
- 안정적인 버전만 배포
- 프로덕션 데이터베이스
- 실시간 모니터링

**배포:**

```bash
./deploy.sh prod
````

**환경 변수 (.env.production):**

```bash
# Backend
FRONTEND_URL=https://app.ontheboard.com
BACKOFFICE_URL=https://backoffice.ontheboard.com
API_URL=https://api.ontheboard.com
GOOGLE_CALLBACK_URL=https://api.ontheboard.com/api/auth/google/callback

# Frontend
NEXT_PUBLIC_API_URL=https://api.ontheboard.com
```

---

## DNS Configuration (Development & Production)

---

## DNS Configuration (Development & Production)

### Production Domain (ontheboard.com)

**Setup in your DNS provider (Cloudflare, Route53 등):**

| Type | Name       | Value              | TTL |
| ---- | ---------- | ------------------ | --- |
| A    | @          | `<PROD_SERVER_IP>` | 300 |
| A    | \*         | `<PROD_SERVER_IP>` | 300 |
| A    | api        | `<PROD_SERVER_IP>` | 300 |
| A    | backoffice | `<PROD_SERVER_IP>` | 300 |

### Development Domain (dev.ontheboard.com)

**Setup in your DNS provider:**

| Type | Name           | Value             | TTL |
| ---- | -------------- | ----------------- | --- |
| A    | dev            | `<DEV_SERVER_IP>` | 300 |
| A    | \*.dev         | `<DEV_SERVER_IP>` | 300 |
| A    | api.dev        | `<DEV_SERVER_IP>` | 300 |
| A    | backoffice.dev | `<DEV_SERVER_IP>` | 300 |

**Note:** 와일드카드 레코드 `*`는 모든 서브도메인을 허용합니다 (app, demo 등)

## nginx Configuration

nginx는 서브도메인별로 라우팅합니다:

**Production (ontheboard.com):**

- `ontheboard.com` → landing (Astro 정적 사이트)
- `*.ontheboard.com` (app, demo 등) → frontend (Next.js)
- `backoffice.ontheboard.com` → backoffice (Next.js, 포트 3002)
- `api.ontheboard.com` → backend (Express, 포트 3001)

**Development (dev.ontheboard.com - 별도 인스턴스):**

- `dev.ontheboard.com` → landing (dev)
- `*.dev.ontheboard.com` (app.dev, demo.dev 등) → frontend (dev)
- `backoffice.dev.ontheboard.com` → backoffice (dev)
- `api.dev.ontheboard.com` → backend (dev)

<!-- TODO: nginx 구체적인 프록시 설정 및 와일드카드 처리 방법 문서화 필요 -->

자세한 설정은 [nginx/nginx.prod.conf](nginx/nginx.prod.conf) 참조

## 3. SSL Certificate Setup

**Wildcard Certificate (권장)**

DNS 검증을 통한 와일드카드 인증서 발급:

```bash
# Certbot 설치
sudo apt-get update
sudo apt-get install certbot python3-certbot-dns-<provider>

# Production 인증서 발급
sudo certbot certonly --manual --preferred-challenges dns \
  -d ontheboard.com \
  -d *.ontheboard.com

# Development 인증서 발급 (별도 인스턴스)
sudo certbot certonly --manual --preferred-challenges dns \
  -d dev.ontheboard.com \
  -d *.dev.ontheboard.com
```

**DNS TXT 레코드 추가 필요:**

- certbot이 제공하는 TXT 레코드를 DNS에 추가해야 합니다
- 레코드 형식: `_acme-challenge.ontheboard.com`
- 전파 확인 후 Enter를 눌러 검증 진행

**인증서 위치:**

- Production: `/etc/letsencrypt/live/ontheboard.com/`
- Development: `/etc/letsencrypt/live/dev.ontheboard.com/`

**자동 갱신 확인:**

```bash
sudo certbot renew --dry-run
```

### Auto-renewal Setup

```bash
# Test renewal
sudo certbot renew --dry-run

# Add to crontab (auto-renew every day at 3am)
sudo crontab -e

# Add this line:
0 3 * * * certbot renew --quiet && docker-compose -f /path/to/docker-compose.prod.yml restart nginx
```

## 4. Update Environment Variables

### Production Server (.env.production)

**Backend:**

```bash
FRONTEND_URL=https://app.ontheboard.com
BACKOFFICE_URL=https://backoffice.ontheboard.com
API_URL=https://api.ontheboard.com
GOOGLE_CALLBACK_URL=https://api.ontheboard.com/api/auth/google/callback
```

**Frontend:**

```bash
NEXT_PUBLIC_API_URL=https://api.ontheboard.com
```

**Backoffice:**

```bash
NEXT_PUBLIC_API_URL=https://api.ontheboard.com
NEXT_PUBLIC_FRONTEND_URL=https://app.ontheboard.com
```

### Development Server (.env.dev - 별도 인스턴스)

**Backend:**

```bash
FRONTEND_URL=https://app.dev.ontheboard.com
BACKOFFICE_URL=https://backoffice.dev.ontheboard.com
API_URL=https://api.dev.ontheboard.com
GOOGLE_CALLBACK_URL=https://api.dev.ontheboard.com/api/auth/google/callback
```

**Frontend:**

```bash
NEXT_PUBLIC_API_URL=https://api.dev.ontheboard.com
```

**Backoffice:**

```bash
NEXT_PUBLIC_API_URL=https://api.dev.ontheboard.com
NEXT_PUBLIC_FRONTEND_URL=https://app.dev.ontheboard.com
```

## 5. Update Google OAuth

### Google Cloud Console

Add authorized redirect URIs:

- `https://api.ontheboard.com/api/auth/google/callback`
- `https://api.dev.ontheboard.com/api/auth/google/callback`

Add authorized JavaScript origins:

- `https://app.ontheboard.com`
- `https://app.dev.ontheboard.com`
- `https://backoffice.ontheboard.com`
- `https://backoffice.dev.ontheboard.com`

## 6. Update Slack App

### Slack App Settings

**Production Workspace:**

- Request URL: `https://api.ontheboard.com/api/slack/events`
- Redirect URL: `https://api.ontheboard.com/api/slack/oauth`

**Development Workspace:**

- Request URL: `https://api.dev.ontheboard.com/api/slack/events`
- Redirect URL: `https://api.dev.ontheboard.com/api/slack/oauth`

## 7. GCP Firewall Rules

Ensure ports are open on both instances:

```bash
# Allow HTTP (for Let's Encrypt challenge)
gcloud compute firewall-rules create allow-http \
  --allow tcp:80 \
  --source-ranges 0.0.0.0/0

# Allow HTTPS
gcloud compute firewall-rules create allow-https \
  --allow tcp:443 \
  --source-ranges 0.0.0.0/0
```

## 8. Deployment with Domains

### Production Server Deployment

```bash
# SSH into production instance
ssh user@<PROD_INSTANCE_IP>

# Clone repo
git clone https://github.com/yourusername/ontheboard.git
cd ontheboard

# Setup environment variables
cp .env.production.example .env.production
nano .env.production  # Configure with production domains

# Generate SSL certificate (one-time, wildcard)
sudo certbot certonly --manual --preferred-challenges dns \
  -d ontheboard.com -d *.ontheboard.com

# Deploy all services (backend, frontend, backoffice, landing)
./deploy.sh prod
```

**Production Services:**

- Backend: `https://api.ontheboard.com`
- Frontend: `https://app.ontheboard.com` (또는 다른 서브도메인)
- Backoffice: `https://backoffice.ontheboard.com`
- Landing: `https://ontheboard.com`

### Development Server Deployment

```bash
# SSH into development instance (별도 서버)
ssh user@<DEV_INSTANCE_IP>

# Clone repo
git clone https://github.com/yourusername/ontheboard.git
cd ontheboard

# Setup environment variables
cp .env.dev.example .env.dev
nano .env.dev  # Configure with dev domains

# Generate SSL certificate (one-time, wildcard)
sudo certbot certonly --manual --preferred-challenges dns \
  -d dev.ontheboard.com -d *.dev.ontheboard.com

# Deploy all services
./deploy.sh dev
```

**Development Services:**

- Backend: `https://api.dev.ontheboard.com`
- Frontend: `https://app.dev.ontheboard.com`
- Backoffice: `https://backoffice.dev.ontheboard.com`
- Landing: `https://dev.ontheboard.com`

## 9. Verification

### Check DNS Resolution

```bash
# Production
nslookup ontheboard.com
nslookup app.ontheboard.com
nslookup api.ontheboard.com
nslookup backoffice.ontheboard.com

# Development
nslookup dev.ontheboard.com
nslookup app.dev.ontheboard.com
nslookup api.dev.ontheboard.com
nslookup backoffice.dev.ontheboard.com
```

### Check SSL Certificates

```bash
# Production
curl -vI https://api.ontheboard.com/health
curl -vI https://app.ontheboard.com
curl -vI https://backoffice.ontheboard.com

# Development
curl -vI https://api.dev.ontheboard.com/health
curl -vI https://app.dev.ontheboard.com
curl -vI https://backoffice.dev.ontheboard.com
```

### Test API Endpoints

```bash
# Production
curl https://api.ontheboard.com/api
curl https://api.ontheboard.com/health

# Development
curl https://api.dev.ontheboard.com/api
curl https://api.dev.ontheboard.com/health
```

### Access Services

**Production:**

- Landing: https://ontheboard.com
- App: https://app.ontheboard.com
- Backoffice: https://backoffice.ontheboard.com
- API: https://api.ontheboard.com

**Development:**

- Landing: https://dev.ontheboard.com
- App: https://app.dev.ontheboard.com
- Backoffice: https://backoffice.dev.ontheboard.com
- API: https://api.dev.ontheboard.com

## Troubleshooting

### DNS not resolving

- Wait 5-10 minutes for DNS propagation
- Check TTL settings
- Verify A records in DNS provider

### SSL certificate errors

- Ensure nginx is stopped before running certbot
- Check firewall allows port 80 (for challenge)
- Verify domain points to correct IP

### nginx not starting

```bash
# Check nginx config
docker exec <container> nginx -t

# Check logs
docker logs <nginx-container>

# Verify SSL cert paths
ls -la /etc/letsencrypt/live/
```

### CORS errors

- Check FRONTEND_URL in .env file
- Verify domain matches in backend CORS config
- Check browser console for exact error

## Cost Optimization

**현재 구조: Two Instances (권장)**

- **Production Instance:** ontheboard.com, \*.ontheboard.com
  - 프로덕션 전용 데이터베이스, Redis
  - 안정적인 버전만 배포
  - 실제 사용자 트래픽

- **Development Instance:** dev.ontheboard.com, \*.dev.ontheboard.com
  - 개발/테스트 전용 데이터베이스
  - 최신 기능 테스트
  - 개발자 전용

**Alternative: Single Instance (비추천)**

- 같은 인스턴스에서 다른 포트 사용
- 비용 절감 가능하지만 환경 분리 불완전
- 프로덕션 안정성 위험
