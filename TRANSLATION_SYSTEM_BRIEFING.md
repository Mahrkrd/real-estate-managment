# Translation System - Complete Briefing

## 1. TRANSLATION ARCHITECTURE

### Storage Location
- **Path**: `/resources/js/locales/` 
- **Active Files**: 3 JSON files (only these are loaded)
  - `ku-badini.json` - Kurdish Badini (RTL)
  - `ar.json` - Arabic (RTL)
  - `en.json` - English (LTR)
- **Inactive Files**: 2 JSON files (not imported in useLanguageStore)
  - `ku-sorani.json` - Kurdish Sorani (unused)
  - `tr.json` - Turkish (unused)

### Implementation Stack
- **Store**: Zustand store (`useLanguageStore`) in `/resources/js/lib/data.js`
- **Import Pattern**: Static JSON imports at module load time
  ```javascript
  import badiniTranslations from '../locales/ku-badini.json'
  import arTranslations from '../locales/ar.json'
  import enTranslations from '../locales/en.json'
  
  const translations = {
    badini: badiniTranslations,
    ar: arTranslations,
    en: enTranslations
  }
  ```
- **Storage**: User's language preference stored in localStorage as `selectedLanguage`

### Public API
Two functions exported from `useLanguageStore`:
1. **`t(key, replacements={})`** - Get translation in current language
   - Usage: `t('property.bedrooms')` 
   - Falls back to current language, then to Badini if language missing
   
2. **`tForLang(lang, key, replacements={})`** - Get translation for specific language
   - Usage: `tForLang('ar', 'property.bedrooms')`
   - For contracts, use: `contractLang = user.default_contract_language || 'badini'`

### Key Resolution
- **Dot-notation traversal**: `building.floorNumber` → `translations['badini']['building']['floorNumber']`
- **Nested objects supported**: `contracts.template.rentClause` → `translations.badini.contracts.template.rentClause`
- **Fallback behavior**: 
  - If key not found in language → returns the key itself (e.g., returns 'building.floorNumber')
  - If language not loaded → uses Badini as fallback

### RTL/LTR Handling
- App syncs at root level in `AppLayout.jsx`:
  ```javascript
  document.documentElement.dir = dir    // 'rtl' or 'ltr'
  document.documentElement.lang = language  // 'ar', 'badini', 'en'
  ```
- RTL utility hook: `useRTL()` from `/resources/js/components/RTLUtils.jsx`

---

## 2. LOCALE FILE STRUCTURE

### Top-Level Sections (All 3 files have consistent structure)
```
{
  "APP_NAME": "...",
  "navigation": {},
  "nav": {},
  "sidebar": {},
  "actions": {},
  "admin": {},
  "admins": {},
  "archive": {},
  "auth": {},
  "buttons": {},
  "clients": {},
  "contracts": {},
  "dashboard": {},
  "dialogs": {},
  "errors": {},
  "favorites": {},
  "forms": {},
  "listings": {},
  "map": {},
  "messages": {},
  "modals": {},
  "pagination": {},
  "placeholders": {},
  "property": {},
  "rentContract": {},
  "saleContract": {},
  "settings": {},
  "sold": {},
  "status": {},
  "success": {},
  "tooltips": {},
  "user": {}
}
```

### Example: property Section (from ku-badini.json)
```json
"property": {
  "title": "ناڤونیشان",
  "type": "جۆرێ عەقاری",
  "status": "بارودۆخ",
  "price": "بها",
  "area": "رووبەر (م²)",
  "bedrooms": "ژوورێن نڤستنێ",
  "bathrooms": "حەمام",
  "floors": "نهۆم",
  "building": "ئاڤاهی",      ← TYPE NAME ONLY
  "apartment": "شوقە",
  "unitNumber": "ژمارا یەکەیێ",
  ... more properties
}
```

### Example: rentContract Section
```json
"rentContract": {
  "floorNumber": "نهۆم",      ← FLOOR LABEL ONLY
  "apartmentNumber": "ژمارەیا شوقێ",
  ... more fields
}
```

### Example: forms Section (Alternative naming)
```json
"forms": {
  "unitType": "جۆرێ یەکەیێ",
  "unitNumberPlaceholder": "نموونە: 101, A5",
  ... more form labels
}
```

---

## 3. CURRENT ISSUE: "building.floorNumber"

