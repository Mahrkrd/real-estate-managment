# System Setup & Debugging Guide

## 🚀 QUICK START

### Prerequisites Check
```bash
# Check PHP version (need 8.1+)
php -v

# Check MySQL/MariaDB
mysql --version

# Check Node.js
node --version
npm --version
```

### Backend Setup
```bash
cd real-estate-managment

# 1. Install dependencies
composer install

# 2. Verify .env configuration
# Ensure these are set:
#   DB_HOST=127.0.0.1
#   DB_DATABASE=real-estate-management
#   APP_URL=http://real-estate-managment.test
#   FRONTEND_URL=http://localhost:3000

# 3. Generate app key (if needed)
php artisan key:generate

# 4. Run migrations
php artisan migrate

# 5. Start server
php artisan serve
# Backend runs on http://127.0.0.1:8000
```

### Frontend Setup
```bash
cd frontend

# 1. Verify .env.local has correct values:
#    NEXT_PUBLIC_API_URL=/backend-api
#    NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:8000

# 2. Install dependencies
npm install

# 3. Build & start
npm run dev
# Frontend runs on http://localhost:3000
```

---

## 🔧 DEBUGGING COMMON ISSUES

### Issue 1: "Cannot connect to server" Error

**Symptom**: Browser shows "Cannot connect to server — check if the backend is running"

**Solution**:
```bash
# Check if backend is running on correct port
netstat -tuln | grep 8000

# If not running, start it
cd real-estate-managment
php artisan serve --host 127.0.0.1 --port 8000

# Check if frontend can reach backend
curl http://127.0.0.1:8000/api/login -v

# Check browser DevTools → Network tab
# Look for requests to /backend-api/* and check:
# 1. Request shows in Network tab
# 2. Status code (not showing 500)
# 3. Response body
```

### Issue 2: 500 Server Error on Login

**Symptom**: Login page shows "Server error (500)"

**Solution**:
```bash
# Check Laravel logs
tail -f real-estate-managment/storage/logs/laravel.log

# Look for errors like:
# - "Session store not set on request" → Session middleware issue
# - "Call to undefined method" → Code error
# - "SQLSTATE[" → Database error

# Clear Laravel cache
php artisan cache:clear
php artisan config:cache

# Check database connection
mysql -h 127.0.0.1 -u root real-estate-management -e "SELECT 1;"
# Should return: 1
```

### Issue 3: Stuck on Login Page After Login

**Symptom**: Click login, page seems to process, but stays on login page

**Solution**:
```bash
# Check browser localStorage
# Open DevTools → Application → Storage → Local Storage
# Should have after successful login:
# - auth-user (JSON with user data)
# - auth-token (JWT token)

# If missing, check backend response
# 1. Open DevTools → Network
# 2. Click login
# 3. Find the POST to /backend-api/login
# 4. Check Response tab:
#    - Should have { "user": {...}, "token": "..." }
#    - If error, see the message

# Clear and try again
localStorage.clear()
# Then refresh page and try login again
```

### Issue 4: Data Not Showing After Login

**Symptom**: Logged in but dashboard/listings page is empty

**Solution**:
```bash
# Check if API calls are working
curl http://127.0.0.1:8000/api/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -v

# Should return: { "id": 1, "name": "...", "email": "...", ... }

# If 401 Unauthorized, token is invalid
# If 500, check Laravel logs

# Try in frontend console (DevTools → Console)
# 1. Get token
const token = localStorage.getItem('auth-token')
console.log(token)

# 2. Check if it looks like JWT (xxx.yyy.zzz format)
# If it's just a number or short string, something went wrong

# 3. Test API call
fetch('/backend-api/listings', {
  headers: { Authorization: `Bearer ${token}` }
})
.then(r => r.json())
.then(console.log)
```

### Issue 5: Contract Number Generation Error

**Symptom**: "Contract number already exists" or "Failed to generate unique contract number"

**Solution**:
```bash
# Check if contracts table exists
mysql -h 127.0.0.1 -u root real-estate-management \
  -e "SELECT COUNT(*) as count FROM contracts;"

# Check for duplicate contract numbers
mysql -h 127.0.0.1 -u root real-estate-management \
  -e "SELECT contract_number, COUNT(*) as count FROM contracts GROUP BY contract_number HAVING count > 1;"

# If duplicates found, can fix with:
# (Caution: This is data modification)
# DELETE FROM contracts WHERE contract_number IN (...)

# Verify unique constraint
mysql -h 127.0.0.1 -u root real-estate-management \
  -e "SHOW INDEX FROM contracts WHERE Column_name = 'contract_number';"
```

---

## 🧪 TESTING WORKFLOWS

