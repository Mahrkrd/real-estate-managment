'use client'

import { useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuthStore } from '../lib/auth'
import { useLanguageStore } from '../lib/data'
import {
  LayoutDashboard,
  Map,
  Building,
  Users,
  Menu,
  X,
  CheckCircle,
  Heart,
  Archive,
  FileText,
  Receipt,
  Settings,
  LogOut
} from 'lucide-react'

const Sidebar = () => {
  const router = useRouter()
  const pathname = usePathname()
  const { user, canSee, logout } = useAuthStore()
  const { t, dir } = useLanguageStore()
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const isRtl = dir === 'rtl'

  const navigation = [
    ...(user?.role === 'super_admin' ? [{ name: t('navigation.admins') || 'Admins', id: 'admin-management', icon: Users, href: '/super-admin/admins' }] : []),
    { name: t('navigation.dashboard') || 'Dashboard', id: 'dashboard', icon: LayoutDashboard, href: '/dashboard' },
    { name: t('navigation.map') || 'Map', id: 'map', icon: Map, href: '/map' },
    { name: t('navigation.listings') || 'Listings', id: 'listings', icon: Building, href: '/listings' },
    { name: t('navigation.clients') || 'Clients', id: 'clients', icon: Users, href: '/clients' },
    { name: t('navigation.archive') || 'Archive', id: 'archive', icon: Archive, href: '/archive' },
    { name: t('navigation.contracts-archive') || 'Contracts', id: 'contracts', icon: FileText, href: '/contracts-archive' },
    { name: t('navigation.favorites') || 'Favorites', id: 'favorites', icon: Heart, href: '/favorites' },
    { name: 'پێزانینێن نڤیسینگەهێ', id: 'settings', icon: Settings, href: '/settings' },
  ].filter(item => {
    // Super Admin sees everything EXCEPT personal settings
    if (user?.role === 'super_admin') {
      if (item.id === 'settings') return false
      return true
    }

    // Admin management is only for super admins (already handled by role check above, but for clarity)
    if (item.id === 'admin-management') return false

    // Settings available to all logged in admins
    if (item.id === 'settings') return true

    // Check page permission
    return canSee(item.id)
  })

  const handleNavigation = (href) => {
    router.push(href)
    setIsMobileOpen(false)
  }

  return (
    <>
      {/* Mobile menu button */}
      <div className={`md:hidden fixed top-4 ${isRtl ? 'right-4' : 'left-4'} z-50`}>
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="p-2 rounded-xl bg-primary text-white shadow-lg focus:ring-2 focus:ring-primary/20 transition-all outline-none"
        >
          {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Overlay for mobile */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden animate-in fade-in duration-300"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        dir={dir}
        className={`
        fixed md:relative inset-y-0 ${isRtl ? 'right-0' : 'left-0'} z-40 w-64 bg-primary transform transition-transform duration-300 ease-in-out shadow-2xl md:shadow-none
        ${isMobileOpen ? 'translate-x-0' : (isRtl ? 'translate-x-full' : '-translate-x-full')}
        md:translate-x-0 md:block ${isRtl ? 'border-l' : 'border-r'} border-primary-700
      `}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-center h-16 px-6 border-b border-primary-700">
            <div className="flex items-center gap-3" dir={dir}>
              <div className="p-2 bg-accent rounded-xl shadow-lg shadow-accent/20">
                <Building size={24} className="text-white" />
              </div>
              <span className="text-xl font-black text-white tracking-tight">
                {t('sidebar.logo')}
              </span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {navigation.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item.href)}
                  className={`
                    w-full flex items-center px-3.5 py-2 text-sm font-bold rounded-xl transition-all duration-300
                    ${isActive
                      ? 'bg-white text-primary shadow-xl shadow-black/10 transform scale-[1.02]'
                      : 'text-white/80 hover:bg-primary-700 hover:text-white hover:ps-6'
                    }
                  `}
                >
                    <Icon size={18} className="me-3 flex-shrink-0" />
                    <span className="tracking-tight truncate">{item.name}</span>
                </button>
              )
            })}
          </nav>

          {/* Office & User info */}
          <div className="p-3 border-t border-primary-700 bg-primary-900/30">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white p-0 shadow-inner border-2 border-primary-50 overflow-hidden flex items-center justify-center">
                {user?.office_logo ? (
                  <img src={user.office_logo} alt="Office Logo" className="w-full h-full object-cover" />
                ) : (
                  <Building size={20} className="text-primary-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black text-white truncate">
                  {user?.manager_name || 'Office Manager'}
                </p>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></div>
                  <p className="text-[10px] font-black text-primary-200 uppercase tracking-widest leading-none">
                    {user?.role?.split('_').join(' ') || 'Admin'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default Sidebar
