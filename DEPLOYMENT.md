# ReachInbox - Setup & Deployment Guide

## 🚀 Quick Setup (5 minutes)

### Step 1: Clone & Navigate

```bash
git clone https://github.com/yourusername/reachinbox.git
cd reachinbox
```

### Step 2: Setup Google OAuth

1. Go to https://console.cloud.google.com
2. Create new project "ReachInbox"
3. Enable Google+ API
4. Create OAuth 2.0 credentials (Web application)
5. Add URIs:
   - `http://localhost:3000` (local)
   - `http://localhost:3000/api/auth/callback` (local)
   - Your production URL
6. Copy **Client ID** to `frontend/.env.local`

### Step 3: Docker Setup (Recommended)

```bash
# Copy example env files
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local

# Edit backend/.env (optional, for real emails)
# ETHEREAL_USER=your-ethereal-username
# ETHEREAL_PASSWORD=your-ethereal-password

# Edit frontend/.env.local
# NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id

# Start everything
docker-compose up --build

# Wait for services to start (~30 seconds)
# Frontend: http://localhost:3000
# Backend: http://localhost:3001
# API Docs: http://localhost:3001/health
```

### Step 4: Local Development (Alternative)

```bash
# Terminal 1: Redis
redis-server

# Terminal 2: Backend
cd backend
npm install
npm run dev
# Server runs on http://localhost:3001

# Terminal 3: Frontend
cd frontend
npm install
npm run dev
# App runs on http://localhost:3000
```

## 📤 Deployment Options

### Option 1: Railway (Recommended for Learning)

**Benefits**: Free tier, auto-deploys from GitHub, easy setup

```bash
# 1. Push to GitHub
git push origin main

# 2. Go to https://railway.app
# 3. Connect GitHub account
# 4. Create new project → From GitHub repo
# 5. Select reachinbox repo

# 6. Railway auto-detects:
# - Node.js for backend
# - Next.js for frontend

# 7. Add services:
# - PostgreSQL (from Railway marketplace)
# - Redis (from Railway marketplace)

# 8. Set environment variables:
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id
ETHEREAL_USER=your-ethereal-user
ETHEREAL_PASSWORD=your-ethereal-password
DB_HOST=postgres-service
REDIS_HOST=redis-service
```

### Option 2: Vercel (Frontend) + Heroku (Backend)

**Backend to Heroku:**

```bash
# 1. Create Heroku account at https://heroku.com
# 2. Install Heroku CLI
# 3. Login
heroku login

# 4. Create app
heroku create reachinbox-api

# 5. Add PostgreSQL
heroku addons:create heroku-postgresql:hobby-dev -a reachinbox-api

# 6. Add Redis
heroku addons:create heroku-redis:premium-0 -a reachinbox-api

# 7. Set environment variables
heroku config:set -a reachinbox-api \
  NODE_ENV=production \
  ETHEREAL_USER=your-user \
  ETHEREAL_PASSWORD=your-pass

# 8. Deploy
git push heroku main

# 9. Check logs
heroku logs --tail -a reachinbox-api
```

**Frontend to Vercel:**

```bash
# 1. Go to https://vercel.com
# 2. Import GitHub repo
# 3. Select "frontend" folder as root
# 4. Set environment variables:
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id
NEXT_PUBLIC_API_URL=https://reachinbox-api.herokuapp.com/api

# 5. Deploy
```

### Option 3: AWS with Docker

**Using ECR + ECS:**

```bash
# 1. Create ECR repositories
aws ecr create-repository --repository-name reachinbox-backend
aws ecr create-repository --repository-name reachinbox-frontend

# 2. Build and push images
docker build -t reachinbox-backend:latest ./backend
docker tag reachinbox-backend:latest YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/reachinbox-backend:latest
docker push YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/reachinbox-backend:latest

# 3. Create ECS cluster and services
# (Use AWS Console or CDK)

# 4. Create RDS PostgreSQL and ElastiCache Redis

# 5. Set security groups and networking
```

### Option 4: DigitalOcean App Platform

```bash
# 1. Push code to GitHub
git push origin main

# 2. Go to https://cloud.digitalocean.com
# 3. Create new App
# 4. Select GitHub repo
# 5. Configure:
   - Service: backend (Node.js)
   - Service: frontend (Next.js)
   - Database: PostgreSQL
   - Database: Redis
# 6. Set environment variables
# 7. Deploy
```

## 🎮 Testing After Deployment

### 1. Health Check

```bash
curl https://your-api.com/health
# Should return: { status: "ok", timestamp: "..." }
```

### 2. Test Google OAuth

- Visit https://your-frontend.com
- Click "Sign in with Google"
- Should redirect to dashboard

### 3. Test Email Scheduling

```bash
# Get auth token (check browser console after login)
TOKEN="your-token"

# Schedule a test email
curl -X POST https://your-api.com/api/emails/schedule \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "emails": ["test@example.com"],
    "subject": "Hello",
    "body": "<h1>Test</h1>",
    "scheduled_time": "2024-02-01T15:00:00Z",
    "sender_email": "noreply@reachinbox.com"
  }'

# Check database
psql postgresql://user:pass@host:5432/reachinbox
SELECT * FROM scheduled_emails LIMIT 5;
```

## 🔍 Production Checklist

- [ ] Google OAuth credentials configured
- [ ] Ethereal/SendGrid credentials added
- [ ] Database backups enabled
- [ ] Redis persistence (AOF) enabled
- [ ] SSL/TLS certificates (HTTPS)
- [ ] Environment variables secured
- [ ] Rate limiting enabled
- [ ] CORS properly configured
- [ ] Error logging setup
- [ ] Monitoring/alerts configured
- [ ] Database connection pooling
- [ ] CI/CD pipeline setup

## 🐛 Troubleshooting Deployment

### Frontend shows "Failed to connect to API"

```
✓ Check NEXT_PUBLIC_API_URL is correct
✓ Check backend is running and accessible
✓ Check CORS settings in backend
✓ Check firewall/security groups
```

### Database connection failed

```
✓ Verify DATABASE_URL env var
✓ Check database is running
✓ Run migrations: npm run migration:run
✓ Check credentials in .env
✓ Verify network access (security groups)
```

### Redis connection failed

```
✓ Check REDIS_HOST and REDIS_PORT
✓ Verify Redis is running
✓ Check if password is needed
✓ Test with redis-cli
```

### Emails not sending

```
✓ Check ETHEREAL_USER and ETHEREAL_PASSWORD
✓ Verify scheduled_time is in future
✓ Check rate limit not exceeded
✓ View logs: docker logs reachinbox-backend
✓ Check email queue: redis-cli KEYS "bull:*"
```

## 📊 Monitoring

### Backend Health

```bash
# Docker
docker stats reachinbox-backend

# Logs
docker logs -f reachinbox-backend

# Database
SELECT COUNT(*) FROM scheduled_emails WHERE status='sent' TODAY;
```

### Redis Queue

```bash
redis-cli INFO stats
redis-cli LLEN bull:email-scheduler:active
redis-cli LLEN bull:email-scheduler:delayed
```

## 🔄 Scaling Tips

1. **Increase Worker Concurrency**:

   ```env
   WORKER_CONCURRENCY=10  # Default 5
   ```

2. **Database Connection Pool**:

   ```env
   DB_POOL_SIZE=20  # Increase for higher load
   ```

3. **Use Redis Cluster** for multi-instance deployment

4. **Load Balancer** in front of multiple backend instances

5. **CDN** for frontend static assets

---

**Need help?** Check the main README.md for detailed documentation.
