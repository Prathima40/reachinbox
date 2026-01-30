# 🚀 ReachInbox - Production-Grade Email Scheduler

A full-stack email scheduling service with real-time dashboard, built with **Express.js**, **Next.js**, **BullMQ**, and **Redis**. Handles reliable email scheduling at scale with persistence across server restarts.

## ✨ Features

### Backend

- ✅ **Express.js + TypeScript** - Type-safe REST API
- ✅ **BullMQ Queue** - Persistent job scheduling with Redis
- ✅ **PostgreSQL** - Relational database for email tracking
- ✅ **Ethereal Email** - Fake SMTP for testing
- ✅ **Worker Concurrency** - Configurable concurrent job processing
- ✅ **Rate Limiting** - Per-hour email limits with Redis-backed counters
- ✅ **Delay Between Emails** - Configurable throttling between sends
- ✅ **Persistence** - Survives server restarts without losing jobs
- ✅ **Idempotency** - No duplicate email sends

### Frontend

- ✅ **Next.js + React** - Modern React framework with SSR
- ✅ **Google OAuth** - Real Google authentication
- ✅ **Tailwind CSS** - Beautiful, responsive UI
- ✅ **Real-time Dashboard** - View scheduled and sent emails
- ✅ **Compose Modal** - Schedule bulk email campaigns
- ✅ **CSV Upload** - Parse and import email lists
- ✅ **Loading States** - Better UX with spinners and states
- ✅ **Toast Notifications** - Real-time feedback

## 📋 Architecture Overview

### Core Scheduling Logic

```
User submits email campaign
        ↓
Backend API validates & stores in PostgreSQL
        ↓
BullMQ creates delayed job(s) in Redis
        ↓
When scheduled time arrives, job moves to active queue
        ↓
Worker picks up job (respecting concurrency limit)
        ↓
Rate limiter checks hourly limit (Redis counter)
        ↓
If limit exceeded → reschedule to next hour window
        ↓
If limit OK → send via Ethereal Email
        ↓
Update database with sent/failed status
```

### Persistence on Restart

- **BullMQ**: All job data is stored in Redis, persisted to disk via RDB snapshots or AOF
- **Database**: Email records stored in PostgreSQL with status tracking
- **No Data Loss**: If server restarts:
  1. BullMQ recovers all pending jobs from Redis
  2. Jobs scheduled for past times execute immediately (catchup mode)
  3. Future jobs wait until their scheduled time
  4. Status updates continue from where it left off

### Rate Limiting Strategy

1. **Implementation**: Redis-based hourly counters keyed by `sender_email:hour_window`
2. **Behavior**:
   - Each successful send increments the counter
   - Counter expires after 1 hour
   - When hourly limit reached, jobs are delayed to next hour window
   - Jobs are rescheduled with preserved order
3. **Under Load**:
   - 1000+ emails scheduled at same time → queued by scheduled time
   - Rate limiter enforces throttling automatically
   - No emails are dropped or permanently failed
4. **Global vs Per-Sender**: Configured as **global** (`MAX_EMAILS_PER_HOUR`) but can be extended per-sender

### Concurrency & Throttling

- **Worker Concurrency**: Default 5 concurrent jobs (configurable via `WORKER_CONCURRENCY`)
- **Min Delay Between Emails**: Default 2000ms via BullMQ limiter (prevents overwhelming SMTP)
- **Safe for Multiple Workers**: All state in Redis/PostgreSQL, no in-memory state

## 🛠 Tech Stack

| Layer       | Technology                 |
| ----------- | -------------------------- |
| API         | Express.js, TypeScript     |
| Job Queue   | BullMQ, Redis              |
| Database    | PostgreSQL                 |
| ORM/Query   | pg (Node PostgreSQL)       |
| SMTP        | Nodemailer + Ethereal      |
| Frontend    | Next.js, React, TypeScript |
| Styling     | Tailwind CSS               |
| Auth        | Google OAuth 2.0           |
| CSV Parsing | PapaParse                  |

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Docker & Docker Compose (recommended)
- Google OAuth credentials
- PostgreSQL 14+ OR use Docker

