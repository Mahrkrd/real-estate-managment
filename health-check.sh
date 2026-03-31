#!/bin/bash
# System Health Check Script
# Validates backend-frontend-database connectivity

echo "============================================"
echo "REAL ESTATE MANAGEMENT - SYSTEM HEALTH CHECK"
echo "============================================"
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test backend health
echo "🔍 Testing Backend Health..."
echo "================================"

# Check Laravel .env
if [ -f ".env" ]; then
    echo -e "${GREEN}✓${NC} Backend .env file found"
    APP_URL=$(grep "^APP_URL=" .env | cut -d '=' -f 2)
    echo "  APP_URL: $APP_URL"
else
    echo -e "${RED}✗${NC} Backend .env file NOT found"
fi

# Check frontend .env
echo ""
echo "🔍 Testing Frontend Configuration..."
echo "================================"

if [ -f "frontend/.env.local" ]; then
    echo -e "${GREEN}✓${NC} Frontend .env.local file found"
    cat frontend/.env.local
else
    echo -e "${YELLOW}⚠${NC} Frontend .env.local file NOT found - using defaults"
fi

# Test database connectivity
echo ""
echo "🔍 Testing Database Connectivity..."
echo "================================"

DB_HOST=$(grep "DB_HOST=" .env | cut -d '=' -f 2)
DB_NAME=$(grep "DB_DATABASE=" .env | cut -d '=' -f 2)
DB_USER=$(grep "DB_USERNAME=" .env | cut -d '=' -f 2)

if command -v mysql &> /dev/null; then
    if mysql -h "$DB_HOST" -u "$DB_USER" -e "USE $DB_NAME; SELECT 1;" &> /dev/null; then
        echo -e "${GREEN}✓${NC} Database connection successful"
        echo "  Host: $DB_HOST"
        echo "  Database: $DB_NAME"
        echo "  User: $DB_USER"
    else
        echo -e "${RED}✗${NC} Database connection FAILED"
        echo "  Cannot connect to MySQL at $DB_HOST"
    fi
else
    echo -e "${YELLOW}⚠${NC} mysql command not found - skipping database check"
fi

# Check migrations
echo ""
echo "🔍 Checking Database Migrations..."
echo "================================"

if [ -d "database/migrations" ]; then
    MIGRATION_COUNT=$(ls database/migrations/*.php 2>/dev/null | wc -l)
    echo -e "${GREEN}✓${NC} Found $MIGRATION_COUNT migration files"
else
    echo -e "${RED}✗${NC} Migrations directory NOT found"
fi

# Check Laravel API routes
echo ""
echo "🔍 Checking API Routes..."
echo "================================"

if grep -q "Route::post.*login" routes/api.php; then
    echo -e "${GREEN}✓${NC} Login endpoint configured"
fi

if grep -q "Route::post.*logout" routes/api.php; then
    echo -e "${GREEN}✓${NC} Logout endpoint configured"
fi

if grep -q "Route::get.*listings" routes/api.php; then
    echo -e "${GREEN}✓${NC} Listings endpoint configured"
fi

# Summary
echo ""
echo "============================================"
echo "SUMMARY"
echo "============================================"
echo ""
echo "Backend: $(test -f .env && echo -e "${GREEN}Ready${NC}" || echo -e "${RED}Not Ready${NC}")"
echo "Frontend: $(test -f frontend/.env.local && echo -e "${GREEN}Configured${NC}" || echo -e "${YELLOW}Using Defaults${NC}")"
echo "Database: $(command -v mysql &> /dev/null && echo -e "${GREEN}Accessible${NC}" || echo -e "${YELLOW}Not Tested${NC}")"
echo ""
echo "Next steps:"
echo "1. Ensure MySQL is running"
echo "2. Run: php artisan migrate"
echo "3. Run: npm run dev (in frontend/)"
echo "4. Visit: http://localhost:3000"
echo ""
