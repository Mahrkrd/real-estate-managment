# Translation Keys Quick Reference

## Navigation (6 keys)
```
dashboard       → Navigation link to dashboard
listings        → Navigation link to listings
map             → Navigation link to map
favorites       → Navigation link to favorites
sold            → Navigation link to sold properties
admins          → Navigation link to admin panel
```

## Actions (17 keys)
```
logout              → User logout
addProperty         → Add new property
viewOnMap           → View property on map
markAsSold          → Mark property as sold
unmarkSold          → Remove sold status
delete              → Delete action
edit                → Edit action
save                → Save changes
cancel              → Cancel action
close               → Close dialog
search              → Search action
filter              → Filter action
reset               → Reset filters
add                 → Add generic action
remove              → Remove action
view                → View details
details             → Show details
removeFromFavorites → Remove from favorites
```

## Property Details (22 keys)
```
title           → Property title/name
type            → Property type (house, villa, land)
status          → Property status (for sale, for rent)
price           → Property price
area            → Property area (land size)
areaNumber      → Area measurement number
rooms           → Number of rooms
bedrooms        → Number of bedrooms
bathrooms       → Number of bathrooms
floors          → Number of floors
yearBuilt       → Year built
facing          → Direction facing (north, south, etc)
city            → City location
owner           → Property owner
phone           → Owner phone number
lastPrice       → Previous price
description     → Property description
images          → Property images
addedBy         → Added by (username)
dateAdded       → Date property was added
forSale         → For sale status
forRent         → For rent status
sold            → Sold status
```

## Dashboard (8 keys)
```
title               → Dashboard page title
welcome             → Welcome message
totalProperties     → Total properties count label
activeListings      → Active listings label
favorites           → Favorites count label
sold                → Sold properties label
recentActivity      → Recent activity section
statistics          → Statistics section
overview            → Overview section
```

## Listings (7 keys)
```
title           → Listings page title
noProperties    → No properties found message
noFavorites     → No favorites message
noSold          → No sold properties message
grid            → Grid view label
list            → List view label
sortBy          → Sort by label
filterBy        → Filter by label
propertyCount   → Property count label
```

## Map (10 keys)
```
title                   → Map page title
zoomIn                  → Zoom in button
zoomOut                 → Zoom out button
center                  → Center map button
addMarker               → Add marker instruction
clickToPlace            → Click to place marker instruction
newPropertyLocation     → New property location label
propertyDetails         → Property details label
coordinates             → Coordinates label
latitude                → Latitude label
longitude               → Longitude label
```

## Forms (15+ keys)
```
addNewProperty              → Add new property form
editProperty                → Edit property form
selectType                  → Select property type dropdown
selectStatus                → Select status dropdown
selectCity                  → Select city dropdown
selectFacing                → Select facing direction dropdown
uploadImages                → Upload images label
maxImages                   → Maximum images label
imageCounter                → Image count label (e.g., "1 of 5")
of                          → "of" in image counter
validation.required         → Field required message
validation.invalidPrice     → Invalid price message
validation.invalidArea      → Invalid area message
validation.selectImage      → Select image message
```

## Modals (7 keys)
```
confirmDelete           → Confirm delete dialog title
deleteWarning           → Warning text before deletion
markAsSoldTitle         → Mark as sold dialog title
enterFinalPrice         → Final price input label
cityProperties          → City properties list modal
close                   → Close button
confirm                 → Confirm button
```

## Messages (12+ keys)
```
success                 → Generic success message
error                   → Generic error message
warning                 → Generic warning message
info                    → Generic info message
propertyAdded           → Property added successfully
propertyUpdated         → Property updated successfully
propertyDeleted         → Property deleted successfully
markedAsSold            → Marked as sold message
unmarkedSold            → Unmarked as sold message
addedToFavorites        → Added to favorites message
removedFromFavorites    → Removed from favorites message
loadingMap              → Map loading message
```

## Pagination (4 keys)
```
next        → Next page button
previous    → Previous page button
page        → Page label
of          → "of" in "Page X of Y"
```

## User (6 keys)
```
name        → User name
email       → User email
role        → User role
superAdmin  → Super admin role
admin       → Admin role
profile     → User profile
```

---

## Usage Examples

### Basic Usage
```jsx
const { t } = useLanguageStore()
<h1>{t('navigation.dashboard')}</h1>  // Dashboard
<button>{t('actions.save')}</button>  // Save
```

### Dynamic Content
```jsx
const property = { bedrooms: 3, bathrooms: 2 }
<p>{t('property.bedrooms')}: {property.bedrooms}</p>  // Bedrooms: 3
<p>{t('property.bathrooms')}: {property.bathrooms}</p>  // Bathrooms: 2
```

### Conditional Messages
```jsx
if (success) {
  toast.success(t('messages.propertyAdded'))  // Property added successfully
} else if (error) {
  toast.error(t('messages.error'))  // Error
}
```

### Form Validation
```jsx
if (!price) {
  setError(t('forms.validation.required'))  // This field is required
}
```

### Language Switching
```jsx
const { language, setLanguage } = useLanguageStore()

<select onChange={(e) => setLanguage(e.target.value)}>
  <option value="en">English</option>
  <option value="ar">العربية</option>
  <option value="sorani">سۆرانی</option>
  <option value="badini">بادینی</option>
</select>
```

---

## Language Codes

| Language | Code |
|----------|------|
| English | `en` |
| العربية (Arabic) | `ar` |
| سۆرانی (Kurdish Sorani) | `sorani` |
| بادینی (Kurdish Badini) | `badini` |

---

## Tips

1. **Always use dot notation** → `t('category.key')`
2. **Never hardcode strings** → Use `t()` for all text
3. **Organize by category** → Similar keys grouped together
4. **Check the README** → See full translations at `/frontend/src/locales/README.md`
5. **Test in all languages** → Ensure all 4 languages display correctly

---

## Finding Keys

**By Component/Page:**
```
navigation.*    → Menu links
actions.*       → Buttons
property.*      → Property information
dashboard.*     → Dashboard page
listings.*      → Listings page
map.*           → Map features
forms.*         → Form fields
modals.*        → Dialog content
messages.*      → Notifications
pagination.*    → Page numbers
user.*          → User-related
```

**By Type:**
```
*.title         → Page/Dialog titles
*.label         → Field labels
*.button        → Button text
*.message       → Messages/notifications
*.placeholder   → Input placeholders
```

---

## Common Patterns

### Page Headers
```jsx
<h1>{t('navigation.dashboard')}</h1>
<h1>{t('navigation.listings')}</h1>
<h1>{t('navigation.map')}</h1>
```

### Buttons
```jsx
<button>{t('actions.save')}</button>
<button>{t('actions.cancel')}</button>
<button>{t('actions.delete')}</button>
```

### Labels
```jsx
<label>{t('property.price')}</label>
<label>{t('property.area')}</label>
<label>{t('property.city')}</label>
```

### Messages
```jsx
toast.success(t('messages.propertyAdded'))
toast.error(t('messages.error'))
toast.warning(t('messages.warning'))
```

### Forms
```jsx
<input placeholder={t('property.title')} />
<select>{t('forms.selectCity')}</select>
<button>{t('actions.submit')}</button>
```

---

## Need Help?

- **Full documentation**: See `TRANSLATION_GUIDE.md`
- **All language strings**: See `/frontend/src/locales/`
- **Code examples**: See any page using `useLanguageStore()`
- **Implementation guide**: See `TRANSLATION_GUIDE.md`