### Test 1: Complete Login → Dashboard → Listings Flow
```
1. Open http://localhost:3000/login
2. Enter: super@realestate.com / admin123
3. Should redirect to /dashboard
4. Dashboard should show statistics
5. Click "Listings" in sidebar
6. Should show property listings
7. Click "Contracts" in sidebar
8. Should show contracts
9. Click logout (top right)
10. Should redirect to login page
```

### Test 2: API Direct Testing
```bash
# Get CSRF cookie
curl -c cookies.txt http://127.0.0.1:8000/sanctum/csrf-cookie

# Login
curl -b cookies.txt -X POST http://127.0.0.1:8000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email": "super@realestate.com", "password": "admin123"}' \
  | jq .

# Save token from response
TOKEN="your_token_here"

# Get me
curl -b cookies.txt http://127.0.0.1:8000/api/me \
  -H "Authorization: Bearer $TOKEN" | jq .

# Get listings
curl -b cookies.txt http://127.0.0.1:8000/api/listings \
  -H "Authorization: Bearer $TOKEN" | jq .

# Logout
curl -b cookies.txt -X POST http://127.0.0.1:8000/api/logout \
  -H "Authorization: Bearer $TOKEN"
```

### Test 3: Frontend API Call Testing
```javascript
// In browser console while logged in:

// Test 1: Get current user
fetch('/backend-api/me')
  .then(r => r.json())
  .then(console.log)
  .catch(e => console.error('Error:', e))

// Test 2: Get listings
fetch('/backend-api/listings')
  .then(r => r.json())
  .then(console.log)
  .catch(e => console.error('Error:', e))

// Test 3: Get contracts  
fetch('/backend-api/contracts')
  .then(r => r.json())
  .then(console.log)
  .catch(e => console.error('Error:', e))

// Test 4: Create contract
fetch('/backend-api/contracts', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    listing_id: 1,
    contract_type: 'standard',
    sale_price: 50000,
    seller_name: 'Test',
    buyer_name: 'Test Buyer'
  })
})
.then(r => r.json())
.then(console.log)
.catch(e => console.error('Error:', e))
```

---

## 📊 MONITORING & LOGS

### Backend Logs
```bash
# Real-time log monitoring
tail -f real-estate-managment/storage/logs/laravel.log

# Look for patterns:
# ERROR → Something failed
# warning → Potential issue
# "500" → Server error (bad)
# "200" → Success (good)
```

### Frontend Logs
```bash
# Check browser console (F12 → Console)
# Look for:
# - Red errors (breaking issues)
# - Yellow warnings (might be OK)
# - Network tab shows failed requests (status 4xx or 5xx)
```

### Database Activity
```bash
# Check if queries are slow
mysql -h 127.0.0.1 -u root real-estate-management \
  -e "SHOW FULL PROCESSLIST;"

# Check database size
mysql -h 127.0.0.1 -u root real-estate-management \
  -e "SELECT table_name, ROUND(((data_length + index_length) / 1024 / 1024), 2) AS size_mb FROM information_schema.tables WHERE table_schema = 'real-estate-management';"
```

---

## ⚡ PERFORMANCE TIPS

### For Development
```bash
# Frontend: Use dev mode with hot reload
npm run dev

# Backend: Use built-in PHP server
php artisan serve

# Avoid: Building/compiling unnecessarily
# Do NOT run `npm run build` while developing
```

### Caching
```bash
# If changes not showing up:
php artisan cache:clear
php artisan config:cache
php artisan route:cache

# Frontend cache:
# Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
# Or: DevTools → Network → Disable cache (while DevTools open)
```

---

## 🔄 DATABASE RESET (If Needed)

**WARNING**: This will DELETE all data!

```bash
# Reset database completely
php artisan migrate:fresh

# Reset and seed with test data
php artisan migrate:fresh --seed

# Just drop everything (caution!)
php artisan migrate:reset
```

---

## 📞 GETTING HELP

If something isn't working:

1. **Check logs first**
   - Backend: `storage/logs/laravel.log`
   - Frontend: Browser console (F12)

2. **Verify prerequisites**
   - PHP 8.1+ running
   - MySQL running and accessible
   - Node.js installed

3. **Check configuration**
   - Backend: `.env` file settings
   - Frontend: `frontend/.env.local` file settings

4. **Test connectivity**
   - Backend: `curl http://127.0.0.1:8000/api/login -v`
   - Frontend: `curl http://localhost:3000 -v`

5. **Look for common issues**
   - Port already in use
   - Database not running
   - Environment variables not set
   - Wrong IP/hostname

---

**Last Updated**: February 2026
**System**: Real Estate Management
**Version**: 1.0
