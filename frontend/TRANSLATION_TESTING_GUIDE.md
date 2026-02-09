# Translation System - Testing Guide

## Testing Checklist

### 1. Language Store Functionality

#### Test: Language Switching
```javascript
// Open browser console (F12 → Console)

// Check current language
localStorage.getItem('selectedLanguage')  // Should return current language code

// Test language switching in TopBar
// Change language dropdown → Page should remain the same
// No errors should appear in console

// Reload page (F5)
// Check localStorage again
localStorage.getItem('selectedLanguage')  // Should maintain selected language
```

#### Test: Translation Function
```javascript
// In browser console
const store = window.__ZUSTAND_STORE__  // Access if exposed

// Or test by inspecting TopBar component state
// Language should update when dropdown changes
// Check in React DevTools → TopBar component
```

### 2. Language Switching in UI

#### Step-by-step Testing:
1. Open the application in browser
2. Locate the language selector in TopBar (top-right corner)
3. Click the language dropdown
4. Select each language:
   - `English` (en)
   - `العربية` (ar) - Arabic
   - `سۆرانی` (sorani) - Kurdish Sorani
   - `بادینی` (badini) - Kurdish Badini

#### Expected Results:
- [ ] Dropdown shows all 4 language options
- [ ] Selected language name displays in TopBar
- [ ] No errors in console when switching
- [ ] Page content updates smoothly
- [ ] Language persists after page reload

### 3. Translation Coverage

#### Test: Dashboard Page
```
Expected translations:
✓ Navigation: Dashboard link
✓ Dashboard title
✓ Dashboard welcome message
✓ Statistics labels
✓ Buttons and actions
```

#### Test: Listings Page
```
Expected translations:
✓ Navigation: Listings link
✓ Page title
✓ Grid/List toggle labels
✓ Property card information
✓ "View on Map" button
✓ "No properties" message (if empty)
```

#### Test: Map Page
```
Expected translations:
✓ Navigation: Map link
✓ Map controls labels
✓ Zoom in/out buttons
✓ Popup content
✓ Coordinates labels
```

#### Test: Favorites Page
```
Expected translations:
✓ Navigation: Favorites link
✓ Page title
✓ Property cards
✓ "No favorites" message (if empty)
✓ Remove button labels
```

#### Test: Sold Properties Page
```
Expected translations:
✓ Navigation: Sold link
✓ Page title
✓ Property cards
✓ "No sold" message (if empty)
✓ Unmark sold button labels
```

### 4. Language Persistence

#### Test: localStorage
```javascript
// Run in console after changing language to Arabic:
localStorage.getItem('selectedLanguage')  // Should return: "ar"

// Refresh page
// Arabic should still be selected

// Clear language (simulate first visit)
localStorage.removeItem('selectedLanguage')
// Page should reset to English (default)
```

#### Test: Multiple Browser Tabs
1. Open app in Tab 1, select Arabic
2. Open app in new Tab 2
3. Tab 2 should also show Arabic (shared localStorage)
4. Change to Kurdish in Tab 2
5. Both tabs should update

### 5. All Language Content

#### English (en)
- [ ] All text displays in English
- [ ] Font size is consistent
- [ ] No missing translations
- [ ] Numbers and symbols show correctly

#### Arabic (ar)
- [ ] All text displays in Arabic
- [ ] RTL direction is correct (if implemented)
- [ ] Arabic numerals display if used
- [ ] No text overlap or layout issues

#### Kurdish Sorani (sorani)
- [ ] All text displays in Sorani (سۆرانی)
- [ ] RTL direction is correct (if implemented)
- [ ] Kurdish script displays properly
- [ ] No character encoding issues

#### Kurdish Badini (badini)
- [ ] All text displays in Badini (بادینی)
- [ ] RTL direction is correct (if implemented)
- [ ] Badini-specific terms are used
- [ ] No character encoding issues

### 6. Special Cases

#### Test: Property Information
When viewing a property, check that:
- [ ] Property title displays
- [ ] Price and currency show correctly
- [ ] Area and measurements translate
- [ ] Room counts show correct labels
- [ ] City and location display properly

#### Test: Form Validation Messages
When submitting invalid form:
- [ ] Error messages are translated
- [ ] Validation feedback is clear in selected language
- [ ] Button labels are correct

#### Test: Notification Messages
Perform actions that trigger notifications:
- [ ] "Property added" message
- [ ] "Property deleted" message
- [ ] "Added to favorites" message
- [ ] Error messages display

### 7. No Hardcoded Strings

#### Inspection Check:
Open React DevTools and inspect elements:
```
✓ No English text showing in Arabic mode
✓ No untranslated labels visible
✓ All visible text uses translation system
✓ Placeholders are translated
✓ Button labels are translated
✓ Tooltips are translated
```

### 8. Performance

#### Test: Language Switch Speed
- [ ] Switching language is instant (< 100ms)
- [ ] No page reload needed
- [ ] No visible flicker or lag
- [ ] UI responds immediately

#### Test: Page Load Time
- [ ] English loads in ~2 seconds
- [ ] Arabic loads in ~2 seconds
- [ ] Kurdish loads in ~2 seconds
- [ ] No significant difference between languages

### 9. Browser Compatibility

