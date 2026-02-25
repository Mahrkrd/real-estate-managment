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
  const { language, setLanguage, t } = useLanguageStore()
  const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState(false)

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
    <header className="bg-white border-b border-gray-200 shadow-sm">
      <div className="flex items-center justify-between px-6 py-4">
        {/* Page title area */}
        <div className="flex items-center space-x-4">
          {/* Mobile spacing for menu button */}
          <div className="w-10 md:w-0"></div>
          <h1 className="text-xl font-semibold text-text capitalize">
            {getPageTitle()}
          </h1>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-4">
          {/* Language Selector */}
          <div className="relative">
            <button
              onClick={() => setIsLanguageDropdownOpen(!isLanguageDropdownOpen)}
              className="flex items-center space-x-2 p-2 text-gray-500 hover:text-primary rounded-xl hover:bg-gray-100 transition-colors"
            >
              <Globe size={20} />
              <span className="hidden sm:block text-sm font-medium">{currentLanguageName}</span>
              <ChevronDown size={16} className={`transition-transform ${isLanguageDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Language Dropdown */}
            {isLanguageDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-200 z-50">
                <div className="py-2">
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => handleLanguageSelect(lang)}
                      className={`w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-gray-50 transition-colors ${language === lang.code ? 'bg-primary/5 text-primary border-l-3 border-primary' : 'text-gray-700'
                        }`}
                    >
                      <div className="flex items-center space-x-3 flex-1">
                        <span className="text-lg">{lang.flag}</span>
                        <span className="font-semibold">{lang.name}</span>
                      </div>
                      {language === lang.code && (
                        <span className="w-2 h-2 bg-primary rounded-full"></span>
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

          {/* User info & logout */}
          <div className="flex items-center space-x-3">
            <div className="hidden md:block text-right">
              <p className="text-sm font-medium text-text">{user?.name}</p>
              <p className="text-xs text-gray-500 capitalize">
                {user?.role?.replace('_', ' ')}
              </p>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-white bg-accent rounded-2xl shadow-md hover:bg-accent-600 hover:shadow-lg transition-all duration-200"
            >
              <LogOut size={16} />
              <span className="hidden sm:block">{t('actions.logout')}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}

export default TopBar
