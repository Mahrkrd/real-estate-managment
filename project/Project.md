# Real Estate Management System — Project Reference

> **Last Updated:** April 13, 2026
> **Stack:** Laravel 12 + React 18 SPA
> **Branch:** `main`
> **Status:** Active Development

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
14. [Development Workflow](#14-development-workflow)
15. [Known Technical Debt](#15-known-technical-debt)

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
  Laravel Controller → Service (if complex) → Eloquent Model →
  MySQL → JSON response → React state update → re-render
```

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
| permission | `PermissionMiddleware` | Deprecated no-op — passes all requests through |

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

**Auto-sync behavior:** When a project is shown (`ProjectController@show`), owner IDs from all linked listings and contracts are automatically synced to the `project_owners` pivot table.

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

- Per-admin scoped favorites
- `GET /api/favorites` — admin gets flat array of listing IDs; super_admin gets grouped `{ admin_id: [ids] }`
- `POST /api/favorites/{listingId}` — toggles: adds if not present, removes if present
- `isFavorite(listingId, adminId)` — used in PropertyCard to show filled Heart icon
- Heart button hidden for super_admin and Building type listings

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
| POST | `/login` | AuthController@login | Public |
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
contracts.*     — contract page labels
map.*           — map page labels
messages.*      — success/error messages
tooltips.*      — hover tooltip strings
```

### Adding a new string
Add the key to **all 5 locale JSON files** in the same commit. Never hardcode UI strings in JSX.

---

## 14. Development Workflow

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

## 15. Known Technical Debt

| Item | Priority | Notes |
|---|---|---|
| No E2E tests (Cypress/Playwright) | Medium | Only API-level Pest tests; no browser automation |
| No rate limiting on API routes | Medium | Sanctum present but no throttle middleware applied |
| Role-based permission UI incomplete | Medium | `permissions` table and model exist but no admin UI |
| Image storage is local disk only | Low | No S3/cloud storage — images lost on server wipe |
| No staging environment | Medium | Only local Herd + production |
| No email notifications | Low | Mail config exists (`mail.php`) but no templates or queued jobs |
| `users` table is legacy/unused | Low | Auth uses `admins` model; `users` table is a Laravel skeleton leftover |
| `PermissionMiddleware` is a no-op | Low | Middleware passes all requests — not yet implemented |
| `ListingService` is minimal | Low | Only 3 methods; most listing logic lives in controller |
| No API versioning | Low | All routes are unversioned `/api/*` |