### Option 1: Docker Compose (Recommended)

```bash
# Clone repository
git clone <your-repo>
cd reachinbox

# Set environment variables
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local

# Update .env files with your values
# backend/.env: ETHEREAL_USER, ETHEREAL_PASSWORD (optional for testing)
# frontend/.env.local: NEXT_PUBLIC_GOOGLE_CLIENT_ID

# Start all services
docker-compose up --build

# Services will be available at:
# Frontend: http://localhost:3000
# Backend API: http://localhost:3001
# Redis: localhost:6379
# PostgreSQL: localhost:5432
```

### Option 2: Local Development

#### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Configure environment variables
# ETHEREAL_USER=your-ethereal-user
# ETHEREAL_PASSWORD=your-ethereal-password
# (Get free Ethereal credentials at https://ethereal.email)

# Start Redis (in separate terminal)
redis-server

# Start PostgreSQL (ensure it's running on port 5432)

# Run database migrations & start server
npm run migration:run
npm run dev
```

#### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env.local file
cp .env.local.example .env.local

# Add Google OAuth Client ID
# NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id

# Start dev server
npm run dev
```

Visit http://localhost:3000

## 📊 API Endpoints

### Authentication

```bash
POST /api/auth
Body: { email, name, avatar_url, google_id }
Returns: { user, token }

GET /api/auth/me
Headers: Authorization: Bearer <token>
Returns: { user }
```

### Email Scheduling

```bash
POST /api/emails/schedule
Headers: Authorization: Bearer <token>
Body: {
  emails: ["test@example.com"],
  subject: "Newsletter",
  body: "<h1>Hello</h1>",
  scheduled_time: "2024-02-01T10:00:00Z",
  sender_email: "noreply@company.com",
  delay_between_emails: 2000,
  hourly_limit: 200
}
Returns: { message, scheduled_count, emails }

GET /api/emails/scheduled
Headers: Authorization: Bearer <token>
Returns: [ { id, recipient_email, subject, scheduled_time, status } ]

GET /api/emails/sent
Headers: Authorization: Bearer <token>
Returns: [ { id, recipient_email, subject, sent_at, status } ]
```

## ⚙️ Configuration

### Backend Environment Variables

```env
# Server
PORT=3001
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=reachinbox
DB_DIALECT=postgres

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Email (Ethereal)
ETHEREAL_USER=your-ethereal-user
ETHEREAL_PASSWORD=your-ethereal-password

# Rate Limiting & Concurrency
MAX_EMAILS_PER_HOUR=200          # Global hourly limit
WORKER_CONCURRENCY=5             # Parallel jobs
MIN_DELAY_BETWEEN_EMAILS=2000    # Min delay in milliseconds (via BullMQ limiter)

# CORS
FRONTEND_URL=http://localhost:3000
```

### Frontend Environment Variables

```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

## 📈 Performance Characteristics

### Throughput

- **Concurrency**: 5 workers × unlimited jobs each
- **Email Rate**: ~30 emails/minute (with 2000ms delay)
- **Hourly Capacity**: 200 emails/hour (default, configurable)

### Load Handling (1000+ Emails Scenario)

1. All 1000 emails stored in PostgreSQL with `status='scheduled'`
2. BullMQ creates 1000 delayed jobs in Redis
3. As jobs become ready, worker picks them up
4. Rate limiter kicks in: after 200 sent in hour 1, remaining jobs rescheduled to hour 2
5. No data loss, no duplicates, proper ordering maintained

## 🔄 Server Restart Behavior

### Before Restart

- 500 emails scheduled for 3pm
- 100 already sent
- 400 pending in BullMQ queue

### Server Restarts at 2:50pm

1. **Recovery Phase**:
   - Redis loads all 400 pending jobs into memory
   - PostgreSQL contains all email records with status
   - BullMQ checks for jobs ready to process

2. **Processing Resumes**:
   - Jobs scheduled before 2:50pm execute immediately (catch-up)
   - Jobs scheduled for 3pm and later wait until their time
   - Rate limiting counters reset at hour boundary
   - No emails resent (idempotency via job IDs and status checks)

3. **Result**:
   - Dashboard shows correct status (sent/pending/failed)
   - All 400 remaining emails eventually sent
   - Zero duplicate sends

## 🧪 Testing

### Test Email Flow

1. **Create Google OAuth App**:
   - Go to https://console.cloud.google.com
   - Create OAuth 2.0 credentials (Web app)
   - Add `http://localhost:3000` to authorized redirect URIs

