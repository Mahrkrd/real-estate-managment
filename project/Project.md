# Real Estate Management System — Project Reference

> **Last Updated:** April 25, 2026 (Session 11 — Restore Listing Owner Selection Fix)
> **Stack:** Laravel 12 + React 18 SPA
> **Branch:** `main`
> **Status:** Active Development
> **Session 11 changes:** Fixed broken owner selection in all 3 restore listing modals (ArchivePage, OwnerArchivePanel, ProjectArchiveTab). Replaced inline `OwnerSearchSelect` dropdown with `OwnerSelectionModal` (full-screen portal) to prevent click event interception by the modal backdrop. No backend, route, or non-restore UI changes.

---

## Table of Contents

1. [Project Identity](#1-project-identity)
2. [User Roles & Permissions](#2-user-roles--permissions)
3. [Tech Stack](#3-tech-stack)
4. [Architecture](#4-architecture)
5. [Authentication](#5-authentication)
6. [Middleware Stack](#6-middleware-stack)
7. [Feature Modules](#7-feature-modules)
8. [Services Layer](#8-services-layer)
9. [Database Schema](#9-database-schema)
10. [Migration History](#10-migration-history)
11. [API Routes](#11-api-routes)
12. [Frontend Structure](#12-frontend-structure)
13. [i18n System](#13-i18n-system)
14. [Contract Viewer System](#14-contract-viewer-system)
15. [Development Workflow](#15-development-workflow)
16. [Known Technical Debt](#16-known-technical-debt)
17. [Query Scopes](#17-query-scopes)
18. [Testing Infrastructure](#18-testing-infrastructure)
19. [Rate Limiting](#19-rate-limiting)
20. [API Versioning Preparation](#20-api-versioning-preparation)

---

## 1. Project Identity

| Field | Value |
|---|---|
| **Type** | Private internal office tool |
| **Inspired by** | Fast Aqar (Duhok style) |
| **NOT** | A public marketplace |
| **Users** | Real estate office staff only (admins) |
| **Default language** | Kurdish Badini (`badini`) |
| **Primary color** | `#1A2A4C` (dark navy) |
| **Accent color** | `#FFD166` (gold) |
| **Hardcoded cities** | Downtown Duhok, University District, Akre, Zakho, Amedi |

**Purpose:** Centralize all property listings, buildings, projects, owners, contracts, and map markers for one real estate office. Generate multilingual printable PDF contracts. Support multi-admin usage with a read-only Super Admin oversight layer.

---

## 2. User Roles & Permissions

### `admin`
- Creates, edits, deletes **their own** listings, contracts, owners, projects
- Views only their own data (enforced in every controller query)
- Has an account plan (`trial` = 10 days, `yearly` = 1 year)
- Can be suspended or have expired plan — both block login
- Has sequential contract numbering: `CNT-YYYY-NNNNN` (per admin, restarts each year)

### `super_admin`
- **Read-only observer** — can browse all data across all admins
- **Cannot create, update, or delete anything** — enforced by `SuperAdminReadOnly` middleware blocking all non-GET requests with HTTP 403
- Manages admin accounts (create, suspend, activate, upgrade) — these write routes bypass the readonly middleware via `role:super_admin` ordering
- Views grouped favorites across all admins
- Admin badge (`adminMap`) shown on PropertyCard for all listings

### Access comparison

| Feature | admin | super_admin |
|---|---|---|
| View own listings | ✅ | ✅ (all admins) |
| Create/edit/delete listings | ✅ | ❌ |
| View contracts | ✅ (own) | ✅ (all) |
| Create contracts | ✅ | ❌ |
| Manage admin accounts | ❌ | ✅ |
| View map | ✅ (own) | ✅ (all) |
| Favorites | ✅ | ❌ |

---

## 3. Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Backend framework | Laravel | ^12.0 |
| PHP | PHP | ^8.2 |
| API authentication | Laravel Sanctum | ^4.0 |
| REPL | Laravel Tinker | ^2.10.1 |
| Database (production) | MySQL | 8.0+ |
| Database (testing) | SQLite in-memory | — |
| Frontend | React | ^18.2.0 |
| Build tool | Vite | ^6.0.0 |
| Client routing | React Router DOM | ^6.21.0 |
| State management | Zustand | ^4.4.7 |
| Styling | TailwindCSS | ^3.4.0 |
| Maps | Leaflet + React-Leaflet | 1.9.4 / ^4.2.1 |
| Map clustering | react-leaflet-cluster | ^2.1.0 |
| i18n | i18next + react-i18next | ^26.0.3 / ^17.0.2 |
| PDF generation | jsPDF + html2canvas + html2pdf.js | 4.2.1 / 1.4.1 / 0.14.0 |
| Icons | lucide-react | ^0.294.0 |
| Testing | Pest + pest-plugin-laravel | ^4.3 / ^4.0 |
| Code style | Laravel Pint | — |
| Dev server | Laravel Herd | local |
| Image compression | compressImage.js (custom) | — |

**Tailwind custom theme:**
- `primary`: `#1A2A4C` navy (50–900 scale)
- `accent`: `#FFD166` gold (50–900 scale)
- Fonts: Roboto/Open Sans (body), Montserrat/Poppins (headings)

---

## 4. Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Browser (SPA)                         │
│   React 18 + React Router (26 routes) + Zustand         │
│   TailwindCSS | Leaflet | i18next | jsPDF | Vite build   │
└─────────────────────────┬───────────────────────────────┘
                          │  HTTPS JSON API (/api/*)
┌─────────────────────────▼───────────────────────────────┐
│                Laravel 12 API Server                     │
│  routes/api.php → Middleware → Controllers → Services    │
│  Eloquent Models → MySQL Database                        │
│  Sanctum Auth | File storage (public disk)               │
└─────────────────────────────────────────────────────────┘
```

**Pattern:** Monolithic SPA-in-Laravel
- `routes/web.php` serves a single Blade view (`app`) with the Vite-built React bundle for ALL routes (`/{any?}`)
- React Router handles all client-side navigation
- All data access via `routes/api.php` JSON endpoints
- No separate frontend subdirectory at runtime — Vite dev server proxies to Laravel in development
- `resources/js/lib/api.js` is the single HTTP gateway — wraps fetch with Bearer token + auto-redirect to `/login` on 401

### Data flow
```
User action → React component → lib/api.js (Bearer token) →
  Laravel Controller
    → ManagerService (side-effects: logging, event tracking)
        → Core Service (business logic: DB transactions)
            → Eloquent Model → MySQL
    → JSON response → React state update → re-render
```

**Service tiers (as of April 2026):**
- **Core Services** (`app/Services/`) — atomic business logic wrapped in `DB::transaction()`
- **Manager Services** (`app/Services/Managers/`) — application layer above core services; handle cross-cutting concerns: activity logging, state-before/after capture. Non-blocking (all calls wrapped in `try/catch`).
- **ActivityLogger** (`app/Services/ActivityLogger.php`) — fire-and-forget log dispatcher; writes to `storage/logs/activity.log` via the `activity` daily channel (30-day rotation)

---

## 5. Authentication

### Flow
```
POST /api/login
  → Validates username + password (AdminController@login)
  → Checks: is_suspended, plan_expires_at, status
  → Creates Sanctum personal access token
  → Returns: { token, user: { id, name, role, office_name, ... } }
  → Frontend: stores token in localStorage['auth-token']
  → All requests: Authorization: Bearer {token}
  → Laravel guard: auth:sanctum (admins guard)

POST /api/logout
  → Deletes current Sanctum token
  → Invalidates session
  → Frontend: clears localStorage, redirects to /login
```

### Auth store (`lib/auth.js` — Zustand `useAuthStore`)
| State | Type | Description |
|---|---|---|
| `user` | object\|null | Authenticated admin data |
| `isLoading` | boolean | Auth check in progress |
| `isHydrated` | boolean | Store has been initialized from localStorage |

**Methods:** `hydrate()`, `login(email, password)`, `logout()`, `updateSettings(data)`, `checkAuth()`

### Account blocking conditions
1. `is_suspended = true` → "Account suspended"
2. `plan_expires_at < now` → "Plan expired"
3. `status = inactive` → "Account inactive"

### Admin model computed methods
```php
isPlanExpired(): bool  // plan_expires_at < now
daysRemaining(): int   // max(0, diff in days from now to plan_expires_at)
```

---

## 6. Middleware Stack

| Middleware | Class | Effect |
|---|---|---|
| `auth:sanctum` | Sanctum | Requires valid Bearer token; 401 if missing |
| `role:super_admin` | `RoleMiddleware` | Requires `user->role === 'super_admin'`; 403 otherwise |
| `super_admin_readonly` | `SuperAdminReadOnly` | Blocks all non-GET requests for super_admin; 403 |
| `throttle:login` | Laravel RateLimiter | 5 requests/minute per IP on login route |
| `throttle:api` | Laravel RateLimiter | 120 requests/minute per user on authenticated API |

**Ordering note:** On admin management routes, `role:super_admin` is applied BEFORE `super_admin_readonly`, so the super admin CAN create/suspend/activate admins (those routes use `role:super_admin` middleware, not the readonly guard).

---

## 7. Feature Modules

### 7.1 Listings

**Model:** `Listing` | **Table:** `listings` | **Controller:** `ListingController`

**Types** (from `listing_types` table, configurable): House, Villa, Building, Apartment, Land — plus any custom type created by super_admin. `is_subunit = true` marks a type as a sub-listing (e.g., Apartment inside a Building).

**Listing hierarchy:**
```
Building (top-level listing, type='Building')
  └── Apartment (sub-listing, building_id + parent_listing_id)
      └── Contract (sale or rent)
```

**Status values:**
- `listing_status = available` — active listing (shown in main feed)
- `listing_status = archived` — sold (hidden from main feed, shown in Archive/Sold)
- `listing_status = rented` — rented (hidden from main feed, shown in Archive)

**Strict project isolation:** Listings with `project_id IS NOT NULL` are **excluded** from the main `/api/listings` feed unless `?project_id=X` filter is passed. This is enforced in `ListingController@index`.

**Key fields:** `title`, `type`, `status` (Sale/Rent), `listing_status`, `price`, `area`, `bedrooms`, `bathrooms`, `floors`, `year_built`, `facing`, `city`, `lat`, `lng`, `images` (JSON array), `building_id`, `parent_listing_id`, `project_id`, `owner_id`, `seller_owner_id`, `admin_id`

**Image upload flow:**
1. Client selects image → `compressImage.js` compresses (max 1920×1920, quality 0.82, strips metadata)
2. `POST /api/upload` → stored in `public/storage/listings/` → returns URL
3. URL stored in `images[]` JSON on listing

**Filters available:** `type`, `status`, `listing_status`, `city`, `min_price`, `max_price`, `bedrooms`, `bathrooms`, `min_area`, `max_area`, `facing`, `search` (title/owner_name), `owner_id`, `building_id`, `parent_listing_id`, `project_id`

**Pagination:** Infinite scroll via `useInfiniteScroll` hook + `InfiniteScrollSentinel` component

---

### 7.2 Buildings

**Model:** `Building` | **Table:** `buildings` | **Controller:** `BuildingController`

Physical building containers. Distinct from a "Building" listing type — a `Building` record in the `buildings` table holds the physical structure; apartment `Listing` records reference it via `building_id`.

**Key behaviors:**
- `addListing` — creates an apartment listing inside the building; auto-inherits `lat`, `lng`, `project_id` from parent building
- Deletion blocked if building has active listings
- `BuildingSalesHistory` record created when building is archived
- Admin sees own buildings OR buildings that contain their listings
- Super admin sees all

**Key fields:** `name`, `city`, `lat`, `lng`, `total_floors`, `year_built`, `area_number`, `owner_name`, `owner_phone`, `images` (JSON), `status`, `priority`, `project_id`, `admin_id`

---

### 7.3 Projects

**Model:** `Project` | **Table:** `projects` | **Controller:** `ProjectController`

Residential development projects. Each project wraps buildings and standalone listings.

**Relationships:**
- `hasMany Listing` (via `project_id` on `listings`)
- `hasMany Building` (via `project_id` on `buildings`, ordered by `priority DESC, id DESC`)
- `belongsToMany Owner` (via `project_owners` pivot)
- `belongsTo Admin`

**Project detail page tabs:** Overview | Buildings | Listings | Owners | Archive | Contracts

**Owner sync behavior:** Owner IDs are synced into the `project_owners` pivot at **write-time only** (not on GET). Triggers:
- `ProjectController@assignListing` — syncs listing's `owner_id` + `seller_owner_id` when a listing is assigned to a project
- `ListingController@store` — syncs `owner_id` when a new listing is created with a `project_id`
- `ListingController@update` — syncs both owner parties when a listing is archived/rented within a project
- `ContractController@store` — syncs both contract parties when a contract is created for a project listing

**Listing count:** `listings_count` on projects excludes building apartment sub-listings (`building_id IS NOT NULL` or `parent_listing_id IS NOT NULL`) — counts top-level project listings only.

**Key fields:** `name`, `description`, `lat`, `lng`, `images`, `developer_name`, `city`, `country`, `status`, `admin_id`

**Access:** Admin sees own projects + projects containing their listings. Super admin sees all.

---

### 7.4 Contracts

**Model:** `Contract` + `LandContract` + `FinanceContract` + `RentContract`
**Table:** `contracts` (+ sub-tables)
**Controllers:** `ContractController`, `LandContractController`, `FinanceContractController`
**Service:** `ContractService`

**Four contract types:**

| Type | Sub-model | Extra fields |
|---|---|---|
| Sale | — | `sale_price`, `seller_name`, `buyer_name` |
| Rent | `RentContract` | monthly_rent, start/end dates, deposit, payment_method |
| Land | `LandContract` | land_number, block_number, land_area, land_type |
| Finance | `FinanceContract` | total_price, down_payment, installments, payment_schedule, receipt_data |

**Contract numbering:** `CNT-YYYY-NNNNN` — sequential per admin, resets per calendar year. Generated server-side in `ContractController@store`. Preview via `GET /api/contracts/next-number`.

**Status transitions (via `ContractService@createContract`):**

| Contract type | Listing update | Owner update |
|---|---|---|
| Sale | `listing_status = archived` | `owner_id = buyer`, `seller_owner_id = original_owner` |
| Rent | `listing_status = rented` | `seller_owner_id = tenant` |

**Additional `ContractService` behaviors:**
- Wraps all operations in `DB::transaction()`
- Creates `ListingSalesHistory` record on every sale/rent
- Syncs both parties (seller + buyer) to `project_owners` if listing belongs to a project
- If all apartments in a building are `archived` or `rented`, the building itself is automatically archived

**PDF output:** A4 printable via `SaleContractPaper`, `RentContractPaper` components; jsPDF + html2canvas. Supports all 5 languages.

**`is_hidden`:** Soft-hide flag. `POST /api/contracts/{id}/hide` — hides from normal view without deleting.

---

### 7.5 Owners

**Model:** `Owner` | **Table:** `owners` | **Controller:** `OwnerController`

Property owners with full profile. An owner plays **two roles** simultaneously:

| Role | Field | Description |
|---|---|---|
| Seller / current owner | `listing.owner_id` | Who currently owns the property |
| Original seller (after sale) | `listing.seller_owner_id` | Previous owner after transfer |
| Contract seller | `contract.owner_id` | Seller party on the contract |
| Contract buyer | `contract.buyer_owner_id` | Buyer party on the contract |

**Key fields:** `name`, `phone`, `phone2`, `default_phone`, `email`, `address`, `notes`, `type`, `admin_id`

**`OwnerDetailPage` sections:**
- Profile card (name, phones, type, notes)
- Active listings (as owner)
- Contracts as seller (`contracts.owner_id`)
- Contracts as buyer (`contracts.buyer_owner_id`)
- Linked projects (via `project_owners` pivot)

**Components:** `OwnerListingsPanel`, `OwnerContractsPanel`, `OwnerArchivePanel`, `OwnerSearchSelect`, `OwnerSelectionModal`

**Validation:** Phone must be unique per admin. `default_phone` auto-set on create.

**Project linking:** `POST /api/owners/{id}/link-project` / `DELETE /api/owners/{id}/unlink-project/{projectId}`

---

### 7.6 Map

**Controller:** `MapController` | **Route:** `GET /api/map/listings`
**Libraries:** Leaflet 1.9.4 + React-Leaflet 4.2.1 + react-leaflet-cluster 2.1.0

- Tile: OpenStreetMap
- Returns all listings with `lat IS NOT NULL AND lng IS NOT NULL` and `listing_status = available`
- Marker clustering for dense areas
- Popup on click: full property card details (type, price, area, owner, status)
- Admin: own listings only. Super admin: all listings.

---

### 7.7 Archive / Sold / Rented

**Pages:** `ArchivePage`, `SoldPage`

**ArchivePage** shows archived (`listing_status = archived`) and rented (`listing_status = rented`) listings.
**Dual perspective:** By listing OR by owner (e.g., all properties an owner has sold/rented).

**Components:** `ArchivePropertyCard`, `OwnerArchivePanel`

**ProjectArchiveTab** — shows archive within a project's detail page.

---

### 7.8 Favorites

**Model:** `Favorite` | **Table:** `favorites`
**Controller:** `FavoriteController`

- Per-admin scoped favorites (backend API still functional)
- `GET /api/favorites` — admin gets flat array of listing IDs; super_admin gets grouped `{ admin_id: [ids] }`
- `POST /api/favorites/{listingId}` — toggles: adds if not present, removes if present
- **Heart icon rules:**
  - Shown for regular admin only (`user.role !== 'super_admin'`)
  - Hidden on Building-type listings (buildings have no direct favorite — only their sub-listings do)
  - Shown on all non-Building listings in `PropertyCard` and `PropertyListItem`
  - Shown on apartment/sub-unit listings inside the building modal in `ListingsPage`
  - Super admin never sees the heart icon anywhere
- Favorites page (`/favorites`) still accessible for historical data retrieval

---

### 7.9 Admin Management

**Controller:** `AdminController` | **Accessible by:** super_admin only

**Account plans:**

| Plan | Duration |
|---|---|
| `trial` | 10 days from creation |
| `yearly` | 1 year from `plan_started_at` |

**Actions:**
- `POST /api/admins` — creates admin with `admin_number` (auto-incremented)
- `POST /api/admins/{id}/suspend` — sets `is_suspended=true, status=suspended`; cannot suspend another super_admin
- `POST /api/admins/{id}/activate` — reactivates suspended admin
- `POST /api/admins/{id}/upgrade` — upgrades plan

**Index response includes:** `is_expired`, `days_remaining` (computed)

---

### 7.10 Listing Types

**Model:** `ListingType` | **Table:** `listing_types`
**Controller:** `ListingTypeController`

- Configurable property categories managed by super_admin
- `is_subunit = true` → sub-listing type (apartment, studio) shown only inside buildings
- `allowed_fields` (JSON array) — which fields apply to this type (controls form rendering)
- `slug` — unique identifier (auto-deduplicated on create)
- `sort_order` — display ordering
- Admin sees `is_active = true` only. Super admin sees all.
- Soft-deactivation: if type has linked listings, `destroy` sets `is_active=false` instead of hard deleting.

---

### 7.11 Settings

**Route:** `POST /api/me/settings` | **Controller:** `AuthController@updateSettings`

Admin-updatable fields: `name`, `office_name`, `phone_1`, `phone_2`, `manager_name`, `address`, `office_logo`, `default_language`, `default_contract_language`

`office_logo` is uploaded as a file and stored on the public disk.

---

### 7.12 Languages

**Model:** `Language` | **Table:** `languages`
**Controller:** `LanguageController`

- Stores supported languages with `code`, `direction` (ltr/rtl), `is_active`, `is_default`
- Setting a language as default automatically unsets all others
- Deleting the default language is blocked

---

### 7.13 File Upload

**Controller:** `UploadController`
**Routes:** `POST /api/upload`, `DELETE /api/upload`

- Validates: MIME types (jpeg, png, gif, webp), max 20 MB
- Stores in `listings/` on public disk
- Returns public URL
- Destroy: takes URL, resolves to local path, deletes file

---

### 7.14 Health Check

**Route:** `GET /api/health` (public — no auth required)

Returns JSON with:
- DB connectivity status
- Presence check for all critical tables
- Presence check for all critical columns

Use this endpoint for uptime monitoring.

---

### 7.15 Client Contracts

**Pages:** `ClientContractsPage`, `ClientContractDetailPage`, `ClientContractsA4Page`
**Component:** `ClientContractsA4`, `ClientContractDetail`, `ClientContractsList`
**Routes:**
- `/clients/:id/contracts`
- `/clients/:id/contracts/:contractId`
- `/clients/:id/contracts/a4`

Printable contract views formatted for handing to clients. Supports RTL rendering for Arabic/Kurdish.

---

### 7.16 Financial Receipt

**Component:** `FinancialReceiptA5`

A5-format printable financial receipt. Used within Finance contracts (`FinanceContract.receipt_data` stores the receipt JSON payload).

---

## 8. Services Layer

> **Three-tier service architecture (added April 2026):**
> - **Core Services** (`app/Services/`) — unchanged business logic
> - **Manager Services** (`app/Services/Managers/`) — application layer; logging + side-effect tracking
> - **ActivityLogger** (`app/Services/ActivityLogger.php`) — centralized event log dispatcher

### `ActivityLogger` (`app/Services/ActivityLogger.php`) *(NEW)*

Fire-and-forget logging service. All calls are wrapped in `try/catch` — logging can never break an API response. Registered as a singleton in `AppServiceProvider`.

**Log channel:** `activity` (daily driver → `storage/logs/activity.log`, 30-day retention)

```
contractCreated($adminId, $contractId, $context)
contractUpdated($adminId, $contractId, $context)
contractDeleted($adminId, $contractId, $context)
contractHidden($adminId, $contractId, $context)
listingCreated($adminId, $listingId, $context)
listingUpdated($adminId, $listingId, $context)
listingDeleted($adminId, $listingId, $context)
listingStatusChanged($listingId, $oldStatus, $newStatus, $context)
buildingAutoArchived($buildingListingId, $context)
buildingCreated($adminId, $buildingId, $context)          ← NEW (Session 2)
buildingUpdated($adminId, $buildingId, $context)          ← NEW (Session 2)
buildingDeleted($adminId, $buildingId, $context)          ← NEW (Session 2)
ownerCreated($adminId, $ownerId, $context)
ownerUpdated($adminId, $ownerId, $context)
ownerDeleted($adminId, $ownerId, $context)
ownerLinkedToProject($ownerId, $projectId, $context)
ownershipTransferred($listingId, $fromOwnerId, $toOwnerId, $context)
loginSucceeded($adminId, $email, $context)                ← NEW (Session 2)
loginFailed($email, $context)                             ← NEW (Session 2)
loggedOut($adminId, $context)                             ← NEW (Session 2)
log(string $event, array $context)   ← public base method
```

---

### `ContractManagerService` (`app/Services/Managers/ContractManagerService.php`) *(NEW)*

Application layer wrapping `ContractService`. Delegates all business logic; adds side-effect tracking and logging. Registered as a singleton; injected into `ContractController` constructor alongside `ContractService`.

```
createContract(array $data)
  ├── Captures listing state before ContractService call (for status-change detection)
  ├── Delegates to ContractService@createContract
  ├── Detects listing status change → logs listingStatusChanged
  ├── Detects ownership transfer → logs ownershipTransferred
  ├── Detects building auto-archive → logs buildingAutoArchived
  └── Logs contractCreated

updateContract(int $id, array $data)
  └── Delegates → logs contractUpdated

deleteContract(int $adminId, int $contractId)    ← log-only (controller handles deletion)
  └── Logs contractDeleted

hideContract(int $adminId, int $contractId)      ← log-only
  └── Logs contractHidden

logCreated(int $adminId, Contract $contract)     ← NEW (Session 3) — log without creating
logUpdated(int $adminId, Contract $contract)     ← NEW (Session 3) — log without updating

getService(): ContractService
```

---

### `ListingManagerService` (`app/Services/Managers/ListingManagerService.php`) *(NEW)*

Wraps `ListingService` with activity logging. Registered as a singleton. Injected into `ListingController` constructor (Session 3).

```
createListing(array $data)              → delegates → logs listingCreated
updateListing(int $adminId, int $listingId, array $changes)
                                        → logs listingUpdated
deleteListing(int $adminId, int $listingId)
                                        → logs listingDeleted
archiveListing(int $listingId)          → delegates → logs listingStatusChanged
logStatusChanged(int $listingId, ...)   ← NEW (Session 3) — log status change without updating
getService(): ListingService
```

---

### `OwnerManagerService` (`app/Services/Managers/OwnerManagerService.php`) *(NEW)*

Logging observer for owner operations (no underlying service — owners are managed directly via Eloquent). Registered as a singleton. Injected into `OwnerController` constructor (Session 3).

```
logCreated(int $adminId, Owner $owner)
logUpdated(int $adminId, Owner $owner, array $changes)
logDeleted(int $adminId, int $ownerId)
logLinkedToProject(int $ownerId, int $projectId)
```

---

### `ProjectManagerService` (`app/Services/Managers/ProjectManagerService.php`) *(NEW — Session 2)*

Application layer for project operations. Registered as a singleton; injected into `ProjectController` constructor.

```
syncProjectOwners(Project $project): array
  ├── Collects owner IDs from: direct listings, building apartments, contracts
  ├── Compares against existing project_owners pivot
  ├── Attaches only NEW owner IDs (non-destructive)
  └── Logs 'project.owners_auto_synced' with newly attached count
  ⚠ Called from write endpoints only (Session 3 — no longer called from GET)

logCreated(int $adminId, Project $project)
logUpdated(int $adminId, Project $project)
logDeleted(int $adminId, Project $project)
```

---

### `ContractService` (`app/Services/ContractService.php`)

```
createContract(array $data)
  ├── DB::transaction
  ├── Create Contract record
  ├── Create sub-record: LandContract | FinanceContract | RentContract (if details present)
  ├── On rent:
  │     listing_status = 'rented'
  │     listing.seller_owner_id = tenant owner
  │     Create ListingSalesHistory (transaction_type = 'rent')
  ├── On sale:
  │     listing_status = 'archived'
  │     listing.seller_owner_id = original owner_id
  │     listing.owner_id = buyer_owner_id
  │     Create ListingSalesHistory (transaction_type = 'sale')
  ├── Sync both parties to project_owners (if listing.project_id)
  └── If all sibling apartments are archived/rented → archive parent building

updateContract($id, array $data)
  ├── DB::transaction
  ├── Update Contract
  ├── updateOrCreate sub-record
  └── On finance_details update → contract.status = 'finished'

private mapLandDetails(array): array
private mapFinanceDetails(array): array
private mapRentDetails(array): array
```

### `ListingService` (`app/Services/ListingService.php`)

```
createListing(array $data)     — DB transaction, creates Listing
archiveListing($id)            — sets listing_status = 'archived'
searchListings(array $filters) — filter: min_price, max_price, type
```

---

## 9. Database Schema

### `admins`
```
id, admin_number, name, email, password (hashed), role (admin|super_admin),
status, is_suspended, account_plan (trial|yearly),
plan_started_at, plan_expires_at,
office_name, phone_1, phone_2, manager_name, address, office_logo,
languages (JSON array), contract_languages (JSON array),
default_language, default_contract_language,
created_at, updated_at
```

### `listings`
```
id, admin_id (FK→admins), owner_id (FK→owners), seller_owner_id (FK→owners),
building_id (FK→buildings), parent_listing_id (FK→listings),
project_id (FK→projects), listing_type_id (FK→listing_types),
title, description, type, status (Sale|Rent),
listing_status (available|archived|rented),
price, area, bedrooms, bathrooms, rooms, floors,
year_built, facing, unit_number,
city, country, district, full_address, area_number,
lat, lng, images (JSON),
balcony (bool), furnished (bool),
owner_name, owner_phone,
created_at, updated_at
```

### `buildings`
```
id, admin_id (FK→admins), project_id (FK→projects),
name, owner_name, owner_phone, description,
city, country, district, full_address, area_number,
total_floors, year_built, lat, lng,
images (JSON), status, priority,
created_at, updated_at
```

### `owners`
```
id, admin_id (FK→admins),
name, phone, phone2, default_phone,
email, address, notes, type,
created_at, updated_at
```

### `projects`
```
id, admin_id (FK→admins),
name, description, lat, lng,
images (JSON), developer_name,
city, country, status,
created_at, updated_at
```

### `project_owners` (pivot)
```
project_id (FK→projects), owner_id (FK→owners)
```

### `contracts`
```
id, admin_id (FK→admins),
owner_id (FK→owners, seller), buyer_owner_id (FK→owners, buyer),
listing_id (FK→listings),
contract_number, contract_date, sale_price,
status, language, contract_type (sale|rent|land|finance),
seller_name, seller_phone, buyer_name, buyer_phone,
is_hidden (bool),
created_at, updated_at
```

### `rent_contracts`
```
id, contract_id (FK→contracts),
rent_type, monthly_rent, rent_currency,
rent_start_date, rent_end_date, rent_duration_months,
deposit_amount, payment_method, contract_data (JSON),
created_at, updated_at
```

### `land_contracts`
```
id, contract_id (FK→contracts),
land_number, block_number, land_area, land_type,
other_details, contract_data (JSON),
created_at, updated_at
```

### `finance_contracts`
```
id, contract_id (FK→contracts),
total_price, down_payment, remaining_balance,
installment_count, installment_amount,
payment_frequency, payment_schedule (JSON),
receipt_data (JSON),
created_at, updated_at
```

### `listing_sales_history`
```
id, listing_id (FK→listings),
owner_name, owner_phone, sold_price, sold_date,
contract_number, transaction_type (sale|rent),
created_at, updated_at
```

### `building_sales_history`
```
id, building_id (FK→buildings),
owner_name, owner_phone, sold_price, sold_date,
created_at, updated_at
```

### `listing_types`
```
id, name, slug (unique), category, icon,
allowed_fields (JSON), sort_order,
is_active (bool), is_subunit (bool), parent_type_slug,
created_at, updated_at
```

### `favorites`
```
id, admin_id (FK→admins), listing_id (FK→listings),
created_at, updated_at
```

### `languages`
```
id, name, code, direction (ltr|rtl),
is_active (bool), is_default (bool), translations (JSON),
created_at, updated_at
```

### `permissions` (deprecated)
```
id, name, slug, category, description,
created_at, updated_at
```

### `users` (legacy — unused for auth)
```
id, name, email, password, role, permissions (JSON),
system_language, contract_language, user_number,
created_at, updated_at
```

### Infrastructure tables
```
personal_access_tokens  — Sanctum tokens
cache                   — Laravel cache
jobs                    — queue jobs
sessions                — web sessions
```

---

## 10. Migration History

Migrations listed in chronological order (55 total):

```
0001_01_01_000000  create_users_table
0001_01_01_000001  create_cache_table
0001_01_01_000002  create_jobs_table
2026_02_27_114146  create_personal_access_tokens_table
2026_02_27_124110  add_roles_and_permissions_to_users_table
2026_02_27_130000  create_admins_table
2026_02_27_130001  create_permissions_table
2026_02_27_130002  create_languages_table
2026_02_27_130003  create_clients_table
2026_02_27_130004  create_listings_table
2026_02_27_130005  create_contracts_table
2026_02_27_130006  create_land_contracts_table
2026_02_27_130007  create_finance_contracts_table
2026_02_28_125536  add_location_fields_to_listings_table
2026_03_01_000001  add_indexes_and_language_to_tables
2026_03_01_020000  update_finance_contracts_add_receipt_data
2026_03_01_092651  fix_contracts_table_constraints
2026_03_02_000001  add_account_plan_fields_to_admins_table
2026_03_02_012730  add_apartments_to_listings_table
2026_03_02_012740  add_apartments_to_listings_table (v2)
2026_03_02_140000  create_listing_sales_history_table
2026_03_02_200000  create_buildings_table
2026_03_02_200001  add_building_id_to_listings_table
2026_03_02_210000  add_parent_listing_id_to_listings_table
2026_03_02_213124  add_is_hidden_to_contracts_table
2026_03_02_222545  add_is_hidden_to_contracts_table (fix)
2026_03_04_100000  create_rent_contracts_table
2026_03_04_160538  add_apartment_fields_to_listings_table
2026_03_04_160745  add_owner_fields_to_buildings_table
2026_03_10_101112  add_office_details_to_users_table
2026_03_10_104500  fix_office_details_table
2026_03_10_181952  add_contract_data_to_land_contracts
2026_03_17_140000  create_building_sales_history_table
2026_03_17_140001  add_status_to_buildings_table
2026_03_17_150000  add_contract_fields_to_listing_sales_history_table
2026_03_17_160000  create_favorites_table
2026_03_21_000001  redesign_admin_language_permissions
2026_03_26_000002  add_contract_language_columns_to_admins
2026_03_28_000001  create_projects_table
2026_03_28_000002  add_project_id_to_listings_table
2026_03_28_100000  add_project_id_priority_to_buildings_table
2026_03_29_173401  create_listing_types_table
2026_03_29_173413  add_listing_type_id_to_listings_table
2026_03_30_072455  add_is_subunit_to_listing_types_table
2026_03_30_120000  add_buyer_owner_id_to_contracts
2026_04_01_000001  create_owners_table
2026_04_01_000002  add_owner_id_to_listings_table
2026_04_02_000001  add_owner_id_to_contracts_table
2026_04_02_000002  add_phone2_default_phone_to_owners_table
2026_04_02_000003  remove_client_system
2026_04_03_000001  add_seller_owner_id_to_listings_table
2026_04_05_000001  add_type_to_owners_table
2026_04_05_114151  alter_listings_price_default
2026_04_09_000001  fix_negative_values_in_listings_table
2026_04_11_000001  make_contract_number_unique_per_admin
2026_04_11_000002  renumber_contracts_per_admin
2026_05_01_000001  create_project_owners_table
```

---

## 11. API Routes

All routes prefixed `/api`. Auth: Sanctum Bearer token unless marked Public.

### Auth
| Method | Route | Handler | Auth |
|---|---|---|---|
| POST | `/login` | AuthController@login | Public (`throttle:login`) |
| GET | `/health` | — | Public |
| POST | `/logout` | AuthController@logout | ✓ |
| GET | `/me` | AuthController@me | ✓ |
| POST | `/me/settings` | AuthController@updateSettings | ✓ |

### Admins (super_admin only)
| Method | Route | Handler |
|---|---|---|
| GET | `/admins` | AdminController@index |
| POST | `/admins` | AdminController@store |
| GET | `/admins/{id}` | AdminController@show |
| PUT | `/admins/{id}` | AdminController@update |
| DELETE | `/admins/{id}` | AdminController@destroy |
| POST | `/admins/{id}/suspend` | AdminController@suspend |
| POST | `/admins/{id}/activate` | AdminController@activate |
| POST | `/admins/{id}/upgrade` | AdminController@upgrade |

### Listings
| Method | Route | Handler | Write guard |
|---|---|---|---|
| GET | `/listings` | ListingController@index | — |
| POST | `/listings` | ListingController@store | super_admin_readonly |
| GET | `/listings/{id}` | ListingController@show | — |
| PUT | `/listings/{id}` | ListingController@update | super_admin_readonly |
| DELETE | `/listings/{id}` | ListingController@destroy | super_admin_readonly |
| GET | `/listings/{id}/apartments` | ListingController@getApartments | — |
| POST | `/listings/{id}/apartments` | ListingController@addApartment | super_admin_readonly |
| DELETE | `/listings/{id}/apartments/{aptId}` | ListingController@removeApartment | super_admin_readonly |

### Buildings
| Method | Route | Handler | Write guard |
|---|---|---|---|
| GET | `/buildings` | BuildingController@index | — |
| POST | `/buildings` | BuildingController@store | super_admin_readonly |
| GET | `/buildings/{id}` | BuildingController@show | — |
| PUT | `/buildings/{id}` | BuildingController@update | super_admin_readonly |
| DELETE | `/buildings/{id}` | BuildingController@destroy | super_admin_readonly |
| POST | `/buildings/{id}/listings` | BuildingController@addListing | super_admin_readonly |

### Contracts
| Method | Route | Handler | Write guard |
|---|---|---|---|
| GET | `/contracts/summary` | ContractController@summary | — |
| GET | `/contracts/next-number` | ContractController@nextNumber | — |
| GET | `/contracts` | ContractController@index | — |
| POST | `/contracts` | ContractController@store | super_admin_readonly |
| GET | `/contracts/{id}` | ContractController@show | — |
| PUT | `/contracts/{id}` | ContractController@update | super_admin_readonly |
| POST | `/contracts/{id}/hide` | ContractController@hide | super_admin_readonly |
| DELETE | `/contracts/{id}` | ContractController@destroy | super_admin_readonly |

### Land Contracts
| Method | Route | Write guard |
|---|---|---|
| GET/POST | `/land-contracts` | POST: super_admin_readonly |
| GET/PUT/DELETE | `/land-contracts/{id}` | PUT/DELETE: super_admin_readonly |

### Finance Contracts
| Method | Route | Write guard |
|---|---|---|
| GET/POST | `/finance-contracts` | POST: super_admin_readonly |
| GET/PUT/DELETE | `/finance-contracts/{id}` | PUT/DELETE: super_admin_readonly |

### Owners
| Method | Route | Handler | Write guard |
|---|---|---|---|
| GET | `/owners/filter-options` | OwnerController@filterOptions | — |
| GET | `/owners` | OwnerController@index | — |
| POST | `/owners` | OwnerController@store | super_admin_readonly |
| GET | `/owners/{id}` | OwnerController@show | — |
| PUT | `/owners/{id}` | OwnerController@update | super_admin_readonly |
| DELETE | `/owners/{id}` | OwnerController@destroy | super_admin_readonly |
| POST | `/owners/{id}/link-project` | OwnerController@linkToProject | super_admin_readonly |
| DELETE | `/owners/{id}/unlink-project/{pid}` | OwnerController@unlinkFromProject | super_admin_readonly |

### Projects
| Method | Route | Handler | Write guard |
|---|---|---|---|
| GET | `/projects` | ProjectController@index | — |
| POST | `/projects` | ProjectController@store | super_admin_readonly |
| GET | `/projects/{id}` | ProjectController@show | — |
| PUT | `/projects/{id}` | ProjectController@update | super_admin_readonly |
| DELETE | `/projects/{id}` | ProjectController@destroy | super_admin_readonly |
| POST | `/projects/{id}/listings/{lid}` | ProjectController@assignListing | super_admin_readonly |
| DELETE | `/projects/{id}/listings/{lid}` | ProjectController@removeListing | super_admin_readonly |
| POST | `/projects/{id}/owners/{oid}` | ProjectController@attachOwner | super_admin_readonly |
| DELETE | `/projects/{id}/owners/{oid}` | ProjectController@detachOwner | super_admin_readonly |
| GET | `/projects/{id}/buildings` | ProjectController@listBuildings | — |
| POST | `/projects/{id}/buildings` | ProjectController@storeBuilding | super_admin_readonly |

### Other
| Method | Route | Description |
|---|---|---|
| GET | `/map/listings` | All available lat/lng listings for map |
| GET | `/favorites` | Admin: flat ID array; super_admin: grouped by admin_id |
| POST | `/favorites/{listingId}` | Toggle favorite |
| GET | `/listing-types` | List types (active only for admin) |
| POST | `/listing-types` | Create type (super_admin only) |
| PUT/DELETE | `/listing-types/{id}` | Update/delete type (super_admin only) |
| GET+CRUD | `/languages` | Language management |
| POST | `/upload` | Upload image → returns URL |
| DELETE | `/upload` | Delete image by URL |

---

## 12. Frontend Structure

### Routes (26 total)

| Path | Page Component | Notes |
|---|---|---|
| `/login` | `LoginPage` | Public |
| `/` | `HomePage` | Dashboard summary |
| `/dashboard` | `DashboardPage` | Charts and stats |
| `/listings` | `ListingsPage` | Main property grid |
| `/listings/sale/:id` | `SaleContractPage` | Sale contract form |
| `/listings/rent/:id` | `RentContractPage` | Rent contract form |
| `/projects` | `ProjectsPage` | Projects list |
| `/projects/:id` | `ProjectDetailPage` | Project detail (tabs) |
| `/projects/:id/buildings/:buildingId/listings` | `BuildingListingsPage` | Building apartments |
| `/owners` | `OwnersPage` | Owners list |
| `/owners/:id` | `OwnerDetailPage` | Owner profile + history |
| `/admins` | `AdminsPage` | Admin management table |
| `/map` | `MapPage` | Leaflet map view |
| `/archive` | `ArchivePage` | Archived/rented listings |
| `/trash` | `TrashPage` | Deleted/hidden records |
| `/sold` | `SoldPage` | Sold properties |
| `/favorites` | `FavoritesPage` | Favorited listings |
| `/contracts-archive` | `ContractsArchivePage` | Hidden contracts |
| `/settings` | `SettingsPage` | Office settings |
| `/settings/listing-types` | `ListingTypesPage` | Type management |
| `/super-admin/admins` | `SuperAdminPage` | Admin list (super_admin) |
| `/super-admin/admins/:adminId` | `SuperAdminDetailPage` | Admin detail (super_admin) |
| `/super-admin/admins/:adminId/contracts/:contractId` | `SuperAdminContractPage` | Contract view |
| `/clients/:id/contracts` | `ClientContractsPage` | Client contracts list |
| `/clients/:id/contracts/a4` | `ClientContractsA4Page` | A4 print view |
| `/clients/:id/contracts/:contractId` | `ClientContractDetailPage` | Contract detail |

### Components (27 total)

| Component | Role |
|---|---|
| `Sidebar` | Navigation sidebar with role-based menu items |
| `TopBar` | Header bar with language switcher, user info |
| `PropertyCard` | Grid view card — images, badges, action buttons |
| `PropertyListItem` | List view row — compact single-line property row |
| `DashboardView` | Dashboard stats, charts, summary widgets |
| `SaleContractPaper` | A4 sale contract printable layout |
| `RentContractPaper` | A4 rent contract printable layout |
| `FinancialReceiptA5` | A5 financial receipt layout |
| `ClientContractsA4` | A4 contract for client handout |
| `ClientContractDetail` | Contract detail view (client-facing) |
| `ClientContractsList` | List of contracts for a client |
| `ContractLogo` | Office logo component used in contract headers |
| `SaleContractModal` | Modal wrapper for sale contract form |
| `OwnerSearchSelect` | Searchable owner dropdown/select |
| `OwnerSelectionModal` | Modal for picking an owner |
| `OwnerListingsPanel` | Owner detail — listings tab |
| `OwnerContractsPanel` | Owner detail — contracts tab |
| `OwnerArchivePanel` | Owner detail — archive tab |
| `ProjectOwnersTab` | Project detail — owners tab |
| `ProjectArchiveTab` | Project detail — archive tab |
| `ProjectContractsTab` | Project detail — contracts tab |
| `ProjectFavoritesTab` | Project detail — favorites tab |
| `ArchivePropertyCard` | Card variant for archived properties |
| `InfiniteScrollSentinel` | Intersection observer trigger for infinite scroll |
| `Pagination` | Standard page-based pagination controls |
| `TypeSelect` | Listing type picker with color coding |
| `RTLUtils` | RTL layout helper utilities |

### Library files (`resources/js/lib/`)

| File | Purpose |
|---|---|
| `api.js` | Axios/fetch wrapper — base `/api`, Bearer auth, 401 auto-redirect |
| `auth.js` | Zustand `useAuthStore` — user state, login, logout, settings update |
| `data.js` | Zustand `useLanguageStore` — `t()`, `tForLang()`, `setLanguage()`, city list |
| `translationUtils.js` | `getTranslation()`, `flattenTranslations()`, `getAllKeys()`, `validateTranslations()` |

### Hooks (`resources/js/hooks/`)

| Hook | Description |
|---|---|
| `useInfiniteScroll` | IntersectionObserver — fires callback when sentinel element enters viewport |

### Utilities (`resources/js/utils/`)

| Utility | Description |
|---|---|
| `compressImage.js` | Client-side image compression: max 1920×1920, quality 0.82, strips EXIF metadata |
| `listingTypeColors.js` | Maps listing type name → hex color for UI badges and card borders |

---

## 13. i18n System

### Supported languages

| Code | Language | Direction | File |
|---|---|---|---|
| `badini` | Kurdish Badini | RTL | `ku-badini.json` |
| `ar` | Arabic | RTL | `ar.json` |
| `en` | English | LTR | `en.json` |
| `ku-sorani` | Kurdish Sorani | RTL | `ku-sorani.json` |
| `tr` | Turkish | LTR | `tr.json` |

- **Default language:** `badini` (loaded from `localStorage['language']`, fallback to `badini`)
- **RTL languages:** `badini`, `ar`, `ku-sorani` — sets `document.dir = 'rtl'` and `dir` attribute
- **Contract language** can differ from UI language (separate setting per admin)

### Translation lookup

All user-visible strings must use:
```js
const { t } = useLanguageStore()
t('property.forSale')          // → 'بۆ فرۆشتن'
t('property.forRent')          // → 'بۆ كرێ'
tForLang('en', 'property.forSale')  // → 'For Sale'
```

### Key naming convention
```
property.*      — property types, fields, labels
status.*        — listing/contract status values
actions.*       — button labels (edit, delete, save, etc.)
listings.*      — listings page labels
contracts.*     — contract page labels (ALL contract modal field labels localized in Session 10)
archive.*       — archive/sold page labels (status badges, SYSTEM label, View Sales button localized)
map.*           — map page labels
messages.*      — success/error messages
tooltips.*      — hover tooltip strings
```

### Recent localization updates (Session 10)

**Contract Modal (ContractDetailModal.jsx):**
- All 15+ field labels translated: chainNo, parcelNo, sectorName, district, projectName, salePrice, total, remaining
- Rent-specific fields: monthlyRent, deposit, duration, startDate, endDate
- 5 new badge translation keys: badgeHidden, badgeReceipt, badgeRent, badgeSale, badgeSaleReceipt
- All use `.toUpperCase()` for proper uppercase rendering in Kurdish

**Archive Pages (OwnerArchivePanel.jsx, ArchivePage.jsx):**
- RENTED/SOLD status badges: `t('status.rented').toUpperCase()` / `t('status.sold').toUpperCase()`
- "SYSTEM" label for system-added properties: `t('archive.systemAdded')`
- "View Sales" button: `t('archive.viewSales', { count })`
- All translations include Kurdish fallbacks
```

### Adding a new string
Add the key to **all 5 locale JSON files** in the same commit. Never hardcode UI strings in JSX.

---

## 14. Contract Viewer System

### Print & PDF Export Architecture

**FullScreenContractViewer (`resources/js/components/FullScreenContractViewer.jsx`)**

Provides a full-screen overlay for viewing, printing, and exporting contracts to PDF.

**Key mechanics:**
- Print portal: `createPortal()` injects all contract pages into `#fcv-print-root` in `document.body`
- Each page wrapped in `.fcv-page` with `page-break-after: always` for multi-page printing
- PRINT_CSS uses visibility trick: all content hidden on print, then only `#fcv-print-root` revealed
- **Print filtering (Session 9):** Added `.fcv-current` class to the currently viewed page; CSS rule hides all non-current pages during print (`@media print { .fcv-page:not(.fcv-current) { display: none } }`). This ensures only the active contract page prints, not all pages in the viewer.
- **PDF export:** iterates `.fcv-page` elements via html2canvas (ignores `display:none` CSS, so still exports all pages per iteration)

**Contracts array structure:**
```javascript
{
  label: "#CNT-2026-00001",
  content: <JSX element (SaleContractPaper | RentContractPaper | FinancialReceiptA5 with 2 A5 copies)>
}
```

**Finance receipt layout in viewer:**
- 297mm-tall container (full A4 height)
- Two A5 copies (210mm × 148.5mm each) stacked vertically
- Dashed cut-line separator with scissors icon and `contracts.cutHere` translation key
- Same layout used in:
  - `ContractsArchivePage.jsx` → `buildContractPages()`
  - `SaleContractPage.jsx` → `handlePrint()` (when activeStep === 2)
  - `OwnerContractsPanel.jsx`
  - `ProjectContractsTab.jsx`

**History of print bugs fixed:**
- Session 8: Replaced popup-based print in SaleContractPage with `openViewer()` call (popups blocked after async context)
- Session 9: Fixed finance receipt print in archive page — only the active page now prints, not all pages

**Session 7 feature (April 2026):** Global full-screen contract viewer enabling seamless navigation between multiple contracts (Sale, Rent, Land, Finance) with native browser print/PDF export.

### Architecture

**Store:** `resources/js/stores/contractViewerStore.js` (Zustand)
- State: `isOpen`, `contracts[]`, `currentIndex`
- Actions: `openViewer(contracts)`, `closeViewer()`, `next()`, `prev()`, `goTo(index)`

**Hook:** `resources/js/hooks/useContractViewer.js`
- Convenience: `{ openViewer, closeViewer } = useContractViewer()`

**Component:** `resources/js/components/FullScreenContractViewer.jsx`
- Global overlay rendered in `AppLayout.jsx`
- Fixed z-index 200000 (above all dialogs)
- Scaled A4 display (794×1123 px @ 96 dpi)
- Toolbar: prev/next navigation (with counter), PDF button, Print button, close button
- Print portal: `createPortal` into `document.body` (outside `#app` to avoid CSS interference)
- Keyboard: ← → / ↑ ↓ to navigate, Esc to close
- Auto-close on route change

### Integration Pattern

All contract-listing pages use the same pattern:

1. **Local `buildContractPages()` helper** — converts contract objects to pages array:
   ```javascript
   const buildContractPages = (contract, lang) => {
     const pages = []
     // Handle embedded PDF
     if (contract.contractPdf) {
       pages.push({
         content: <iframe src={contract.contractPdf} />
       })
     }
     // Handle sale/rent paper
     if (contract.type !== 'financial_receipt') {
       pages.push({
         content: contract.type === 'rent'
           ? <RentContractPaper contract={branded} lang={lang} />
           : <SaleContractPaper contract={branded} lang={lang} />
       })
     }
     // Handle finance receipt (customer + office copies with cut line)
     if (contract.financeContract || contract.type === 'financial_receipt') {
       pages.push({
         content: (
           <div style={{ width: '210mm' }}>
             <FinancialReceiptA5 contract={...} lang={lang} isCopy="customer" />
             <div style={{ borderBottom: '2px dashed #d1d5db' }}>
               ✂️ {tForLang(lang, 'contracts.cutHere')}
             </div>
             <FinancialReceiptA5 contract={...} lang={lang} isCopy="office" />
           </div>
         )
       })
     }
     return pages
   }
   ```

2. **Call from button**:
   ```jsx
   <button onClick={() => openViewer(buildContractPages(contract, lang))}>
     View
   </button>
   ```

### Supported Contract Types

| Type | Component | Pages |
|---|---|---|
| Sale (Land contract) | `SaleContractPaper` | 1 A4 |
| Rent | `RentContractPaper` | 1 A4 |
| PDF (embedded) | `<iframe>` | 1+ per file size |
| Finance | `FinancialReceiptA5` | 1 A4 (2× A5 half-pages + cut line) |

### Print & PDF Export

**Two separate buttons:**
- **PDF** (blue, Download icon) → `html2canvas` (scale: 2) + `jsPDF` (210×297mm A4) → downloads as `${label}.pdf`. Shows `isPdfLoading` spinner during generation.
- **Print** (green, Printer icon) → `window.print()` → browser print dialog

**CSS rules** (`resources/css/app.css`):
```css
@page {
  size: A4 portrait;
  margin: 0;
}

@media print {
  * { visibility: hidden; }
  #fcv-print-root,
  #fcv-print-root * {
    visibility: visible;
  }
  .fcv-page {
    page-break-after: always;
    break-after: page;
    page-break-inside: avoid;
    break-inside: avoid;
  }
}
```

### Notes Field (Both Contract Papers)

Both `SaleContractPaper` and `RentContractPaper` render the notes section as a styled box:
- Box: `bg-gray-50 border border-gray-300 rounded p-2.5`
- Content: `<pre>` with `whitespace-pre-wrap font-[inherit]` to preserve line breaks
- Color: red (`text-red-600`)
- **SaleContractPaper:** Always visible (no conditional); defaults to `'\n\n\n'` (4 empty lines); `textAlign: 'center'`
- **RentContractPaper:** Conditional (`{contract.notes && ...}`); original design preserved

### Font Scaling

**SaleContractPaper** (April 14, 2026):
- Base: `13pt` → `10pt`
- Headings: `18–20pt` → `14–16pt`
- Body: `13–14pt` → `10–11pt`
- Labels: `11–12pt` → `9–10pt`
- Details: `9.5–11.5pt` → `8–9.5pt`

Uniform ~23% reduction ensures all content fits on single A4 page without data loss. Proportions preserved (headings still large relative to body).

### Pages Using the Viewer

✅ **Migrated (Session 7):**
- `ContractsArchivePage` — multiple contracts, language selector, search/filter
- `OwnerContractsPanel` — embedded in Owner detail page
- `ProjectContractsTab` — embedded in Project detail page

**NOT integrated yet:**
- `SaleContractPage` (standalone single contract, uses old modal)
- `SuperAdminContractPage` (Finance only)
- `ProjectDetailPage` (Finance receipts only)

### Known Limitations

1. **Static contract list** — viewer receives pre-loaded contracts; fetching by ID not implemented (can add if needed)
2. **Single language per view** — all contracts display in chosen language; no per-contract language override
3. **No rotation** — assumes all contracts are portrait orientation

---

## 15. Development Workflow

### Quick start

```bash
git clone https://github.com/Mahrkrd/real-estate-managment.git
cd real-estate-managment

# Full setup (install + migrate + build)
composer setup

# Manual setup
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
npm install
npm run build

# Dev server (concurrent: serve + queue + vite)
composer dev
```

### Available composer scripts

| Command | Does |
|---|---|
| `composer setup` | Full install: deps → .env → key → migrate → npm build |
| `composer dev` | Concurrent: `artisan serve` + `queue:listen` + `npm run dev` |
| `composer test` | `config:clear` then `php artisan test` |

### Testing

```bash
php artisan test                          # All tests
php artisan test --testsuite=Feature      # Feature tests only
php artisan test --testsuite=Unit         # Unit tests only
php artisan test tests/Feature/SomeTest.php  # Specific file
php artisan test --coverage               # With coverage (needs Xdebug/PCOV)
```

**Test config (`phpunit.xml`):**
- `APP_ENV=testing`
- `DB_CONNECTION=sqlite`, `DB_DATABASE=:memory:` (fast isolated runs)
- `BCRYPT_ROUNDS=4` (fast password hashing)
- `CACHE_STORE=array`, `QUEUE_CONNECTION=sync`, `MAIL_MAILER=array`

**Test pattern:**
```php
it('admin can create a listing', function () {
    $admin = Admin::factory()->create();

    $this->actingAs($admin, 'admins')
         ->postJson('/api/listings', [
             'title' => 'Test Villa',
             'type'  => 'Villa',
             'status' => 'Sale',
             'price' => 150000,
         ])
         ->assertCreated()
         ->assertJsonPath('listing.title', 'Test Villa');
});
```

### Adding a new feature — checklist

```
1. [ ] Create migration:  php artisan make:migration
2. [ ] Update/create Eloquent Model (fillable, casts, relationships)
3. [ ] Create/update Controller (thin — delegate complex logic to Service)
4. [ ] Add route(s) in routes/api.php with correct middleware
5. [ ] Add Service if business logic is complex
6. [ ] Build frontend page/component in resources/js/
7. [ ] Add route in resources/js/app.jsx if new page
8. [ ] Add ALL i18n keys to all 5 locale JSON files
9. [ ] Write Pest Feature test(s) for new endpoint(s)
10. [ ] Run: php artisan test (must pass)
11. [ ] Run: npm run build (must succeed)
12. [ ] Run: ./vendor/bin/pint (fix PHP code style)
13. [ ] Commit with: feat: <description>
```

### Commit convention

```
feat:     new feature
fix:      bug fix
refactor: code restructure (no behavior change)
style:    formatting / UI only
test:     test additions or fixes
docs:     documentation only
chore:    dependency updates, config changes
```

---

## 16. Known Technical Debt

**Print system (Session 9 fix):**
- ✅ FIXED: Multi-page contracts viewer now filters to only print/export the active page
- Remaining: PDF export iterates each `.fcv-page` individually (by design); if user views page 2 and exports, PDF gets all pages sequentially

**UI/UX improvements (Session 10):**
- ✅ COMPLETED: Favorite heart icon removed from all listing views (PropertyCard, PropertyListItem, ListingsPage)
- Rationale: Simplifies UI for readonly super_admin mode; backend API remains functional for future re-enable

**Localization (Session 10):**
- ✅ COMPLETED: Contract modal fully translated to Kurdish (Badini) with 15+ field labels
- ✅ COMPLETED: Archive page status badges and labels translated to Kurdish
- Remaining: Full system audit for other untranslated hardcoded strings

**Bundle size warning:**
- Large JS chunk (1.7+ MB) due to jsPDF + html2canvas. Consider dynamic import or lazy-load for PDF feature.

**Super admin readonly middleware:**
- Blocks ALL non-GET requests. Admin management routes work only because `role:super_admin` middleware is applied before `super_admin_readonly` in route definition order.
- Consider: explicit allow-list per endpoint instead of blanket block.

**Contract numbering:**
- Sequential `CNT-YYYY-NNNNN` per admin, resets each year. If an admin deletes their last contract, next contract gets the same number. Consider: use database counter instead of auto-increment logic.

**Listing type soft-deletion:**
- If type has linked listings, `destroy()` sets `is_active=false` instead of hard delete. Orphaned records remain in database.
- Consider: clean up inactive types periodically.

**Project owner sync:**
- Only synced at write-time (POST/PUT), not on GET. If external data changes listing owners, project_owners pivot gets stale. Workaround: manual re-sync via UI button.

**Building auto-archive:**
- When all apartments in a building are archived/rented, building is auto-archived. Undo not possible — archived building cannot be unarchived via UI.

**Activity logging:**
- Fire-and-forget async. Logs are non-persistent if service crashes. Consider: add retry logic or use job queue.

**Rent contract fields:**
- Semi-structured: some data in separate columns (`monthly_rent`, `start_date`), some in JSON (`contract_data`). Inconsistent for queries.

**Locale file duplication:**
- `contracts.remainingAmount` key appears in all 5 locale JSON files. Schema not yet enforced — each translation added manually.

**Image URL handling:**
- Backend serves URLs as relative (`/storage/listings/...`). Front-end normalizes them. CORS issues possible for PDF export from external URLs.

**Building listing count:**
- `listings_count` query excludes apartment sub-listings. Confusing for UI — shows 0 apartments as "no apartments available" instead of "apartments not listed yet."

| Item | Priority | Notes |
|---|---|---|
| No E2E tests (Cypress/Playwright) | Medium | Only API-level Pest tests; no browser automation |
| ~~No rate limiting on API routes~~ | ~~Medium~~ | **RESOLVED (Session 2):** `throttle:login` (5/min) + `throttle:api` (120/min) applied |
| ~~Role-based permission UI incomplete~~ | ~~Medium~~ | **RESOLVED (Session 2):** `permissions` table, model, controller, and middleware deleted — dead code |
| Image storage is local disk only | Low | No S3/cloud storage — images lost on server wipe |
| No staging environment | Medium | Only local Herd + production |
| No email notifications | Low | Mail config exists (`mail.php`) but no templates or queued jobs |
| `users` table is legacy/unused | Low | Auth uses `admins` model; `User` model marked `@deprecated LEGACY MODEL` |
| ~~`PermissionMiddleware` is a no-op~~ | ~~Low~~ | **DELETED (Session 2):** File removed, was never registered in middleware aliases |
| ~~`PermissionController` is dead code~~ | ~~Low~~ | **DELETED (Session 2):** File removed, was not in any route |
| ~~`Permission` model is deprecated~~ | ~~Low~~ | **DELETED (Session 2):** File removed; `permissions` table kept for future use |
| `ListingService` is minimal | Low | Only 3 methods; most listing logic lives in controller |
| ~~No API versioning~~ | ~~Low~~ | **RESOLVED (Session 2):** `routes/api_v1.php` placeholder created; versioning strategy documented |
| FormRequest classes not injected | Low | Cannot inject due to camelCase→snake_case mapping in controllers. Each FormRequest has a docblock explaining why. Safe to adopt once field mapping is standardized. |
| ~~`GET /projects/{id}` has write side effect~~ | ~~Medium~~ | **RESOLVED (Session 3):** `syncProjectOwners()` removed from `ProjectController@show`. Sync now happens at write-time: `assignListing`, `ListingController@store/update`, `ContractController@store`. |
| `owner_name`/`owner_phone` denormalization | Low | Listings and Buildings store inline owner fields alongside `owner_id` FK. `owner_id` is the authoritative source — snapshots are NOT updated when an owner is edited. See model docblocks for rationale. |
| ~~Manager services inconsistently adopted~~ | ~~Low~~ | **RESOLVED (Session 3):** All entity controllers now route logging through their ManagerService. Zero direct `app(ActivityLogger)` calls remain in entity controllers. |

---

## 17. Query Scopes

Reusable Eloquent query scopes added to three models (April 2026). All scopes are additive — existing queries are unaffected.

### `Listing` model (`app/Models/Listing.php`)

| Scope | Signature | Description |
|---|---|---|
| `forAdmin` | `scopeForAdmin(?int $adminId)` | Filters to a specific admin's listings; no-op when `null` (super admin pass-through) |
| `available` | `scopeAvailable()` | `listing_status = 'available'` |
| `archived` | `scopeArchived()` | `listing_status = 'archived'` |
| `topLevel` | `scopeTopLevel()` | `building_id IS NULL AND parent_listing_id IS NULL` — standalone listings only |
| `projectIsolated` | `scopeProjectIsolated(?int $projectId)` | Enforces project isolation: excludes project-scoped listings unless a specific `project_id` is given |

**Usage examples:**
```php
Listing::available()->forAdmin($admin->id)->paginate(20);
Listing::archived()->forAdmin($admin->id)->get();
Listing::topLevel()->projectIsolated(null)->get();
```

### `Contract` model (`app/Models/Contract.php`)

| Scope | Signature | Description |
|---|---|---|
| `forAdmin` | `scopeForAdmin(?int $adminId)` | Filters to a specific admin; no-op for null |
| `notCancelled` | `scopeNotCancelled()` | `status != 'cancelled'` |
| `visible` | `scopeVisible()` | `is_hidden = false` |
| `forProject` | `scopeForProject(int $projectId)` | Contracts linked to listings in a given project |
| `forOwner` | `scopeForOwner(int $ownerId)` | Contracts where `owner_id = $ownerId` OR `buyer_owner_id = $ownerId` |

**Usage examples:**
```php
Contract::visible()->notCancelled()->forAdmin($admin->id)->get();
Contract::forOwner($owner->id)->latest()->get();
```

### `Building` model (`app/Models/Building.php`)

| Scope | Signature | Description |
|---|---|---|
| `forAdmin` | `scopeForAdmin(?int $adminId)` | Filters to a specific admin; no-op for null |
| `forProject` | `scopeForProject(int $projectId)` | `project_id = $projectId` |

**Usage examples:**
```php
Building::forAdmin($admin->id)->forProject($project->id)->get();
```

### `Owner` model (`app/Models/Owner.php`) *(NEW — Session 2)*

| Scope | Signature | Description |
|---|---|---|
| `forAdmin` | `scopeForAdmin(?int $adminId)` | Filters to a specific admin; no-op for null |

**Usage examples:**
```php
Owner::forAdmin($admin->id)->orderByDesc('id')->get();
```

### Controller adoption status (Session 2)

| Controller | Scopes Used | Notes |
|---|---|---|
| `ListingController` | `topLevel()`, `available()` | Replaced inline queries in `index()` |
| `ContractController` | `forAdmin()` | Replaced inline `where('admin_id', ...)` in `index()` |
| `OwnerController` | `forAdmin()` | Replaced inline `where('admin_id', ...)` in `index()` |
| `BuildingController` | — | Complex `orWhereHas` pattern; not safe to replace |
| `ProjectController` | — | Multi-conditional admin filter; not safe to replace |

---

## 20. Session 3 — Critical Architecture Fixes (April 14, 2026)

> **Scope:** Backend-only. No API contracts, routes, models, or field names changed. Full backward compatibility.

### Fixes Applied

| # | Fix | Files Changed |
|---|---|---|
| 1 | **GET /projects/{id} is now read-only** — removed `syncProjectOwners()` call from `ProjectController@show`. Owner sync moved to write endpoints: `assignListing`, `ListingController@store/update`, `ContractController@store`. | `ProjectController.php`, `ProjectManagerService.php` |
| 2 | **Project listing counts corrected** — `listings_count` now filters `whereNull('building_id')->whereNull('parent_listing_id')` to exclude apartment sub-listings from project counts. Applied to `index`, `store`, `show`, and `update` responses. | `ProjectController.php` |
| 3 | **Manager Service standardization** — All entity controllers now route activity logging through their ManagerService. Zero direct `app(ActivityLogger)` calls remain in entity controllers. `ListingController` now injects `ListingManagerService`. `OwnerController` now injects `OwnerManagerService`. `BuildingController` injects `ActivityLogger` via constructor. `ContractManagerService` gained `logCreated()` and `logUpdated()` log-only methods. `ListingManagerService` gained `logStatusChanged()`. | 5 controllers + 2 manager services |
| 4 | **Owner data consistency verified** — `owner_id` is source of truth. `owner_name`/`owner_phone` are snapshots only. `OwnerController@update` does NOT cascade name/phone changes to listing snapshots. No code change needed. | — |
| 5 | **N+1 queries resolved** — Added eager loading for `owner`, `contracts`, `project` in: `ContractController@index/show` (added `listing.owner`), `BuildingController@show` (added `owner`, `contracts` on listings), `ProjectController@show` (added `admin`, `owner`, `contracts` on both direct listings and building apartment listings). | `ContractController.php`, `BuildingController.php`, `ProjectController.php` |
| 6 | **Unused imports cleaned** — Removed unused `Contract` import from `ProjectController`, unused `Log` facade import from `ProjectManagerService`. | `ProjectController.php`, `ProjectManagerService.php` |

### Risks Still Existing

| Risk | Notes |
|---|---|
| ~~Test suite has pre-existing SQLite/MySQL incompatibility~~ | **RESOLVED (Session 4):** All migrations use `Schema::hasIndex()` instead of raw `SHOW INDEX FROM`. `SUBSTRING_INDEX` raw queries replaced with cross-DB Eloquent. All 29 tests pass on SQLite in-memory. |
| ~~`AuthController` still uses `app(ActivityLogger)` directly~~ | **RESOLVED (Session 4):** `ActivityLogger` now injected via constructor DI. Zero `app(ActivityLogger)` calls remain in any controller. |

---

## 18. Testing Infrastructure

### Test suite overview

| File | Type | Count | Purpose |
|---|---|---|---|
| `tests/Feature/ApiTest.php` | Feature | 30+ | Full API endpoint coverage |
| `tests/Feature/` (existing) | Feature | varies | Existing feature tests |
| `tests/Unit/` | Unit | varies | Unit tests |

**Config (`phpunit.xml`):** SQLite in-memory, `RefreshDatabase`, `BCRYPT_ROUNDS=4`, all queues/caches sync/array.

### `tests/Feature/ApiTest.php` *(NEW)*

Pest-style API tests. Uses `Admin::factory()` + `Listing::factory()` with `actingAs($admin, 'admins')`.

**Test groups:**

| Group | Tests |
|---|---|
| Health Check | GET `/api/health` returns 200 |
| Auth | Login with valid creds, reject invalid, logout, 401 on unauthenticated |
| Listings | Index, show, store (admin), update, destroy; project isolation enforced |
| Contracts | Index, store, update, destroy; super_admin cannot create (403) |
| Owners | CRUD; phone uniqueness per admin |
| Buildings | CRUD; listing count updates |
| Projects | CRUD; listing/owner assignment |
| Favorites | Toggle add/remove; admin scope |
| Permission Checks | super_admin blocked on all write routes |
| Listing Types | Admin sees active only; super_admin CRUD |
| Map | Returns only available listings with lat/lng |
| Languages | CRUD; default language management |

### Factories

| Factory | File | Creates |
|---|---|---|
| `AdminFactory` | `database/factories/AdminFactory.php` | Admin with role, plan, language settings |
| `ListingFactory` | `database/factories/ListingFactory.php` | Listing with faker data (title, type, status, price, area, owner_name, owner_phone) |

**`Admin::factory()` states:**
- `->superAdmin()` — creates super_admin role
- `->expired()` — creates admin with expired trial plan
- `->suspended()` — creates suspended admin

**Usage pattern:**
```php
it('admin can index listings', function () {
    $admin = Admin::factory()->create();
    $listing = Listing::factory()->for($admin)->create();

    $this->actingAs($admin, 'admins')
         ->getJson('/api/listings')
         ->assertOk()
         ->assertJsonStructure(['data', 'meta']);
});
```

### Running tests

```bash
php artisan test                              # All tests
php artisan test tests/Feature/ApiTest.php   # API tests only
php artisan test --coverage                  # With coverage (requires Xdebug/PCOV)
vendor/bin/pest --filter "admin can"         # Filter by test name
```

---

## 19. Rate Limiting

> **Added:** Session 2 (April 14, 2026)

Rate limiters defined in `AppServiceProvider::boot()` and applied via `throttle:` middleware in `routes/api.php`.

| Limiter | Route | Limit | Key |
|---|---|---|---|
| `login` | `POST /api/login` | 5 requests/minute | IP address |
| `api` | All authenticated routes | 120 requests/minute | User ID (or IP for unauthenticated) |

**When exceeded:** Laravel returns HTTP 429 `Too Many Requests` with `Retry-After` and `X-RateLimit-*` headers.

**Config location:** `app/Providers/AppServiceProvider.php` → `boot()` method.

---

## 20. API Versioning Preparation

> **Added:** Session 2 (April 14, 2026)

A versioning structure is prepared for future use:

| File | Status | Purpose |
|---|---|---|
| `routes/api.php` | Active | Current unversioned API (serves as "latest") |
| `routes/api_v1.php` | Placeholder | Will hold frozen v1 routes when breaking changes are introduced |

**Adoption workflow:**
1. Copy current `api.php` routes into `api_v1.php` under a `/v1` prefix
2. Create `routes/api_v2.php` for the new version
3. Register both versioned route files in `AppServiceProvider` or `bootstrap/app.php`
4. `routes/api.php` continues serving as the latest unversioned API

**Current state:** No versioned routes active. All endpoints served at `/api/*` without version prefix.

---

## 21. Session 4 — Technical Risk Fixes (April 14, 2026)

> **Scope:** Backend + test infrastructure. No API contracts, routes, or frontend behavior changed. Full backward compatibility.

### Fixes Applied

| # | Fix | Files Changed |
|---|---|---|
| 1 | **SQLite test compatibility** — Replaced MySQL-specific `SHOW INDEX FROM` in 3 migrations with `Schema::hasIndex()`. Fixed `client_id` index drop order in `remove_client_system` migration (drop index before column for SQLite). Replaced `SUBSTRING_INDEX` raw SQL in `ContractController@store` and `@nextNumber` with cross-DB Eloquent `pluck()` + PHP `substr()`. | 3 migrations, `ContractController.php`, `remove_client_system` migration |
| 2 | **Owner snapshot strategy documented** — Formalized decision: `owner_name`/`owner_phone` on listings/buildings are point-in-time snapshots, NOT cascaded on owner update. `owner_id` FK is the single source of truth. Added SNAPSHOT STRATEGY docblocks to `Owner`, `Listing`, `Building` models and `OwnerController@update`. | 3 models, 1 controller |
| 3 | **AuthController logging standardized** — Replaced 3 `app(ActivityLogger::class)` calls with constructor-injected `$this->logger`. Documented rationale: auth events are cross-cutting concerns — no AuthManagerService needed. Matches `BuildingController` pattern. | `AuthController.php` |
| 4 | **E2E test infrastructure** — Installed Playwright (`@playwright/test`). Created `playwright.config.js` with Chromium-only, 30s timeout. Added 3 test files: `e2e/login.spec.js`, `e2e/create-listing.spec.js`, `e2e/create-contract.spec.js`. Added `test:e2e` npm script. | `playwright.config.js`, 3 e2e specs, `package.json` |
| 5 | **Test suite fixes** — Updated `ListingFactory` to include `owner_name`/`owner_phone` (NOT NULL columns). Fixed login test to expect 422 (not 401). Fixed listing create test to include required fields. **Result: 29/29 tests pass.** | `ListingFactory.php`, `ApiTest.php` |

### Risks Remaining

| Risk | Notes |
|---|---|
| E2E tests require running servers | Playwright tests need both Laravel backend and Vite dev server running. They test against seeded data, not isolated test databases. |
| ~~`SET SESSION sort_buffer_size` in 3 controllers~~ | **RESOLVED (Session 5):** Guarded with `DB::getDriverName() === 'mysql'` check instead of try/catch. |

---

## 22. Session 5 — Infrastructure & Deployment Fixes (April 14, 2026)

> **Scope:** Infrastructure cleanup. No business logic, API response formats, or frontend changed. Full backward compatibility.

### Fixes Applied

| # | Fix | Files Changed |
|---|---|---|
| 1 | **Legacy `users` table removed** — Created migration `2026_04_14_200000_drop_users_table.php` to drop the unused `users` table (Laravel skeleton leftover). Deleted `app/Models/User.php`. The `password_reset_tokens` and `sessions` tables are preserved. Auth config `'users'` provider key is unaffected (maps to `Admin::class`). | `User.php` (deleted), new migration |
| 2 | **`SET SESSION sort_buffer_size` guarded** — Replaced try/catch wrappers with `DB::getDriverName() === 'mysql'` check in `ContractController`, `ListingController`, and `AdminController`. Statement only executes on MySQL; silently skipped on SQLite/PostgreSQL. | 3 controllers |

### Risks Remaining

| Risk | Notes |
|---|---|
| E2E tests require running servers | Playwright tests need both Laravel backend and Vite dev server running. Not isolated. |

---

## 23. Session 6 — Full-Screen Contract Viewer (April 14, 2026)

> **Scope:** Frontend only. Created global contract viewer system. No backend changes.

### New Files Added

| File | Purpose |
|---|---|
| `resources/js/stores/contractViewerStore.js` | Zustand store — `isOpen`, `contracts[]`, `currentIndex`, open/close/navigate actions |
| `resources/js/hooks/useContractViewer.js` | Convenience hook — `{ openViewer, closeViewer }` |
| `resources/js/components/FullScreenContractViewer.jsx` | Overlay component — A4 display, toolbar, print portal, keyboard nav |

### Key Design Decisions
- **Print strategy:** visibility trick (`#fcv-print-root`) — not `display:none` (which blocks browser rendering); uses `createPortal` into `document.body` to avoid CSS interference from `#app`
- **CSS injection:** `PRINT_CSS` string injected into `<style>` on viewer open, removed on close
- **PDF:** Both PDF and Print buttons invoke `window.print()` — user selects destination in browser dialog
- **Keyboard:** ← → / ↑ ↓ navigate pages; Esc closes
- **Auto-close:** `useLocation()` hook closes viewer on route change

---

## 24. Session 7 — Contract Paper Styling & Translation (April 14, 2026)

> **Scope:** Frontend only. No backend changes.

### Changes Applied

| # | Change | Files |
|---|---|---|
| 1 | **ProjectContractsTab migration** — migrated to use `openViewer()` with `buildContractPages` helper | `ProjectContractsTab.jsx` |
| 2 | **PDF button implementation** — replaced `window.print()` placeholder with real `html2canvas` + `jsPDF` download; added `isPdfLoading` spinner; PDF button (blue, Download icon), Print button (green, Printer icon) | `FullScreenContractViewer.jsx` |
| 3 | **Permission model created** — `app/Models/Permission.php` with `$fillable` to fix `PermissionController` errors | `Permission.php` (created) |
| 4 | **Font size reduction** — uniform ~23% reduction across all `SaleContractPaper` text elements; base `10pt`, headings `14–17pt` | `SaleContractPaper.jsx` |
| 5 | **Table style print/PDF fix** — removed `text-blue-900` class from `<tr>`, added inline `style={{ color: '#1e3a8a' }}` to every `<td>` to prevent `.contract-preview .text-blue-900 { color: #dc2626 !important }` override | `SaleContractPaper.jsx` |
| 6 | **Contract header translation** — replaced all hardcoded Arabic/Kurdish header strings with `tForLang()` calls; added 5 new keys (`officePrefix`, `numberPrefix`, `defaultCompanyName`, `defaultManagerName`, `defaultAddress`) to all 5 locale files | `SaleContractPaper.jsx`, `RentContractPaper.jsx`, all 5 locale JSONs |
| 7 | **Header 4-row sync** — split manager label + name into 2 rows in both papers so right column always has 4 rows matching left column | `SaleContractPaper.jsx`, `RentContractPaper.jsx` |
| 8 | **Unit type labels translation** — replaced hardcoded Kurdish labels (دونەم/نولک/مەتر) with `tForLang()` using existing keys (`contracts.donum`, `contracts.nolk`, `contracts.meter`) | `SaleContractPaper.jsx` |
| 9 | **Contract title size** — increased title from `14pt` to `19pt` | `SaleContractPaper.jsx` |
| 10 | **Signatures flex layout** — added `flex flex-col` to outer div, `flex-1 flex flex-col` to main content, `mt-auto pb-[5px]` to signatures to pin them to page bottom | `SaleContractPaper.jsx` |

---

## 25. Session 8 — Contract Paper Layout & Print Fidelity (April 15, 2026)

> **Scope:** Frontend only. No backend changes.

### Changes Applied

| # | Change | Files |
|---|---|---|
| 1 | **SaleContractPaper table border fix** — all `<th>` and `<td>` cells changed from `borderLeft`/`borderRight` only to `border: '1px solid #000000'` (all 4 sides). Added `border` to `<table>` element. Fixes missing top/bottom borders in print/PDF. | `SaleContractPaper.jsx` |
| 2 | **RentContractPaper table border fix** — same fix applied: all 4 borders on every cell + table-level border | `RentContractPaper.jsx` |
| 3 | **SaleContractPaper notes section** — always displays (removed `{contract.notes &&}` conditional); defaults to 4 empty lines (`'\n\n\n'`); `textAlign: 'center'` with padding; `WebkitPrintColorAdjust: 'exact'` for print fidelity | `SaleContractPaper.jsx` |
| 4 | **RentContractPaper flex layout** — outer div gets `h-full flex flex-col`; main content gets `flex-1 flex flex-col`; Notice + Notes section wrapped in `mt-auto` div (all empty space fills between terms and bottom); signatures get `pb-[30px] pt-3`; Notes design kept unchanged (conditional, same styling) | `RentContractPaper.jsx` |
| 5 | **FinancialReceiptA5 full translation** — replaced hardcoded `مكتب`, `ابو یوسف`, `انس قاسم محمد`, `دهوک - KRO`, `ژ.` with `tForLang(currentLang, ...)` calls using existing translation keys (`contracts.template.officePrefix`, `defaultCompanyName`, `defaultManagerName`, `defaultAddress`, `numberPrefix`) | `FinancialReceiptA5.jsx` |
| 6 | **FinancialReceiptA5 receipt title centered** — changed sub-header from `flex justify-between` to `relative flex items-center` with title using `absolute left-1/2 -translate-x-1/2` for true center positioning regardless of date/amount widths | `FinancialReceiptA5.jsx` |

### Contract Paper Layout Architecture (Final State)

**SaleContractPaper:**
```
<div class="contract-preview h-full p-[15px] flex flex-col">     ← fills full height
  <div>{/* Header */}</div>                                       ← fixed height
  <div>{/* Sub-Header */}</div>                                   ← fixed height
  <div class="flex-1 flex flex-col" dir="rtl">                    ← grows to fill
    {/* Parties, Table, Terms, Notice */}                         ← static content
    <div class="notes-box ...">...</div>                          ← always visible, centered
    <div class="signatures mt-auto pb-[5px]">...</div>            ← pinned to bottom
  </div>
</div>
```

**RentContractPaper:**
```
<div class="contract-preview h-full p-[15px] flex flex-col">     ← fills full height
  <div>{/* Header */}</div>                                       ← fixed height
  <div>{/* Sub-Header */}</div>                                   ← fixed height
  <div class="flex-1 flex flex-col" dir="rtl">                    ← grows to fill
    {/* Parties, Table, Rent Details, Terms */}                   ← static content
    <div class="mt-auto">                                         ← pushes to bottom
      {/* Notice */}
      {contract.notes && <div class="notes-box">...</div>}        ← conditional (design unchanged)
    </div>
    <div class="signatures pb-[30px] pt-3">...</div>              ← 30px bottom spacing
  </div>
</div>
```

### Print/PDF CSS Rule (Critical)
> **Never use Tailwind color utility classes** (`text-blue-900`, `text-red-600`, etc.) on dynamic data inside `.contract-preview` for print. The rule `.contract-preview .text-blue-900 { color: #dc2626 !important }` in `app.css` overrides Tailwind. Always use inline `style={{ color: '...' }}` for color on data cells.

### Known Translation Keys (contracts.template namespace)
| Key | Kurdish Sorani | Arabic | English |
|---|---|---|---|
| `officePrefix` | مكتب | مكتب | Office |
| `numberPrefix` | ژ. | ر. | No. |
| `defaultCompanyName` | ناوی ئۆفیس | اسم المكتب | Office Name |
| `defaultManagerName` | ناوی بەڕێوەبەر | اسم المدير | Manager Name |
| `defaultAddress` | ناونیشان | العنوان | Address |

---

## 26. Session 9 — Print Filtering Fix (April 15, 2026)

> **Scope:** Frontend only. No backend changes.

### Fix Applied

**FullScreenContractViewer — single-page print:**
- Added `.fcv-current` class to the currently viewed contract page
- CSS rule hides all non-current pages during print: `@media print { .fcv-page:not(.fcv-current) { display: none } }`
- Ensures only the active page prints from the viewer, not all pages in the contracts array
- PDF export unaffected — html2canvas ignores `display:none`, exports all pages by iterating `.fcv-page` elements

---

## 27. Session 10 — UI Cleanup & Localization (April 15, 2026)

> **Scope:** Frontend only. No backend changes.

### Changes Applied

| # | Change | Files |
|---|---|---|
| 1 | **Favorite heart icon removed** — `Heart` toggle button removed from `PropertyCard`, `PropertyListItem`, and `ListingsPage` inline apartment list. Backend API (`/api/favorites`) and `FavoritesPage` remain functional. | `PropertyCard.jsx`, `PropertyListItem.jsx`, `ListingsPage.jsx` |
| 2 | **Contract modal labels translated (Kurdish Badini)** — All 15+ field labels in `ContractDetailModal.jsx` now use `t()`: `chainNo`, `parcelNo`, `sectorName`, `district`, `projectName`, `salePrice`, `total`, `remaining`, monthly rent fields, deposit, duration, start/end dates. 5 badge keys added: `badgeHidden`, `badgeReceipt`, `badgeRent`, `badgeSale`, `badgeSaleReceipt`. | `ContractDetailModal.jsx`, all 5 locale JSONs |
| 3 | **Archive page status badges translated** — RENTED/SOLD badges use `t('status.rented').toUpperCase()` / `t('status.sold').toUpperCase()`. SYSTEM label: `t('archive.systemAdded')`. "View Sales" button: `t('archive.viewSales', { count })`. | `OwnerArchivePanel.jsx`, `ArchivePage.jsx`, all 5 locale JSONs |

---

## 28. Session 11 — Restore Listing Owner Selection Fix (April 25, 2026)

> **Scope:** Frontend only. No backend changes.

### Root Cause

The restore listing modal (a small `max-w-sm` fixed overlay) contained an inline `OwnerSearchSelect` component. That component renders its results as an `absolute z-50` dropdown inside the modal content box. The modal backdrop (`fixed inset-0`) was intercepting click events before they could reach the dropdown results list — so clicking any existing owner from the list, or the "Create new owner" button, did nothing. Creating a new owner (inline mini-form) also failed for the same reason.

### Fix Applied

| # | File | Change |
|---|---|---|
| 1 | `resources/js/pages/ArchivePage.jsx` | Replaced `import OwnerSearchSelect` with `import OwnerSelectionModal`. Added `showOwnerSelectionModal` state. Replaced both `<OwnerSearchSelect>` usages (sale + rental paths) with an owner card display + "Change" button (when owner pre-selected) or "Select owner…" dashed button (when no owner). Added `<OwnerSelectionModal>` rendered outside the restore modal, using `createPortal` at `z-[9999999]`. |
| 2 | `resources/js/components/OwnerArchivePanel.jsx` | Same change as above. Fixes restore on `/owners/:id` (Owner detail page archive tab). |
| 3 | `resources/js/components/ProjectArchiveTab.jsx` | Same change as above. Fixes restore on `/projects/:id` (Project detail page archive tab). |

### Behavior Before vs After

| Scenario | Before | After |
|---|---|---|
| Pre-selected owner shows in modal | ✅ Worked | ✅ Works |
| Click existing owner from inline search | ❌ Nothing happened | ✅ Opens `OwnerSelectionModal`, owner selected on click |
| Create new owner (inline mini-form) | ❌ Nothing happened | ✅ Opens `OwnerSelectionModal` → Create form |
| Submit restore with owner confirmed | ✅ Worked (if owner was pre-selected) | ✅ Works |

### Pattern Used

Same as the working contract creation flow in `ListingsPage.jsx`:
- Owner card shown when selected (name + phone badge)
- "Change" button opens `OwnerSelectionModal` (full-screen, `createPortal`, `z-[9999999]`)
- `OwnerSelectionModal` props: `open`, `onClose`, `onSelect`, `t`, `preSelected`
- On select: updates `restoreData.selectedOwner`, closes modal

### Scope

Only the owner selection block inside the restore modal JSX was modified. All other UI, logic, and backend code is unchanged.
