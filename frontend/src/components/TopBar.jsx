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

  const languages = [
    { code: 'badini', name: 'Badini', flag: '🇮🇶' },
    { code: 'sorani', name: 'Sorani', flag: '🇮🇶' },
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
    { code: 'tr', name: 'Turkish', flag: '🇹🇷' }
  ].filter(lang => {
    if (user?.role === 'super_admin') return true
    return canUseLanguage(lang.code)
  })

  // Get page name from pathname and translate it
  const getPageTitle = () => {
    const page = pathname?.slice(1) || 'dashboard'
    const translationKey = `navigation.${page}`
    return t(translationKey)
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
      <div className="max-w-[1920px] mx-auto px-4 sm:px-8 py-5">
        <div className="flex items-center justify-between" dir={dir}>
          {/* Page title area */}
          <div className="flex items-center gap-4">
            {/* Mobile spacing for menu button */}
            <div className="w-10 md:w-0 overflow-hidden"></div>
            <h1 className="text-xl font-black text-gray-900 tracking-tight uppercase">
              {getPageTitle()}
            </h1>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4">
            {/* Language Selector */}
            <div className="relative">
              <button
                onClick={() => setIsLanguageDropdownOpen(!isLanguageDropdownOpen)}
                className="flex items-center gap-2 p-2.5 text-gray-500 hover:text-primary rounded-2xl hover:bg-primary/5 transition-all outline-none active:scale-95"
              >
                <div className="p-2 bg-gray-50 rounded-xl group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                  <Globe size={20} />
                </div>
                <span className="hidden sm:block text-xs font-black uppercase tracking-widest">{currentLanguageName}</span>
                <ChevronDown size={16} className={`transition-transform duration-500 ${isLanguageDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Language Dropdown */}
              {isLanguageDropdownOpen && (
                <div className="absolute end-0 mt-3 w-64 bg-white rounded-3xl shadow-2xl shadow-black/10 border border-gray-100 p-3 z-50 animate-in fade-in slide-in-from-top-2 duration-500">
                  <div className="space-y-1.5">
                    <p className="px-4 py-2 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">{t('settings.language_settings') || 'System Language'}</p>
                    {languages.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => handleLanguageSelect(lang)}
                        className={`w-full flex items-center justify-between px-4 py-3.5 text-sm rounded-[1.25rem] transition-all duration-300 ${language === lang.code
                          ? 'bg-primary text-white shadow-xl shadow-primary/30 transform scale-[1.02]'
                          : 'text-gray-700 hover:bg-gray-50 font-bold'
                          }`}
                      >
                        <div className="flex items-center gap-4 flex-1">
                          <span className="text-2xl drop-shadow-sm">{lang.flag}</span>
                          <span className="tracking-tight">{lang.name}</span>
                        </div>
                        {language === lang.code && (
                          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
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