2. **Get Ethereal Credentials**:
   - Visit https://ethereal.email
   - Create test account (instant)
   - Use credentials in `.env`

3. **Schedule Test Campaign**:
   - Login to dashboard
   - Click "Compose New Email"
   - Upload CSV with test emails
   - Set subject, body, scheduled time (5 minutes from now)
   - Click "Schedule Campaign"

4. **Monitor**:
   - Check dashboard "Scheduled" tab
   - When time arrives, emails should move to "Sent" tab
   - Ethereal shows email preview

### Test Restart Scenario

```bash
# Terminal 1: Run backend
npm run dev

# Terminal 2: Schedule emails for 2 minutes from now
# Use Postman or curl to POST /api/emails/schedule

# Check Redis queue
redis-cli KEYS "bull:email-scheduler:*"

# Kill backend (Ctrl+C)
# Wait 30 seconds
# Restart backend

# Verify emails still process at scheduled time
# Check database: SELECT * FROM scheduled_emails;
```

## 📝 Database Schema

### Users Table

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255),
  avatar_url VARCHAR(500),
  google_id VARCHAR(255) UNIQUE,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

### Scheduled Emails Table

```sql
CREATE TABLE scheduled_emails (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  recipient_email VARCHAR(255),
  subject VARCHAR(500),
  body TEXT,
  sender_email VARCHAR(255),
  scheduled_time TIMESTAMP,
  status VARCHAR(50),
  job_id VARCHAR(255) UNIQUE,
  error_message TEXT,
  sent_at TIMESTAMP,
  created_at TIMESTAMP,
  attempt_count INTEGER
);
```

### Rate Limit Counters (Redis)

```
Key: rate_limit:{sender_email}:{hour_window_timestamp}
Value: integer (count of emails sent in hour)
TTL: 3600 seconds (1 hour)
```

## 🎨 Frontend Pages

### `/` (Login)

- Google OAuth login button
- Features showcase
- Responsive design

### `/dashboard`

- Top header with user info & logout
- Tabs: Scheduled Emails / Sent Emails
- Tables with email lists
- "Compose New Email" button
- Auto-refresh every 5 seconds

### Compose Modal

- Email list upload (CSV/TXT)
- Subject & body input
- Scheduled time picker
- Advanced settings:
  - Sender email
  - Delay between emails
  - Hourly limit

## 🚨 Error Handling

### Backend

- Invalid email format → 400 Bad Request
- Missing auth token → 401 Unauthorized
- Database connection → 500 + retry
- SMTP failure → Job retried 3x with exponential backoff
- Rate limit → Job rescheduled to next hour

### Frontend

- Network error → Toast notification
- File parse error → User feedback
- Auth failure → Redirect to login
- API error → Display error message

## 📊 Monitoring & Debugging

### Redis Inspection

```bash
redis-cli

# Check queues
KEYS bull:email-scheduler:*
HGETALL bull:email-scheduler:1  # Job details

# Check rate limiting
KEYS rate_limit:*
GET rate_limit:noreply@reachinbox.com:1706140800000
```

### PostgreSQL Inspection

```sql
-- Check scheduled emails
SELECT id, recipient_email, status, scheduled_time FROM scheduled_emails ORDER BY created_at DESC LIMIT 10;

-- Check sent emails
SELECT recipient_email, sent_at, status FROM scheduled_emails WHERE status = 'sent';

-- Check failed jobs
SELECT * FROM scheduled_emails WHERE status = 'failed';
```

