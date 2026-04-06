/**
 * RTL Utility Functions and Components
 * Provides consistent RTL/LTR handling across the application
 */

import { useLanguageStore } from '../lib/data'

/**
 * Hook to get RTL state and positioning utilities
 * @returns {Object} - { isRtl, getLeftRightClass, getMarginClass, getPaddingClass, getTextAlign }
 */
export const useRTL = () => {
  const { dir } = useLanguageStore()
  const isRtl = dir === 'rtl'

  return {
    isRtl,
    dir,
    // Position utilities for absolute positioning
    getAbsolutePositionClass: (position, value = '') => {
      // Usage: getAbsolutePositionClass('left/right', '3') returns 'left-3' or 'right-3'
      if (isRtl && position === 'left') return `right-${value}`
      if (isRtl && position === 'right') return `left-${value}`
      return `${position}-${value}`
    },
    // Get conditional left/right class
    getLeftRightClass: (leftClass, rightClass) => {
      return isRtl ? rightClass : leftClass
    },
    // Get margin class (ml becomes me, mr becomes ms)
    getMarginClass: (type, value) => {
      // type: 'left'/'right'/'inline-start'/'inline-end'
      if (isRtl) {
        if (type === 'left') return `me-${value}`
        if (type === 'right') return `ms-${value}`
      } else {
        if (type === 'left') return `ml-${value}`
        if (type === 'right') return `mr-${value}`
      }
      return `m${type === 'left' ? 's' : 'e'}-${value}`
    },
    // Get padding class
    getPaddingClass: (type, value) => {
      if (isRtl) {
        if (type === 'left') return `pe-${value}`
        if (type === 'right') return `ps-${value}`
      } else {
        if (type === 'left') return `pl-${value}`
        if (type === 'right') return `pr-${value}`
      }
      return `p${type === 'left' ? 's' : 'e'}-${value}`
    },
    // Get text alignment
    getTextAlign: (type = 'start') => {
      if (type === 'start') return isRtl ? 'text-right' : 'text-left'
      if (type === 'end') return isRtl ? 'text-left' : 'text-right'
      return type === 'left' ? 'text-left' : 'text-right'
    },
    // Get flex direction for carousel controls
    getCarouselDirection: () => ({
      prev: isRtl ? 'right-4' : 'left-4',
      next: isRtl ? 'left-4' : 'right-4',
      prevIcon: isRtl ? 'rotate-180' : '',
      nextIcon: isRtl ? 'rotate-180' : ''
    })
  }
}

/**
 * Component for RTL-aware search icon positioning
 */
export const RTLSearchIcon = ({ Icon = null, size = 16, className = '' }) => {
  const { isRtl } = useRTL()
  
  if (!Icon) return null
  
  return (
    <Icon 
      size={size} 
      className={`absolute ${isRtl ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none ${className}`}
    />
  )
}

/**
 * Component for RTL-aware clear button positioning
 */
export const RTLClearButton = ({ Icon = null, onClick, size = 13 }) => {
  const { isRtl } = useRTL()
  
  if (!Icon) return null
  
  return (
    <button 
      onClick={onClick}
      className={`absolute ${isRtl ? 'left-2.5' : 'right-2.5'} top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600`}
    >
      <Icon size={size} />
    </button>
  )
}

/**
 * Component for RTL-aware carousel arrow positioning
 */
export const RTLCarouselArrow = ({ Icon, direction = 'prev', size = 28, onClick, disabled = false }) => {
  const { isRtl } = useRTL()
  
  const isLeft = (isRtl && direction === 'next') || (!isRtl && direction === 'prev')
  const position = isLeft ? 'left-4' : 'right-4'
  const shouldRotate = isRtl ? 'rotate-180' : ''
  
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`absolute ${position} top-1/2 -translate-y-1/2 p-3 bg-white/20 hover:bg-white/40 text-white rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed z-40`}
    >
      <Icon size={size} className={shouldRotate} />
    </button>
  )
}

/**
 * Component for RTL-aware delete/close button on cards
 */
export const RTLDeleteButton = ({ Icon, onClick, disabled = false }) => {
  const { isRtl } = useRTL()
  
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`absolute top-1 ${isRtl ? 'left-1' : 'right-1'} p-1 bg-red-500 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      <Icon size={12} />
    </button>
  )
}
