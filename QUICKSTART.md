# 🚀 ReachInbox - Quick Reference

## 📁 Project Structure

```
reachinbox/
├── backend/                    # Express.js API
│   ├── src/
│   │   ├── db/                # Database & Redis setup
│   │   ├── queue/             # BullMQ queue manager
│   │   ├── routes/            # API endpoints
│   │   ├── middleware/        # Auth & error handling
│   │   └── index.ts           # Server entry point
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   └── Dockerfile
│
├── frontend/                   # Next.js React app
│   ├── pages/
│   │   ├── index.tsx          # Login page
│   │   ├── dashboard.tsx      # Main dashboard
│   │   └── _app.tsx           # App wrapper
│   ├── components/            # Reusable UI components
│   ├── lib/                   # Utilities (API, Auth)
│   ├── types/                 # TypeScript types
│   ├── styles/                # Global CSS
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.js
│   ├── tailwind.config.js
│   ├── .env.local.example
│   └── Dockerfile
│
├── docker-compose.yml         # Multi-service orchestration
├── README.md                  # Main documentation
├── DEPLOYMENT.md              # Deployment guide
├── FEATURES.md                # Feature checklist
├── test-api.sh                # API testing script
└── .gitignore
```

## 🎯 Quick Commands

### Local Development

```bash
# Clone repo
git clone <your-repo> && cd reachinbox

# Start all services
docker-compose up --build

# Or run locally:
# Terminal 1 - Redis
redis-server

# Terminal 2 - Backend
cd backend && npm install && npm run dev

# Terminal 3 - Frontend
cd frontend && npm install && npm run dev
```

### Testing

```bash
# Run API tests
bash test-api.sh

# Check Redis queue
redis-cli KEYS "bull:*"

# Check database
psql postgresql://postgres:postgres@localhost:5432/reachinbox
SELECT * FROM scheduled_emails LIMIT 5;

# View logs
docker logs reachinbox-backend
docker logs reachinbox-frontend
```

### Deployment

```bash
# Setup environment
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local

# Edit .env files with your credentials
# Then push to GitHub and deploy via:
# - Railway (recommended)
# - Heroku + Vercel
# - Docker cloud
# - AWS ECS
# - DigitalOcean App Platform

git add .
git commit -m "Initial commit"
git push origin main
```

## 🔑 Environment Variables

### Backend (.env)

```env
PORT=3001
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=reachinbox
REDIS_HOST=localhost
REDIS_PORT=6379
ETHEREAL_USER=your-ethereal-user
ETHEREAL_PASSWORD=your-ethereal-password
FRONTEND_URL=http://localhost:3000
MAX_EMAILS_PER_HOUR=200
WORKER_CONCURRENCY=5
MIN_DELAY_BETWEEN_EMAILS=2000
```

### Frontend (.env.local)

```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

## 📊 Key Metrics

| Metric             | Value                  |
| ------------------ | ---------------------- |
| Email Rate         | ~30 emails/minute      |
| Hourly Limit       | 200 (configurable)     |
| Worker Concurrency | 5 (configurable)       |
| Min Delay          | 2000ms (configurable)  |
| Job Retries        | 3x exponential backoff |
| Refresh Rate       | 5 seconds (dashboard)  |

## 🔄 Request/Response Examples

### Schedule Email

```bash
curl -X POST http://localhost:3001/api/emails/schedule \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "emails": ["user@example.com"],
    "subject": "Hello",
    "body": "<h1>Test</h1>",
    "scheduled_time": "2024-02-01T15:00:00Z",
    "sender_email": "noreply@reachinbox.com",
    "delay_between_emails": 2000,
    "hourly_limit": 200
  }'
```

### Get Scheduled Emails

```bash
curl -H "Authorization: Bearer <token>" \
  http://localhost:3001/api/emails/scheduled | jq '.'
```

## 🛠 Troubleshooting

| Issue                   | Solution                                              |
| ----------------------- | ----------------------------------------------------- |
| Port 3000/3001 in use   | Change PORT in .env or kill process                   |
| Redis connection failed | `redis-server` must be running                        |
| PostgreSQL failed       | Docker service may not be healthy                     |
| Google OAuth error      | Check NEXT_PUBLIC_GOOGLE_CLIENT_ID                    |
| Emails not sending      | Check ETHEREAL credentials or wait for scheduled time |

## 📈 Scaling

```bash
# Increase worker concurrency
WORKER_CONCURRENCY=10

# Increase hourly limit
MAX_EMAILS_PER_HOUR=500

# Decrease delay (faster sends)
MIN_DELAY_BETWEEN_EMAILS=1000

# Deploy multiple instances
# Use load balancer with shared Redis/PostgreSQL
```

## 🔐 Security Notes

- ✅ Google OAuth - No passwords stored
- ✅ CORS - Frontend-only access
- ✅ Parameterized Queries - SQL injection prevention
- ⚠️ Production: Add HTTPS, rate limiting, helmet.js

## 📚 Documentation Files

- **README.md** - Main documentation (architecture, setup, API)
- **DEPLOYMENT.md** - Deployment guide (Railway, Heroku, AWS, etc.)
- **FEATURES.md** - Complete feature checklist
- **This file** - Quick reference guide

## 🎬 Demo Flow

1. **Login**: Google OAuth with real credentials
2. **Compose**: Upload CSV with test emails
3. **Schedule**: Set future time (5+ minutes)
4. **Monitor**: Watch dashboard auto-refresh
5. **Verify**: Check Ethereal Email inbox
6. **Restart**: Stop server, verify emails still process

## 💡 Tips & Tricks

```bash
# Monitor jobs in real-time
redis-cli --watch "bull:email-scheduler:active"

# Check queue length
redis-cli LLEN "bull:email-scheduler:delayed"

# View specific job
redis-cli HGETALL "bull:email-scheduler:1:job:{jobId}"

# Check rate limit counter
redis-cli GET "rate_limit:sender@example.com:1706140800000"

# Database query for stats
psql -c "SELECT status, COUNT(*) FROM scheduled_emails GROUP BY status;"
```

## 🚀 Next Steps After Setup

1. **Configure Google OAuth** → Get credentials, add to .env.local
2. **Start Services** → docker-compose up
3. **Test Login** → Visit http://localhost:3000
4. **Schedule Test Email** → Set for 2 minutes from now
5. **Monitor** → Check dashboard as email processes
6. **Restart Test** → Kill backend, restart, verify persistence
7. **Deploy** → Choose platform from DEPLOYMENT.md

## 📞 Support Resources

- **GitHub Issues**: Report bugs
- **README.md**: Technical details
- **DEPLOYMENT.md**: Setup help
- **test-api.sh**: Test script for API
- **Docker logs**: `docker logs reachinbox-backend`

---

**Built with ❤️ for ReachInbox** | **Last Updated: Jan 30, 2026**
