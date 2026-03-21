'use client'

import { useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuthStore } from '../lib/auth'
import { useLanguageStore } from '../lib/data'
import { LogOut, ChevronDown, Globe } from 'lucide-react'

const TopBar = () => {
  const router = useRouter()
  const pathname = usePathname()
  const { user, logout, canUseLanguage } = useAuthStore()
  const { language, setLanguage, t, dir } = useLanguageStore()
  const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState(false)
  const isRtl = dir === 'rtl'

  const allLanguages = [
    { code: 'badini', name: 'Badini', flag: '🇮🇶' },
    { code: 'sorani', name: 'Sorani', flag: '🇮🇶' },
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
    { code: 'tr', name: 'Turkish', flag: '🇹🇷' }
  ]

  // Only show languages the admin has access to
  const languages = allLanguages.filter(l => canUseLanguage(l.code))

  // Get page name from pathname and translate it
  const getPageTitle = () => {
    if (!pathname) return t('navigation.dashboard')
    
    const path = pathname.slice(1)
    
    // Handle dynamic routes (e.g., /super-admin/admins/3 -> /super-admin/admins)
    const segments = path.split('/')
    const cleanedPath = segments.filter(s => !s.match(/^\d+$/)).join('/')
    
    const translationKey = `navigation.${cleanedPath || 'dashboard'}`
    const translated = t(translationKey)
    
    // If translation key is returned as-is (not found), provide fallback
    if (translated === translationKey || translated.toUpperCase() === translationKey.toUpperCase()) {
      // Try to create a readable title from the path
      const lastSegment = segments[segments.length - 2] || segments[segments.length - 1] || 'dashboard'
      return lastSegment.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
    }
    
    return translated
  }

  const handleLogout = () => {
    logout()
    router.push('/login')
  }

  const handleLanguageSelect = (lang) => {
    setLanguage(lang.code)
    setIsLanguageDropdownOpen(false)
  }

  const currentLanguageName = languages.find(l => l.code === language)?.name || 'English'

  return (
    <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-2.5">
        <div className="flex items-center justify-between" dir={dir}>
          {/* Page title area */}
          <div className="flex items-center gap-3">
            {/* Mobile spacing for menu button */}
            <div className="w-10 md:w-0 overflow-hidden"></div>
            <h1 className="text-base font-bold text-gray-900 tracking-tight uppercase">
              {getPageTitle()}
            </h1>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4">
            {/* Language Selector */}
            <div className="relative">
              <button
                onClick={() => setIsLanguageDropdownOpen(!isLanguageDropdownOpen)}
                className="flex items-center gap-1.5 p-2 text-gray-500 hover:text-primary rounded-xl hover:bg-primary/5 transition-all outline-none active:scale-95"
              >
                <Globe size={18} />
                <span className="hidden sm:block text-xs font-bold uppercase tracking-wide">{currentLanguageName}</span>
                <ChevronDown size={14} className={`transition-transform duration-300 ${isLanguageDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Language Dropdown */}
              {isLanguageDropdownOpen && (
                <div className="absolute end-0 mt-2 w-52 bg-white rounded-xl shadow-xl shadow-black/10 border border-gray-100 p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="space-y-0.5">
                    <p className="px-3 py-1.5 text-[9px] font-bold text-gray-400 uppercase tracking-wider">{t('settings.language_settings') || 'System Language'}</p>
                    {languages.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => handleLanguageSelect(lang)}
                        className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-all duration-200 ${language === lang.code
                          ? 'bg-primary text-white shadow-md shadow-primary/20'
                          : 'text-gray-700 hover:bg-gray-50 font-medium'
                          }`}
                      >
                        <div className="flex items-center gap-2.5 flex-1">
                          <span className="text-lg">{lang.flag}</span>
                          <span className="text-xs">{lang.name}</span>
                        </div>
                        {language === lang.code && (
                          <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Overlay to close dropdown when clicking outside */}
              {isLanguageDropdownOpen && (
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsLanguageDropdownOpen(false)}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

export default TopBar
