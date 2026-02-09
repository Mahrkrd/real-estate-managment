// Translation loader utility
// This file provides helpers to work with translation files

import enTranslations from '../locales/en.json'
import arTranslations from '../locales/ar.json'
import soraniTranslations from '../locales/ku-sorani.json'
import badiniTranslations from '../locales/ku-badini.json'

export const translationFiles = {
  en: enTranslations,
  ar: arTranslations,
  sorani: soraniTranslations,
  badini: badiniTranslations
}

/**
 * Get a nested translation value using dot notation
 * @param {object} translations - Translation object
 * @param {string} key - Key path (e.g., 'navigation.dashboard')
 * @param {string} fallback - Fallback text if key not found
 * @returns {string} Translated text or fallback
 */
export const getTranslation = (translations, key, fallback = key) => {
  return key.split('.').reduce((obj, k) => obj?.[k], translations) || fallback
}

/**
 * Get all translations for a category
 * @param {object} translations - Translation object
 * @param {string} category - Category name (e.g., 'navigation')
 * @returns {object} Category translations
 */
export const getCategory = (translations, category) => {
  return translations[category] || {}
}

/**
 * Validate that all required keys exist in all language files
 * @returns {object} Validation results
 */
export const validateTranslations = () => {
  const enKeys = new Set(getAllKeys(enTranslations))
  const results = {
    valid: true,
    missingKeys: {}
  }

  Object.entries(translationFiles).forEach(([lang, translations]) => {
    if (lang === 'en') return

    const langKeys = new Set(getAllKeys(translations))
    const missing = [...enKeys].filter(key => !langKeys.has(key))

    if (missing.length > 0) {
      results.valid = false
      results.missingKeys[lang] = missing
    }
  })

  return results
}

/**
 * Get all keys in a translation object (recursive)
 */
const getAllKeys = (obj, prefix = '') => {
  const keys = []
  Object.entries(obj).forEach(([key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      keys.push(...getAllKeys(value, fullKey))
    } else {
      keys.push(fullKey)
    }
  })
  return keys
}

/**
 * Export translations as a flat object for easy access
 */
export const flattenTranslations = (translations) => {
  const flat = {}
  const flatten = (obj, prefix = '') => {
    Object.entries(obj).forEach(([key, value]) => {
      const fullKey = prefix ? `${prefix}.${key}` : key
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        flatten(value, fullKey)
      } else {
        flat[fullKey] = value
      }
    })
  }
  flatten(translations)
  return flat
}
