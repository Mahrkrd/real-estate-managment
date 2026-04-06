/**
 * Centralized listing-type color + icon config.
 * This is the single source of truth — used by MapPage markers,
 * PropertyCard, PropertyListItem, and any other UI that needs
 * to apply a consistent per-type color accent.
 */

export const LISTING_TYPE_CONFIG = {
  'House': {
    color: '#16A34A',
    iconPath: '<path d="M18 9L11 15V23H15V18H21V23H25V15Z" fill="white"/>',
  },
  'Villa': {
    color: '#0D9488',
    iconPath: '<path d="M18 9L11 14V18H25V14L18 9Z" fill="white"/><rect x="12" y="18" width="3" height="5" fill="white"/><rect x="21" y="18" width="3" height="5" fill="white"/><rect x="15" y="18" width="6" height="5" fill="white"/>',
  },
  'Chalet': {
    color: '#0891B2',
    iconPath: '<path d="M18 8L9 23H27L18 8Z" fill="white"/><rect x="16" y="18" width="4" height="5" fill="white" rx="0.5"/>',
  },
  'Duplex': {
    color: '#6366F1',
    iconPath: '<rect x="9" y="11" width="7" height="12" fill="white" rx="0.5"/><rect x="20" y="11" width="7" height="12" fill="white" rx="0.5"/><rect x="9" y="23" width="18" height="2" fill="white"/>',
  },
  'Townhouse': {
    color: '#2563EB',
    iconPath: '<rect x="10" y="14" width="4" height="10" fill="white" rx="0.5"/><rect x="22" y="14" width="4" height="10" fill="white" rx="0.5"/><rect x="16" y="11" width="4" height="13" fill="white" rx="0.5"/>',
  },
  'Building': {
    color: '#F97316',
    iconPath: '<rect x="11" y="8" width="14" height="16" fill="white" rx="0.5"/><rect x="13" y="10" width="2" height="2" fill="#F97316" rx="0.3"/><rect x="17" y="10" width="2" height="2" fill="#F97316" rx="0.3"/><rect x="21" y="10" width="2" height="2" fill="#F97316" rx="0.3"/><rect x="13" y="14" width="2" height="2" fill="#F97316" rx="0.3"/><rect x="17" y="14" width="2" height="2" fill="#F97316" rx="0.3"/><rect x="21" y="14" width="2" height="2" fill="#F97316" rx="0.3"/><rect x="16" y="21" width="4" height="3" fill="#F97316" rx="0.3"/>',
  },
  'Warehouse': {
    color: '#D97706',
    iconPath: '<path d="M9 15L18 9L27 15V24H9Z" fill="white"/><rect x="14" y="17" width="8" height="7" fill="#D97706" rx="0.5"/>',
  },
  'Hotel': {
    color: '#B45309',
    iconPath: '<rect x="10" y="8" width="4" height="16" fill="white" rx="0.5"/><rect x="22" y="8" width="4" height="16" fill="white" rx="0.5"/><rect x="13" y="15" width="10" height="2" fill="white" rx="0.5"/>',
  },
  'Mall': {
    color: '#CA8A04',
    iconPath: '<path d="M10 24H26V14C26 10 22 8 18 8C14 8 10 10 10 14Z" fill="white"/><rect x="15" y="17" width="6" height="7" fill="#CA8A04" rx="0.5"/>',
  },
  'Garage': {
    color: '#64748B',
    iconPath: '<rect x="10" y="13" width="16" height="11" fill="white" rx="1"/><path d="M13 10H23L26 13H10Z" fill="white"/><rect x="13" y="16" width="5" height="4" fill="#64748B" rx="0.5"/>',
  },
  'Land': {
    color: '#A16207',
    iconPath: '<path d="M10 20C12 14 16 11 18 12C20 11 24 14 26 20Z" fill="white"/><rect x="9" y="20" width="18" height="3" fill="white" rx="0.5"/>',
  },
  'Farm': {
    color: '#4D7C0F',
    iconPath: '<line x1="18" y1="23" x2="18" y2="13" stroke="white" stroke-width="1.5"/><path d="M18 19C17 19 14 17 14 14C14 11 16 9 18 9C20 9 22 11 22 14C22 17 19 19 18 19Z" fill="white"/>',
  },
  'Commercial Land': {
    color: '#92400E',
    iconPath: '<rect x="9" y="11" width="18" height="13" fill="white" rx="0.5"/><line x1="9" y1="18" x2="27" y2="18" stroke="#92400E" stroke-width="1"/><line x1="15" y1="11" x2="15" y2="24" stroke="#92400E" stroke-width="1"/><line x1="21" y1="11" x2="21" y2="24" stroke="#92400E" stroke-width="1"/>',
  },
  'Garden': {
    color: '#166534',
    iconPath: '<circle cx="18" cy="12" r="6" fill="white"/><circle cx="14" cy="16" r="4" fill="white"/><circle cx="22" cy="16" r="4" fill="white"/><rect x="17" y="19" width="2" height="5" fill="white"/>',
  },
  'Apartment': {
    color: '#7C3AED',
    iconPath: '<rect x="13" y="8" width="10" height="16" fill="white" rx="0.5"/><rect x="15" y="10" width="2" height="2" fill="#7C3AED" rx="0.3"/><rect x="19" y="10" width="2" height="2" fill="#7C3AED" rx="0.3"/><rect x="15" y="14" width="2" height="2" fill="#7C3AED" rx="0.3"/><rect x="19" y="14" width="2" height="2" fill="#7C3AED" rx="0.3"/><rect x="16" y="21" width="4" height="3" fill="#7C3AED" rx="0.3"/>',
  },
  'Studio': {
    color: '#9333EA',
    iconPath: '<rect x="10" y="10" width="16" height="14" fill="white" rx="1"/><rect x="13" y="13" width="10" height="7" fill="#9333EA" rx="0.5"/>',
  },
  'Penthouse': {
    color: '#C026D3',
    iconPath: '<rect x="12" y="13" width="12" height="11" fill="white" rx="0.5"/><rect x="15" y="11" width="6" height="2" fill="white" rx="0.5"/><path d="M18 8L16 11H20Z" fill="white"/><rect x="16" y="21" width="4" height="3" fill="#C026D3" rx="0.3"/>',
  },
  'Loft': {
    color: '#DB2777',
    iconPath: '<rect x="10" y="12" width="16" height="12" fill="white" rx="0.5"/><path d="M10 12L18 17L26 12" stroke="#DB2777" stroke-width="1.5" fill="none"/><rect x="15" y="19" width="6" height="5" fill="#DB2777" rx="0.5"/>',
  },
  'Office': {
    color: '#0369A1',
    iconPath: '<rect x="11" y="14" width="14" height="10" fill="white" rx="1"/><path d="M14 14V12C14 11 15 10 16 10H20C21 10 22 11 22 12V14" fill="none" stroke="white" stroke-width="1.5"/><line x1="11" y1="18" x2="25" y2="18" stroke="#0369A1" stroke-width="1"/>',
  },
  'Shop': {
    color: '#E11D48',
    iconPath: '<rect x="10" y="15" width="16" height="9" fill="white" rx="0.5"/><path d="M10 15L13 9H23L26 15Z" fill="white"/><rect x="15" y="18" width="6" height="6" fill="#E11D48" rx="0.5"/>',
  },
  'Clinic': {
    color: '#DC2626',
    iconPath: '<path d="M16 9H20V13H24V17H20V21H16V17H12V13H16Z" fill="white"/>',
  },
  'Restaurant': {
    color: '#C2410C',
    iconPath: '<line x1="13" y1="8" x2="13" y2="24" stroke="white" stroke-width="1.5"/><line x1="11" y1="10" x2="13" y2="13" stroke="white" stroke-width="1.2"/><line x1="15" y1="10" x2="13" y2="13" stroke="white" stroke-width="1.2"/><line x1="19" y1="8" x2="19" y2="24" stroke="white" stroke-width="1.5"/><line x1="23" y1="8" x2="23" y2="24" stroke="white" stroke-width="1.5"/><path d="M19 8C19 12 23 12 23 8" fill="none" stroke="white" stroke-width="1.2"/>',
  },
  'Salon': {
    color: '#BE185D',
    iconPath: '<path d="M13 8L18 16L23 8" stroke="white" stroke-width="1.5" fill="none"/><path d="M13 23L18 16L23 23" stroke="white" stroke-width="1.5" fill="none"/><circle cx="12.5" cy="9" r="2" fill="white"/><circle cx="12.5" cy="22" r="2" fill="white"/>',
  },
  'Gym': {
    color: '#B91C1C',
    iconPath: '<rect x="10" y="14" width="3" height="6" fill="white" rx="1"/><rect x="13" y="12" width="2" height="10" fill="white" rx="1"/><rect x="15" y="15" width="6" height="4" fill="white" rx="0.5"/><rect x="21" y="12" width="2" height="10" fill="white" rx="1"/><rect x="23" y="14" width="3" height="6" fill="white" rx="1"/>',
  },
  'Storage': {
    color: '#78716C',
    iconPath: '<rect x="10" y="16" width="16" height="8" fill="white" rx="0.5"/><path d="M10 16L18 12L26 16Z" fill="white"/><line x1="18" y1="12" x2="18" y2="24" stroke="#78716C" stroke-width="1"/>',
  },
}

export const TYPE_CONFIG_FALLBACK = {
  color: '#10B981',
  iconPath: '<circle cx="18" cy="16" r="5" fill="white"/>',
}

/** Returns the full config object for a listing type (color + iconPath). */
export const getTypeConfig = (typeName) =>
  LISTING_TYPE_CONFIG[typeName] || TYPE_CONFIG_FALLBACK

/** Returns just the hex color string for a listing type. */
export const getTypeColor = (typeName) =>
  (LISTING_TYPE_CONFIG[typeName] || TYPE_CONFIG_FALLBACK).color

/**
 * Converts a hex color + alpha to an rgba() string.
 * @param {string} hex  - e.g. '#7C3AED'
 * @param {number} alpha - 0–1
 */
export const hexToRgba = (hex, alpha) => {
  if (!hex || hex.length < 7) return `rgba(0,0,0,${alpha})`
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
}
