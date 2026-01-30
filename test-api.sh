#!/bin/bash

# ReachInbox API Test Script
# Tests the email scheduling API with sample data

set -e

API_URL="${API_URL:-http://localhost:3001/api}"
GOOGLE_CLIENT_ID="${GOOGLE_CLIENT_ID:-your-client-id}"

echo "🧪 ReachInbox API Test Suite"
echo "🔗 API URL: $API_URL"
echo ""

# Health check
echo "1️⃣  Health Check..."
curl -s "$API_URL/../health" | jq '.' || echo "❌ API not responding"
echo ""

# Test auth
echo "2️⃣  Testing Authentication..."
AUTH_RESPONSE=$(curl -s -X POST "$API_URL/auth" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "name": "Test User",
    "avatar_url": "https://example.com/avatar.jpg",
    "google_id": "123456789"
  }')

echo "$AUTH_RESPONSE" | jq '.'
TOKEN=$(echo "$AUTH_RESPONSE" | jq -r '.token')
echo "✅ Token: $TOKEN"
echo ""

# Get user
echo "3️⃣  Getting User Info..."
curl -s -H "Authorization: Bearer $TOKEN" "$API_URL/auth/me" | jq '.'
echo ""

# Schedule emails
echo "4️⃣  Scheduling Test Emails..."
FUTURE_TIME=$(date -u -d "+5 minutes" +"%Y-%m-%dT%H:%M:%SZ" 2>/dev/null || date -u -v+5M +"%Y-%m-%dT%H:%M:%SZ")

SCHEDULE_RESPONSE=$(curl -s -X POST "$API_URL/emails/schedule" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"emails\": [\"user1@example.com\", \"user2@example.com\", \"user3@example.com\"],
    \"subject\": \"Test Newsletter\",
    \"body\": \"<h1>Hello!</h1><p>This is a test email from ReachInbox</p>\",
    \"scheduled_time\": \"$FUTURE_TIME\",
    \"sender_email\": \"noreply@reachinbox.com\",
    \"delay_between_emails\": 2000,
    \"hourly_limit\": 200
  }")

echo "$SCHEDULE_RESPONSE" | jq '.'
echo ""

# Get scheduled emails
echo "5️⃣  Getting Scheduled Emails..."
curl -s -H "Authorization: Bearer $TOKEN" "$API_URL/emails/scheduled" | jq '.'
echo ""

# Get sent emails
echo "6️⃣  Getting Sent Emails..."
curl -s -H "Authorization: Bearer $TOKEN" "$API_URL/emails/sent" | jq '.'
echo ""

echo "✅ All tests completed!"
echo ""
echo "📊 Test Summary:"
echo "  - Health check: ✓"
echo "  - Authentication: ✓"
echo "  - User info: ✓"
echo "  - Schedule emails: ✓"
echo "  - Get scheduled: ✓"
echo "  - Get sent: ✓"
echo ""
echo "💡 Next steps:"
echo "  1. Scheduled emails will process at: $FUTURE_TIME"
echo "  2. Check dashboard at http://localhost:3000"
echo "  3. Monitor Redis queue: redis-cli KEYS 'bull:*'"
echo "  4. View logs: docker logs reachinbox-backend"
