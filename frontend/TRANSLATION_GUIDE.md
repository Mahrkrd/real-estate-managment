# Translation System - Implementation Guide

## Overview

This document explains how to use the multi-language translation system in the Real Estate Management platform. The system supports English, Arabic, Kurdish Sorani, and Kurdish Badini.

## Quick Start

### Using Translations in a Component

```jsx
'use client'

import { useLanguageStore } from '@/lib/data'

export default function MyComponent() {
  const { t } = useLanguageStore()
  
  return (
    <div>
      <h1>{t('navigation.dashboard')}</h1>
      <button>{t('actions.addProperty')}</button>
      <p>{t('property.price')}</p>
    </div>
  )
}
```

## Language Store Methods

The `useLanguageStore` hook provides:

```jsx
const { 
  language,              // Current language code ('en', 'ar', 'sorani', 'badini')
  setLanguage,          // Change language: setLanguage('ar')
  t,                     // Translate key: t('navigation.dashboard')
  getTranslations       // Get all translations for current language
} = useLanguageStore()
```

## Translation Key Format

Keys use dot notation to access nested properties:

```
category.key
navigation.dashboard
actions.addProperty
property.bedrooms
messages.propertyAdded
```

## Common Translation Keys by Page

### Dashboard Page
```jsx
t('navigation.dashboard')
t('dashboard.title')
t('dashboard.welcome')
t('dashboard.totalProperties')
t('dashboard.statistics')
```

### Listings Page
```jsx
t('navigation.listings')
t('listings.title')
t('listings.grid')
t('listings.list')
t('listings.noProperties')
t('actions.viewOnMap')
```

### Map Page
```jsx
t('navigation.map')
t('map.title')
t('map.addMarker')
t('map.zoomIn')
t('map.zoomOut')
t('map.propertyDetails')
```

### Property Forms
```jsx
t('forms.addNewProperty')
t('forms.editProperty')
t('property.title')
t('property.price')
t('property.area')
t('forms.validation.required')
```

### Favorites Page
```jsx
t('navigation.favorites')
t('listings.noFavorites')
t('actions.removeFromFavorites')
```

### Sold Properties Page
```jsx
t('navigation.sold')
t('listings.noSold')
t('actions.markAsSold')
t('actions.unmarkSold')
```

### Admin Page
```jsx
t('navigation.admins')
t('user.superAdmin')
t('user.admin')
```

## Translating Dynamic Content

### Property Details
```jsx
const property = { /* ... */ }

return (
  <div>
    <h2>{property.title}</h2>
    <p>{t('property.price')}: ${property.price}</p>
    <p>{t('property.area')}: {property.area}m²</p>
    <p>{t('property.city')}: {property.city}</p>
  </div>
)
```

### Lists and Enumerations
```jsx
const propertyTypes = ['House', 'Villa', 'Land']

return propertyTypes.map(type => (
  <option key={type}>{t(`property.type`)}: {type}</option>
))
```

### Error and Success Messages
```jsx
useEffect(() => {
  if (success) {
    toast.success(t('messages.propertyAdded'))
  } else if (error) {
    toast.error(t('messages.error'))
  }
}, [success, error])
```

## Persisting Language Selection

The selected language is automatically saved to localStorage:

```jsx
// User selects language
const { setLanguage } = useLanguageStore()
setLanguage('ar')  // Saves to localStorage as 'selectedLanguage'

// On page reload, the language is restored automatically
// (handled by useLanguageStore initialization)
```

## RTL Support for Arabic and Kurdish

For RTL languages, add direction attribute:

```jsx
'use client'

import { useLanguageStore } from '@/lib/data'

export default function App() {
  const { language } = useLanguageStore()
  const isRTL = ['ar', 'sorani', 'badini'].includes(language)
  
  return (
    <html dir={isRTL ? 'rtl' : 'ltr'}>
      {/* ... content ... */}
    </html>
  )
}
```

## Adding New Translations

### Step 1: Add to All Language Files

```json
// In src/locales/en.json
{
  "dashboard": {
    "newFeature": "New Feature"
  }
}

// In src/locales/ar.json
{
  "dashboard": {
    "newFeature": "ميزة جديدة"
  }
}

// Similar for Sorani and Badini files
```

### Step 2: Use in Component

```jsx
const { t } = useLanguageStore()
<h2>{t('dashboard.newFeature')}</h2>
```

## Best Practices

1. **Use Keys, Not Direct Text**
   ```jsx
   // ✅ Good
   <button>{t('actions.save')}</button>
   
   // ❌ Avoid
   <button>Save</button>
   ```

2. **Group Related Translations**
   ```jsx
   // ✅ Good - use dot notation for organization
   t('property.bedrooms')
   t('property.bathrooms')
   
   // ❌ Avoid - unclear naming
   t('bed')
   t('bath')
   ```

3. **Minimize Callbacks with Language Change**
   ```jsx
   // ✅ Good - component re-renders when language changes
   const { t } = useLanguageStore()
   return <h1>{t('navigation.dashboard')}</h1>
   
   // ❌ Avoid - won't update on language change
   const translations = useLanguageStore().getTranslations()
   return <h1>{translations.navigation.dashboard}</h1>
   ```

4. **For Logged-in Users, Load Preference**
   ```jsx
   useEffect(() => {
     if (user?.preferredLanguage) {
       setLanguage(user.preferredLanguage)
     }
   }, [user])
   ```

## Translation File Coverage

### Current Coverage
- ✅ Navigation (6 items)
- ✅ Actions (15+ items)
- ✅ Property Details (20+ items)
- ✅ Dashboard (8 items)
- ✅ Listings (7 items)
- ✅ Map (10 items)
- ✅ Forms (15+ items)
- ✅ Modals (6 items)
- ✅ Messages (12+ items)
- ✅ Pagination (4 items)
- ✅ User Profile (6 items)

### Total: 120+ translation keys

## Supported Languages

| Language | Code | Direction | File |
|----------|------|-----------|------|
| English | en | LTR | en.json |
| العربية | ar | RTL | ar.json |
| سۆرانی | sorani | RTL | ku-sorani.json |
| بادینی | badini | RTL | ku-badini.json |

## Troubleshooting

### Translation Not Appearing?
1. Check key exists in language file
2. Ensure using `t()` from `useLanguageStore`
3. Verify dot notation is correct
4. Check browser console for errors

### Language Not Changing?
1. Ensure `setLanguage()` is called
2. Check localStorage: `localStorage.getItem('selectedLanguage')`
3. Verify language code is valid
4. Clear cache and reload page

### Missing Translations?
Use validation utility:
```jsx
import { validateTranslations } from '@/lib/translationUtils'

const validation = validateTranslations()
if (!validation.valid) {
  console.error('Missing translations:', validation.missingKeys)
}
```

## Integration Checklist

- [ ] Import language store in components
- [ ] Replace hardcoded strings with `t()` calls
- [ ] Add RTL support for page layout
- [ ] Test all pages in all 4 languages
- [ ] Verify localStorage persistence
- [ ] Check translation completeness
- [ ] Update documentation when adding keys

## Future Enhancements

- [ ] Backend API for user language preference
- [ ] Translation management UI
- [ ] Automatic translation updates
- [ ] Support for more languages
- [ ] Locale-specific formatting (dates, numbers)
- [ ] Right-to-left layout improvements
