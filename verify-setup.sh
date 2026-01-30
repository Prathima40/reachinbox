#!/bin/bash

# ReachInbox Setup Verification Script
# Checks if all prerequisites are installed and configured

set -e

echo "🔍 ReachInbox Setup Verification"
echo "=================================="
echo ""

# Color codes
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

check_command() {
  if command -v $1 &> /dev/null; then
    VERSION=$($1 --version 2>/dev/null | head -n1 || echo "installed")
    echo -e "${GREEN}✓${NC} $1: $VERSION"
    return 0
  else
    echo -e "${RED}✗${NC} $1: NOT FOUND"
    return 1
  fi
}

check_file() {
  if [ -f "$1" ]; then
    echo -e "${GREEN}✓${NC} $1"
    return 0
  else
    echo -e "${RED}✗${NC} $1: NOT FOUND"
    return 1
  fi
}

check_env_var() {
  if [ -z "${!1}" ]; then
    echo -e "${YELLOW}⚠${NC}  $1 not set"
    return 1
  else
    echo -e "${GREEN}✓${NC} $1 is set"
    return 0
  fi
}

echo "📋 Checking Prerequisites..."
echo ""

MISSING=0

# Check Node.js
if ! check_command "node"; then
  MISSING=$((MISSING + 1))
  echo "  → Install from https://nodejs.org (v18+)"
fi

# Check npm
if ! check_command "npm"; then
  MISSING=$((MISSING + 1))
  echo "  → npm should come with Node.js"
fi

# Check Docker
if ! check_command "docker"; then
  MISSING=$((MISSING + 1))
  echo "  → Install from https://www.docker.com"
fi

# Check Docker Compose
if ! check_command "docker-compose"; then
  MISSING=$((MISSING + 1))
  echo "  → Install from https://docs.docker.com/compose"
fi

# Check Git
if ! check_command "git"; then
  MISSING=$((MISSING + 1))
  echo "  → Install from https://git-scm.com"
fi

echo ""
echo "📁 Checking Project Files..."
echo ""

# Check project structure
check_file "README.md"
check_file "DEPLOYMENT.md"
check_file "FEATURES.md"
check_file "docker-compose.yml"
check_file "backend/package.json"
check_file "backend/src/index.ts"
check_file "frontend/package.json"
check_file "frontend/pages/index.tsx"

echo ""
echo "⚙️  Checking Environment Setup..."
echo ""

if [ -f "backend/.env" ]; then
  echo -e "${GREEN}✓${NC} backend/.env exists"
else
  echo -e "${YELLOW}⚠${NC}  backend/.env not found (create from .env.example)"
fi

if [ -f "frontend/.env.local" ]; then
  echo -e "${GREEN}✓${NC} frontend/.env.local exists"
else
  echo -e "${YELLOW}⚠${NC}  frontend/.env.local not found (create from .env.local.example)"
fi

echo ""
echo "📦 Checking Optional Services..."
echo ""

# Check Redis
if command -v redis-cli &> /dev/null; then
  echo -e "${GREEN}✓${NC} Redis CLI installed"
else
  echo -e "${YELLOW}⚠${NC}  Redis CLI not found (optional, needed for local dev)"
fi

# Check PostgreSQL
if command -v psql &> /dev/null; then
  echo -e "${GREEN}✓${NC} PostgreSQL CLI installed"
else
  echo -e "${YELLOW}⚠${NC}  PostgreSQL CLI not found (optional, needed for local dev)"
fi

echo ""
echo "=================================="

if [ $MISSING -eq 0 ]; then
  echo -e "${GREEN}✅ All prerequisites installed!${NC}"
  echo ""
  echo "📚 Next Steps:"
  echo "1. Copy environment files:"
  echo "   cp backend/.env.example backend/.env"
  echo "   cp frontend/.env.local.example frontend/.env.local"
  echo ""
  echo "2. Update .env files with your credentials"
  echo ""
  echo "3. Start services:"
  echo "   docker-compose up --build"
  echo ""
  echo "4. Access:"
  echo "   Frontend: http://localhost:3000"
  echo "   Backend: http://localhost:3001"
  echo ""
else
  echo -e "${RED}❌ $MISSING prerequisite(s) missing${NC}"
  echo ""
  echo "Please install missing prerequisites and try again."
  exit 1
fi

echo ""
echo "📖 More info: See DEPLOYMENT.md and README.md"