### Logs

```bash
# Backend logs (Docker)
docker logs reachinbox-backend

# Frontend logs (Docker)
docker logs reachinbox-frontend

# Check job processing
redis-cli --watch bull:email-scheduler:1
```

## 🔐 Security Considerations

- ✅ Google OAuth for authentication (no password storage)
- ✅ JWT tokens in Authorization header
- ✅ CORS enabled for frontend only
- ✅ Input validation on all endpoints
- ✅ SQL injection prevention (parameterized queries)
- ⚠️ **Todo for Production**:
  - Add rate limiting middleware
  - Implement refresh tokens
  - Add email verification
  - Use HTTPS only
  - Add helmet.js for security headers

## 📦 Deployment

### Heroku

```bash
# Create app
heroku create reachinbox

# Add PostgreSQL
heroku addons:create heroku-postgresql:hobby-dev

# Add Redis
heroku addons:create heroku-redis:premium-0

# Deploy
git push heroku main

# Check logs
heroku logs --tail
```

### AWS ECS

Use Docker images with:

- ECS Task for backend
- ECS Task for frontend
- RDS for PostgreSQL
- ElastiCache for Redis
- ALB for routing

### Vercel (Frontend)

```bash
vercel deploy --prod
# Set environment variables in Vercel dashboard
```

## 🐛 Known Limitations & Trade-offs

1. **Ethereal Email**: Only for testing (instant delivery, no real sends)
   - _Trade-off_: Easy setup for demo, not production-ready
   - _Fix_: Replace with SendGrid, AWS SES, or Gmail API

2. **Global Rate Limit**: Not per-sender/tenant
   - _Trade-off_: Simpler implementation
   - _Fix_: Change Redis key from `sender_email` to `tenant_id:sender_email`

3. **Simple Token Auth**: Base64 encoded user ID (not JWT)
   - _Trade-off_: Easy for demo
   - _Fix_: Implement proper JWT with expiration

4. **No Email Validation**: Accepts any email format
   - _Trade-off_: Faster testing
   - _Fix_: Add email verification step

5. **CSV Upload Only**: No manual email entry
   - _Trade-off_: Faster bulk operations
   - _Fix_: Add form input option

## 📚 Dependencies

### Backend

- `express` ^4.18 - Web framework
- `bullmq` ^4.10 - Job queue
- `redis` ^4.6 - Client & data store
- `pg` ^8.10 - PostgreSQL client
- `nodemailer` ^6.9 - Email sending
- `typescript` ^5.0 - Type safety

### Frontend

- `next` ^14.0 - React framework
- `react` ^18.2 - UI library
- `tailwindcss` ^3.3 - Styling
- `@react-oauth/google` ^0.12 - Google login
- `axios` ^1.4 - HTTP client
- `react-hot-toast` ^2.4 - Notifications
- `papaparse` ^5.4 - CSV parsing

## 🤝 Contributing

1. Create feature branch (`git checkout -b feature/amazing`)
2. Commit changes (`git commit -m 'Add amazing feature'`)
3. Push to branch (`git push origin feature/amazing`)
4. Open Pull Request

## 📄 License

MIT License - feel free to use for commercial projects

## 🎯 Roadmap

- [ ] Implement per-sender rate limiting
- [ ] Add email template builder
- [ ] Implement webhooks for delivery tracking
- [ ] Add analytics dashboard
- [ ] Support multiple SMTP providers
- [ ] Implement email bouncing logic
- [ ] Add contact list management
- [ ] Implement A/B testing for subject lines

## 💬 Support

For issues and questions:

1. Check GitHub Issues
2. Review documentation above
3. Check database/Redis logs
4. Test with Postman API client

---

**Built for ReachInbox - Transform Cold Outreach with AI** 🚀

Made with ❤️ for efficient email scheduling at scale.
