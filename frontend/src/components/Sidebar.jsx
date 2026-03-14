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
    if (user?.role === 'super_admin') {
      if (item.id === 'settings') return false
      return true
    }
    if (item.id === 'admin-management') return false
    if (item.id === 'settings') return true
    return canSee(item.id)
  })

  const handleNavigation = (href) => {
    router.push(href)
    setIsMobileOpen(false)
  }

  return (
    <>
      {/* Mobile menu button - Integrated better with TopBar */}
      <div className={`md:hidden fixed top-0 ${isRtl ? 'right-0' : 'left-0'} z-[60] h-[73px] flex items-center px-4`}>
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="p-2.5 rounded-xl bg-primary text-white shadow-xl shadow-primary/20 hover:bg-primary-600 transition-all active:scale-90 outline-none"
          aria-label="Toggle Menu"
        >
          {isMobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Overlay for mobile with smoother blur */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[9999] md:hidden animate-in fade-in duration-300"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar - Improved responsiveness and spacing */}
      <div
        dir={dir}
        className={`
        fixed md:relative inset-y-0 ${isRtl ? 'right-0' : 'left-0'} z-[10000] w-[260px] md:w-64 bg-primary transform transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] shadow-2xl md:shadow-none
        ${isMobileOpen ? 'translate-x-0' : (isRtl ? 'translate-x-full' : '-translate-x-full')}
        md:translate-x-0 md:block ${isRtl ? 'border-l' : 'border-r'} border-primary-700
      `}>
        <div className="flex flex-col h-full">
          {/* Logo Section */}
          <div className="flex items-center h-[73px] px-6 border-b border-primary-700/50">
            <div className="flex items-center gap-3 w-full" dir={dir}>
              <div className="p-2 bg-accent rounded-lg shadow-lg shadow-accent/20 flex-shrink-0">
                <Building size={20} className="text-white" />
              </div>
              <span className="text-lg font-black text-white tracking-tight truncate">
                {t('sidebar.logo')}
              </span>
            </div>
          </div>

          {/* Navigation - Better touch targets */}
          <nav className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto scrollbar-hide">
            {navigation.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item.href)}
                  className={`
                    w-full flex items-center px-4 py-3 text-sm font-bold rounded-xl transition-all duration-500
                    ${isActive
                      ? 'bg-white text-primary shadow-2xl shadow-black/20 translate-y-[-2px] scale-[1.02]'
                      : 'text-white/60 hover:bg-white/10 hover:text-white'
                    }
                  `}
                >
                    <div className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors ${isActive ? 'bg-primary/5' : ''}`}>
                      <Icon size={18} className={`${isRtl ? 'ml-0' : 'mr-0'} flex-shrink-0 transition-all ${isActive ? 'scale-110 text-primary' : ''}`} />
                    </div>
                    <span className={`${isRtl ? 'mr-3' : 'ml-3'} tracking-tight truncate`}>{item.name}</span>
                </button>
              )
            })}
          </nav>

          {/* Office & User info - Enhanced Visibility */}
          <div className="p-4 border-t border-white/5 bg-black/10">
            <div className={`flex items-center gap-3.5`}>
              <div className="w-12 h-12 rounded-2xl bg-white p-0.5 shadow-2xl overflow-hidden flex-shrink-0 flex items-center justify-center border border-white/10 hover:rotate-3 transition-transform">
                {user?.office_logo ? (
                  <img src={user.office_logo} alt="Office Logo" className="w-full h-full object-cover rounded-xl" />
                ) : (
                  <Building size={20} className="text-primary-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-black text-white truncate leading-none mb-1.5 tracking-tight">
                  {user?.manager_name || 'Office Manager'}
                </p>
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <p className="text-[9px] font-black text-white/30 uppercase tracking-[0.2em] truncate">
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
