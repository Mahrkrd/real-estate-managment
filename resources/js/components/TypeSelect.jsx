/**
 * TypeSelect — dynamic listing type dropdown driven by the database.
 *
 * Props:
 *   value             : current type name string (e.g. "House")
 *   onChange          : (typeName, typeObj) => void
 *   className         : extra CSS classes for the <select>
 *   required          : bool
 *   showAll           : bool — prepend an "All Types" option (for filters)
 *   allLabel          : string — label for the "All" option (default "All Types")
 *   excludeSubunits   : bool — only show main listing types (no Apartment/Office inside building)
 *   onlySubunits      : bool — only show sub-unit types (Apartment, Office, Shop for inside buildings)
 */

import { useEffect } from 'react'
import { useListingTypeStore, groupTypesByCategory, useLanguageStore } from '../lib/data'

const CATEGORY_KEYS = {
  residential: 'listingTypes.residential',
  commercial:  'listingTypes.commercial',
  land:        'listingTypes.landCategory',
}

export default function TypeSelect({
  value,
  onChange,
  className = '',
  required = false,
  showAll = false,
  allLabel = 'All Types',
  disabled = false,
  excludeSubunits = false,
  onlySubunits = false,
}) {
  const { types, isLoaded, fetchTypes, getMainTypes, getSubunitTypes } = useListingTypeStore()
  const { t } = useLanguageStore()

  useEffect(() => {
    if (!isLoaded) fetchTypes()
  }, [isLoaded, fetchTypes])

  // Filter types based on props
  let filteredTypes = types
  if (excludeSubunits && !onlySubunits) {
    filteredTypes = getMainTypes()
  } else if (onlySubunits && !excludeSubunits) {
    filteredTypes = getSubunitTypes()
  }
  
  const grouped = groupTypesByCategory(filteredTypes)

  const handleChange = (e) => {
    const name = e.target.value
    const found = filteredTypes.find(item => item.name === name)
    onChange(name, found || null)
  }

  return (
    <select
      value={value || ''}
      onChange={handleChange}
      required={required}
      disabled={disabled || !isLoaded}
      className={className}
    >
      {showAll && <option value="">{allLabel}</option>}
      {!isLoaded && <option disabled>{t('status.loading')}</option>}
      {Object.entries(grouped).map(([cat, items]) =>
        items.length > 0 ? (
          <optgroup key={cat} label={t(CATEGORY_KEYS[cat]) || cat}>
            {items.map(typeItem => (
              <option key={typeItem.id} value={typeItem.name}>
                {t(`property.${typeItem.name.toLowerCase()}`) || typeItem.name}
              </option>
            ))}
          </optgroup>
        ) : null
      )}
    </select>
  )
}
