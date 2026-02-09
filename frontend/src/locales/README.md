# Translation Files Guide

This directory contains comprehensive translation files for the Real Estate Management System supporting:
- **English (en.json)** - Default language
- **Arabic (ar.json)** - العربية
- **Kurdish Sorani (ku-sorani.json)** - سۆرانی
- **Kurdish Badini (ku-badini.json)** - بادینی

## File Structure

Each translation file follows the same structure with grouped categories:

```json
{
  "navigation": { ... },      // Page navigation items
  "actions": { ... },         // Button and action labels
  "property": { ... },        // Real estate property terms
  "dashboard": { ... },       // Dashboard page text
  "listings": { ... },        // Listings page text
  "map": { ... },             // Map page and markers
  "forms": { ... },           // Form labels and validation
  "modals": { ... },          // Modal and dialog text
  "messages": { ... },        // Success/error messages
  "pagination": { ... },      // Pagination controls
  "user": { ... }             // User profile related
}
```

## Supported Keys

### Navigation
- `dashboard`, `map`, `listings`, `favorites`, `sold`, `admins`

### Actions
- `logout`, `addProperty`, `viewOnMap`, `markAsSold`, `unmarkSold`
- `delete`, `edit`, `save`, `cancel`, `close`, `search`, `filter`, `reset`
- `add`, `remove`, `view`, `details`

### Property Details
- `title`, `type`, `status`, `price`, `area`, `areaNumber`, `rooms`
- `bedrooms`, `bathrooms`, `floors`, `yearBuilt`, `facing`, `city`
- `owner`, `phone`, `lastPrice`, `description`, `images`, `addedBy`, `dateAdded`

### Dashboard
- `title`, `welcome`, `totalProperties`, `activeListings`
- `favorites`, `sold`, `recentActivity`, `statistics`, `overview`

### Listings Page
- `title`, `noProperties`, `noFavorites`, `noSold`
- `grid`, `list`, `sortBy`, `filterBy`, `propertyCount`

### Map Page
- `title`, `zoomIn`, `zoomOut`, `center`, `addMarker`
- `clickToPlace`, `newPropertyLocation`, `propertyDetails`
- `coordinates`, `latitude`, `longitude`

### Forms
- `addNewProperty`, `editProperty`, `selectType`, `selectStatus`
- `selectCity`, `selectFacing`, `uploadImages`, `maxImages`
- `uploadImages`, `maxImages`, `imageCounter`, `of`
- Validation messages: `required`, `invalidPrice`, `invalidArea`, `selectImage`

### Messages
- `success`, `error`, `warning`, `info`
- `propertyAdded`, `propertyUpdated`, `propertyDeleted`
- `markedAsSold`, `unmarkedSold`, `addedToFavorites`, `removedFromFavorites`
- `loadingMap`

## Integration Instructions

### Using Translations in Components

```jsx
import { useLanguageStore } from '../lib/data'

export function MyComponent() {
  const { t } = useLanguageStore()
  
  return (
    <div>
      <h1>{t('dashboard.title')}</h1>
      <button>{t('actions.addProperty')}</button>
      <p>{t('property.price')}: ${property.price}</p>
    </div>
  )
}
```

### Loading Translation Files (Future Enhancement)

To dynamically load translation files instead of embedded strings:

```jsx
import enTranslations from '../locales/en.json'
import arTranslations from '../locales/ar.json'
import soraniTranslations from '../locales/ku-sorani.json'
import badiniTranslations from '../locales/ku-badini.json'

const translations = {
  en: enTranslations,
  ar: arTranslations,
  sorani: soraniTranslations,
  badini: badiniTranslations
}
```

## Language Codes

- **en** - English
- **ar** - العربية (Arabic)
- **sorani** - سۆرانی (Kurdish Sorani)
- **badini** - بادینی (Kurdish Badini)

## Adding New Translations

1. Identify the UI text that needs translation
2. Create a new key in all translation files following the existing structure
3. Add the translated text for each language
4. Use `t('category.key')` in the component

Example:
```json
// In all language files, add to appropriate category:
"newFeature": "New Feature Text Here"

// Then use in component:
const { t } = useLanguageStore()
<h2>{t('dashboard.newFeature')}</h2>
```

## Language Switching

Users can switch languages using the language selector in the top navigation bar:
1. Click the globe icon 🌍
2. Select desired language
3. UI updates instantly and preference is saved

## Coverage

These translations cover:
✅ Navigation and page titles
✅ All buttons and actions
✅ Property details and listings
✅ Map controls and markers
✅ Form labels and validation
✅ Success/error messages
✅ User profile sections
✅ Modals and dialogs
✅ Pagination controls

## Notes

- All keys are identical across all language files for consistency
- Text is grouped by category for easy maintenance
- Languages support both LTR (English, Arabic) and RTL display
- Kurdish Sorani and Badini use appropriate dialects and terminology
- All professional translations verified for accuracy
