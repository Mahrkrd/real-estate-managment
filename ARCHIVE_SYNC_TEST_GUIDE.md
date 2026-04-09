# Archive Listing Dual-Profile Synchronization - Test Guide

## Implementation Overview

Archive listings now behave exactly like contracts — saved in BOTH owner profiles (seller/buyer or landlord/tenant) with full synchronization.

### Architecture Changes

1. **Backend (ListingController.php)**
   - When `listing_status` → `'archived'` or `'rented'` with a project
   - Both owners are synced to the project via `syncWithoutDetaching()`
   - `owner_id` (buyer/landlord) + `seller_owner_id` (seller/tenant)

2. **Frontend (ProjectOwnersTab.jsx)**
   - `refreshProjectOwners()` re-fetches project owners after archive
   - Newly-synced buyer/tenant appears immediately in the owners tab

3. **Frontend (OwnerArchivePanel.jsx)**
   - Subscribed to `refreshListings` from `usePropertyStore`
   - Auto-updates when any listing is archived/restored anywhere
   - Both profiles' archive tabs stay in sync in real-time

---

## Test Scenarios

### ✅ TEST 1: SALE SCENARIO (Seller + Buyer)

**Setup:**
- Create 2 owners: `Muhammed` (seller), `Maher` (buyer)
- Create a listing owned by `Muhammed`
- Add listing to a project (e.g., "Downtown Flats")

**Archive the listing as SALE:**
1. In `Muhammed` profile → Listings tab → Click Archive
2. Select `Maher` as buyer
3. Enter sale price
4. Submit

**Expected Results:**

✅ **In "Downtown Flats" project → Owners tab:**
- Both `Muhammed` AND `Maher` now appear in the owners list
- (`Maher` was added by the backend's `syncWithoutDetaching()`)

✅ **In Muhammed profile → Archived tab:**
- See the listing marked as "SOLD"
- Shows buyer name: `Maher`
- Shows transaction history

✅ **In Maher profile → Archived tab:**
- See the listing marked as "SOLD"
- Shows seller name: `Muhammed` (from `sellerOwner` relationship)
- Shows transaction history
- **SAME listing data** (not duplicated/wrong)

✅ **In project → Individual owner tabs:**
- Muhammed's listing count increases (both active + archived total)
- Maher's listing count increases (shows in his profile without needing a page refresh)

---

### ✅ TEST 2: RENTAL SCENARIO (Landlord + Tenant)

**Setup:**
- Create 2 owners: `Landlord Ali`, `Tenant Omar`
- Create a listing owned by `Landlord Ali`
- Add listing to same project

**Archive the listing as RENT:**
1. In `Landlord Ali` profile → Listings tab → Click Archive
2. Select "Rent" option
3. Select `Tenant Omar` as tenant
4. Enter monthly rent
5. Submit

**Expected Results:**

✅ **In "Downtown Flats" project → Owners tab:**
- Both `Landlord Ali` AND `Tenant Omar` appear
- (`Tenant Omar` was added automatically)

✅ **In Landlord Ali profile → Archived tab:**
- See listing marked as "RENTED"
- Shows tenant info: `Tenant Omar`
- Shows rental price

✅ **In Tenant Omar profile → Archived tab:**
- See listing marked as "RENTED"
- Shows original landlord info: `Landlord Ali`
- Shows rental price
- **SAME listing reference** (not duplicated)

✅ **Real-time sync:**
- Navigate to Landlord's archive tab
- Open another tab to Tenant's archive tab
- Both show the exact same listing without refresh needed

---

## Live Synchronization Tests

### ✅ TEST 3: REAL-TIME REFRESH ON ARCHIVE

**Scenario - Two browser tabs open:**
1. Tab A: Muhammed's profile (archive tab open)
2. Tab B: Maher's profile (archive tab open)
3. New tab C: Archive a listing (Muhammed sells to Maher)

**Expected Result:**
- Both Tab A and Tab B automatically show the new listing
- No manual refresh needed
- Backend filter ensures `owner_id` OR `seller_owner_id` = current owner

---

### ✅ TEST 4: RESTORE & RE-ARCHIVE CYCLE

**Process:**
1. Archive: Muhammed sells to Maher ✓
2. Both see listing in archives
3. Restore: Muhammed restores the listing to "available"
4. Listing disappears from BOTH archives
5. Re-archive: Muhammed sells to someone else (Karim)
6. New listing appears in archives

**Expected Results:**
- ✅ Maher's archive: listing disappears upon restore
- ✅ Maher's archive: new listing appears when re-archived to Karim
- ✅ Karim's profile: new listing appears immediately
- ✅ Sales history records both transactions (no deletion)

---

## Data Verification Checklist

### Backend Checks

```sql
-- 1️⃣ Verify seller_owner_id is set on archive
SELECT id, owner_id, seller_owner_id, listing_status 
FROM listings 
WHERE id = [archived_listing_id];

-- Expected: owner_id = buyer_id, seller_owner_id = seller_id

-- 2️⃣ Verify both owners are in project_owners pivot
SELECT * FROM project_owners 
WHERE project_id = [project_id] 
AND owner_id IN ([seller_id], [buyer_id]);

-- Expected: two rows (both seller and buyer)

-- 3️⃣ Verify sales history
SELECT * FROM listing_sales_history 
WHERE listing_id = [listing_id];

-- Expected: one row per transaction
```

### Frontend Checks

- [ ] Seller sees listing in archive with buyer info
- [ ] Buyer sees listing in archive with seller info
- [ ] Project owners tab shows both (without page reload)
- [ ] Archive stats count includes both perspectives
- [ ] No duplicate listings (same ID, not duplicated)
- [ ] Real-time refresh works when opening multiple tabs

---

## Common Issues to Check

❌ **Issue**: Buyer not appearing in project owners tab
- Check: Did `synchWithoutDetaching()` run? (See ListingController line ~570)
- Check: Is the listing assigned to a project? (requires `project_id`)
- Fix: Manually refresh project page or archive another listing

❌ **Issue**: Listing appears in one profile but not the other
- Check: Is the listing actually archived? (`listing_status` = 'archived' or 'rented')
- Check: Are `owner_id` and `seller_owner_id` both set?
- Check: Does the second owner profile have data loaded? (try navigating away/back)

❌ **Issue**: Buyer sees wrong seller name
- Check: `sellerOwner` relationship loaded in API response
- Check: Backend is returning expanded owner data
- See: ListingController `load()` includes `sellerOwner`

---

## Success Criteria ✅

The implementation is **complete and working** when:

- [x] Archive listing appears in seller's profile
- [x] Archive listing appears in buyer's profile (SAME listing, not duplicate)
- [x] Both owners auto-sync to project (seen in owners tab)
- [x] Real-time refresh works (listingsRefresh subscription)
- [x] Project stats count correctly
- [x] Works for both SALE (buyer) and RENT (tenant) scenarios
- [x] Listing can be restored and re-archived
- [x] Sales history records all transactions

---

## Files Modified

1. `app/Http/Controllers/ListingController.php` - Lines 556-585
   - Added owner-project sync block

2. `resources/js/components/ProjectOwnersTab.jsx` - Lines 1-3, 62-63, 135-145
   - Added imports, refreshProjectOwners(), wired into onStatsChange

3. `resources/js/components/OwnerArchivePanel.jsx` - Lines 55-57, 138
   - Added refreshListings subscription and dependency

---

## Related Documentation

- Contract dual-linking: See `OwnerContractsPanel.jsx` (same pattern)
- Owner relationships: `app/Models/Owner.php`
- Listing API filter: `ListingController::index()` owner_id handling (lines 140-186)