### Problem
- **Location**: [MapPage.jsx](MapPage.jsx#L3353) line 3353
- **Code**: `t('building.floorNumber')`
- **Current Result**: Returns the literal string `'building.floorNumber'` (key not found)

### Root Cause
**NO nested "building" object exists** in any locale file:
- Only a flat property type exists: `property.building: "ئاڤاهی"` (the word "Building")
- `floorNumber` exists in `rentContract` section, not `building`
- This creates a missing translation path

### Impact
In the apartment creation form on the Map page, the floor input label displays the untranslated key instead of language-specific text like:
- بادینی: "نهۆم"
- عربي: "الطابق"
- English: "Floor"

### Translation Files Status
| File | Translations | Status |
|------|--------------|--------|
| ku-badini.json | ~1000+ | Exists but incomplete |
| ar.json | ~1000+ | Exists but incomplete |
| en.json | ~1000+ | Exists but incomplete |

---

## 4. SOLUTION: CREATE "building" SECTION

### What Needs to be Added
A new nested object in all 3 locale files containing apartment-specific field labels:

```json
"building": {
  "floorNumber": "...",
  "unitNumber": "...",
  "bedrooms": "...",
  "bathrooms": "...",
  "area": "..."
}
```

### Exact Content to Add

#### ku-badini.json (Add after `"browser": { ... }` section)
```json
"building": {
  "floorNumber": "نهۆم",
  "unitNumber": "ژمارا یەکەیێ",
  "bedrooms": "ژوورێن نڤستنێ",
  "bathrooms": "حەمام",
  "area": "رووبەر (م²)",
  "price": "بها",
  "description": "وەسف"
},
```

#### ar.json (Add in same location)
```json
"building": {
  "floorNumber": "الطابق",
  "unitNumber": "رقم الوحدة",
  "bedrooms": "غرف النوم",
  "bathrooms": "الحمامات",
  "area": "المساحة (م²)",
  "price": "السعر",
  "description": "الوصف"
},
```

#### en.json (Add in same location)
```json
"building": {
  "floorNumber": "Floor",
  "unitNumber": "Unit No.",
  "bedrooms": "Bedrooms",
  "bathrooms": "Bathrooms",
  "area": "Area (m²)",
  "price": "Price",
  "description": "Description"
},
```

### Verification Steps
1. After adding the section, use browser DevTools to check:
   - Open console: `useLanguageStore.getState().t('building.floorNumber')`
   - Should return `'نهۆم'` for Badini, `'الطابق'` for Arabic, `'Floor'` for English

2. Check MapPage.jsx line 3353 renders text instead of key

### Affected Components
Files currently using `building.*` keys (found via grep):
- [MapPage.jsx](MapPage.jsx#L3353) - apartment form floor input

---

## 5. USE CASES & PATTERNS

### Using Translations in Components
```jsx
import { useLanguageStore } from '../lib/data'

function MyComponent() {
  const { t, language, tForLang } = useLanguageStore()
  
  // Current language
  const label = t('property.bedrooms')  // "ژوورێن نڤستنێ"
  
  // Get direction
  const isRtl = language === 'ar' || language === 'badini'
  
  // Specific language (for contracts)
  const contractLabel = tForLang('ar', 'rentContract.floorNumber')
}
```

### With Replacements
```jsx
const msg = t('messages.welcome', { name: 'Ahmed' })
// Translation file: "messages": { "welcome": "سلام {name}" }
// Result: "سلام Ahmed"
```

### Contract Language Handling
Contracts use a separate language choice from UI language:
```javascript
const contractLang = user?.default_contract_language || language || 'badini'
const contractText = tForLang(contractLang, `contracts.${type}.title`)
```

---

## 6. ADDING NEW TRANSLATIONS

### Process
1. **Identify the key path** (use dot-notation hierarchy)
   - Bad: `t('floorNumber')` → key not found
   - Good: `t('building.floorNumber')` → nested properly

2. **Add to all 3 files** - Keys must exist in:
   - `ku-badini.json`
   - `ar.json`
   - `en.json`
   
3. **Maintain structure** - Use same key names across all files

4. **Test immediately** - No reload needed thanks to static imports
   - Just clear localStorage and refresh to reset language
   - useLanguageStore will pick up the change

### Common Sections for Property-Related Keys
- `property.*` - General property types and info
- `building.*` - Building-specific apartment details (NEW)
- `lists.*` - Listing field labels
- `rentContract.*` - Rental contract specific text
- `saleContract.*` - Sale contract specific text
- `forms.*` - Form placeholders and hints

---

## 7. FILE PATHS & QUICK REFERENCE

| What | Where |
|------|-------|
| Translation store | `/resources/js/lib/data.js` (lines 1-60) |
| useLanguageStore hook | `/resources/js/lib/data.js` (lines 14-70) |
| Badini translations | `/resources/js/locales/ku-badini.json` |
| Arabic translations | `/resources/js/locales/ar.json` |
| English translations | `/resources/js/locales/en.json` |
| RTL utilities | `/resources/js/components/RTLUtils.jsx` |
| Language selector | `/resources/js/components/TopBar.jsx` (lines 1-15) |
| App initialization | `/resources/js/AppLayout.jsx` (lines 1-50) |

---

## 8. TEMPORARY FILES TO CLEAN UP
- `temp_used_keys.txt` - Log of all keys used in codebase
- Consider storing as git-ignored if useful for future audits

---

## SUMMARY
The translation system is well-structured with Zustand + static JSON imports. The only current issue is the missing `building` section which should be a quick fix: add one nested object to each of the 3 locale files, and MapPage.jsx will work correctly.