Test in multiple browsers:
- [ ] Chrome/Edge
- [ ] Firefox
- [ ] Safari (if available)
- [ ] Mobile Safari (if available)
- [ ] Mobile Chrome

#### Expected in all browsers:
- [ ] Language switching works
- [ ] localStorage is preserved
- [ ] All text displays correctly
- [ ] No console errors

### 10. Mobile Testing

#### Responsive Design Check:
- [ ] Language selector visible on mobile
- [ ] Text displays clearly at smaller sizes
- [ ] RTL layout works on mobile (if implemented)
- [ ] Touch interactions work smoothly
- [ ] Language persists on mobile

---

## Automated Testing Commands

### Check Translation File Integrity
```javascript
// Add to console after loading page:
import { validateTranslations } from '@/lib/translationUtils'

const result = validateTranslations()
console.log('Translation Validation:', result)
// Expected: { valid: true, missingKeys: [] }
```

### Export Translations for Review
```javascript
const { getTranslations } = useLanguageStore()

// In any component:
const allTranslations = getTranslations()
console.table(Object.keys(allTranslations))
```

### Check Language Detection
```javascript
// In browser console:
const language = localStorage.getItem('selectedLanguage')
console.log('Current language:', language)

// Expected: 'en' | 'ar' | 'sorani' | 'badini'
```

---

## Common Test Scenarios

### Scenario 1: First-Time User
1. Clear browser cache and cookies
2. Open application
3. Language should default to English
4. Select Arabic
5. Language should change and persist

### Scenario 2: Returning User
1. Close browser completely
2. Clear browser cache
3. Open application
4. If previously used Arabic, should show Arabic
5. If cache was cleared, should default to English

### Scenario 3: Cross-Tab Synchronization
1. Open app in Tab 1 with English
2. Open app in Tab 2 with English
3. Change Tab 1 to Arabic
4. Refresh Tab 2
5. Tab 2 should display Arabic

### Scenario 4: Team Testing
- [ ] English speaker tests English version
- [ ] Arabic speaker tests Arabic version
- [ ] Kurdish speaker tests Sorani version
- [ ] Kurdish speaker tests Badini version
- Collect feedback on translation accuracy

---

## Bug Checklist

### During Testing, Check For:
- [ ] Missing translations (blank text)
- [ ] Wrong translations (incorrect meaning)
- [ ] Untranslated strings (hardcoded English)
- [ ] Layout issues (text overflow)
- [ ] Character encoding problems (garbled text)
- [ ] Console errors (undefined translations)
- [ ] localStorage errors
- [ ] Performance issues
- [ ] RTL layout problems (if applicable)

---

## Reporting Issues

If you find a problem:

1. **Note the language** where issue occurs
2. **Note the page** where issue appears
3. **Note the exact text** that's problematic
4. **Check console** for errors (F12 → Console)
5. **Check localStorage** (F12 → Application → LocalStorage)

Create issue with:
```
Title: [Language] Issue on [Page]
Language: en / ar / sorani / badini
Page: Dashboard / Listings / Map / etc.
Issue: [Description]
Expected: [What should happen]
Actual: [What happens]
Screenshot: [Include if helpful]
```

---

## Testing Environments

### Local Development
```bash
# Start development server
npm run dev

# Open http://localhost:3000
# Test all features locally
```

### Production Build
```bash
# Build for production
npm run build

# Test production build
npm start
```

### Different Screen Sizes
- [ ] Desktop (1920x1080)
- [ ] Tablet (768x1024)
- [ ] Mobile (375x667)

---

## Success Criteria

The translation system is working correctly when:

✅ All 4 languages display correctly
✅ Text changes immediately when language is selected
✅ Language preference persists after refresh
✅ No hardcoded English strings visible
✅ All pages translate properly
✅ No console errors appear
✅ Layout adapts to different language lengths
✅ RTL works for Arabic and Kurdish (if implemented)
✅ Performance is smooth and responsive
✅ Mobile version works correctly

---

## Testing Timeline

### Phase 1: Quick Smoke Test (15 min)
- [ ] Switch between all 4 languages
- [ ] Check persistence
- [ ] Verify no errors in console

### Phase 2: Thorough Testing (45 min)
- [ ] Test all pages
- [ ] Test all components
- [ ] Check for missing translations
- [ ] Verify language persists

### Phase 3: Native Speaker Review (1-2 hours)
- [ ] Arabic speaker reviews Arabic text
- [ ] Kurdish speakers review Sorani/Badini
- [ ] Collect accuracy feedback
- [ ] Note any required adjustments

### Phase 4: Final Verification (30 min)
- [ ] Make any translation adjustments
- [ ] Re-test in all languages
- [ ] Verify all improvements applied
- [ ] Confirm ready for release

---

## Regression Testing

After any code changes:

1. [ ] Language switching still works
2. [ ] Storage still persists
3. [ ] No new untranslated strings
4. [ ] No console errors
5. [ ] Performance unchanged
6. [ ] All languages still display correctly

---

## Contact

For translation accuracy questions, consult:
- **Arabic**: Native Arabic speaker
- **Kurdish Sorani**: Sorani-native speaker
- **Kurdish Badini**: Badini-native speaker
- **General**: Lead developer
