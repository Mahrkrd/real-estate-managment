'use client'

import { useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuthStore } from '../lib/auth'
import { useLanguageStore } from '../lib/data'
import {
  LayoutDashboard,
  Map,
  Building,
  Building2,
  Users,
  User,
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
  const { user, logout } = useAuthStore()
  const { t, dir } = useLanguageStore()
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const isRtl = dir === 'rtl'

  const navigation = [
    ...(user?.role === 'super_admin' ? [{ name: t('navigation.admins') || 'Admins', id: 'admin-management', icon: Users, href: '/super-admin/admins' }] : []),
    { name: t('navigation.dashboard') || 'Dashboard', id: 'dashboard', icon: LayoutDashboard, href: '/dashboard' },
    { name: t('navigation.map') || 'Map', id: 'map', icon: Map, href: '/map' },
    { name: t('navigation.listings') || 'Listings', id: 'listings', icon: Building, href: '/listings' },
    { name: t('navigation.projects') || 'Projects', id: 'projects', icon: Building2, href: '/projects' },
    { name: t('navigation.clients') || 'Clients', id: 'clients', icon: Users, href: '/clients' },
    { name: t('navigation.owners') || 'Owners', id: 'owners', icon: User, href: '/owners' },
    { name: t('navigation.archive') || 'Archive', id: 'archive', icon: Archive, href: '/archive' },
    { name: t('navigation.contracts-archive') || 'Contracts', id: 'contracts', icon: FileText, href: '/contracts-archive' },
    { name: t('navigation.favorites') || 'Favorites', id: 'favorites', icon: Heart, href: '/favorites' },
    { name: t('navigation.settings') || 'Settings', id: 'settings', icon: Settings, href: '/settings' },
  ].filter(item => {
    if (item.id === 'admin-management' && user?.role !== 'super_admin') return false
    return true
  })

  const handleNavigation = (href) => {
    router.push(href)
    setIsMobileOpen(false)
  }

  return (
    <>
      {/* Mobile menu button - Integrated better with TopBar */}
      <div className={`md:hidden fixed top-0 ${isRtl ? 'right-0' : 'left-0'} z-[60] h-[56px] flex items-center px-3`}>
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="p-2 rounded-lg bg-primary text-white shadow-lg shadow-primary/20 hover:bg-primary-600 transition-all active:scale-90 outline-none"
          aria-label="Toggle Menu"
        >
          {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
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
          <div className="flex items-center h-[56px] px-4 border-b border-primary-700/50">
            <div className="flex items-center gap-2.5 w-full" dir={dir}>
              <div className="p-1.5 bg-accent rounded-lg shadow-md shadow-accent/20 flex-shrink-0">
                <Building size={16} className="text-white" />
              </div>
              <span className="text-[15px] font-black text-white tracking-tight truncate">
                {t('sidebar.logo')}
              </span>
            </div>
          </div>

          {/* Navigation - Compact to fit screen */}
          <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-hidden">
            {navigation.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item.href)}
                  className={`
                    w-full flex items-center px-3 py-2 text-[13px] font-bold rounded-lg transition-all duration-300
                    ${isActive
                      ? 'bg-white text-primary shadow-lg shadow-black/10'
                      : 'text-white/60 hover:bg-white/10 hover:text-white'
                    }
                  `}
                >
                  <div className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors ${isActive ? 'bg-primary/5' : ''}`}>
                    <Icon size={16} className={`flex-shrink-0 transition-all ${isActive ? 'text-primary' : ''}`} />
                  </div>
                  <span className={`${isRtl ? 'mr-2.5' : 'ml-2.5'} tracking-tight truncate`}>{item.name}</span>
                </button>
              )
            })}
          </nav>

          {/* Office & User info */}
          <div className="px-3 py-2.5 border-t border-white/5 bg-black/10">
            <div className={`flex items-center gap-3`}>
              <div className="w-9 h-9 rounded-xl bg-white p-0.5 shadow-lg overflow-hidden flex-shrink-0 flex items-center justify-center border border-white/10">
                {user?.office_logo ? (
                  <img src={user.office_logo} alt="Office Logo" className="w-full h-full object-cover rounded-lg" />
                ) : (
                  <Building size={16} className="text-primary-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-black text-white truncate leading-none mb-1 tracking-tight">
                  {user?.manager_name || user?.name || 'Office Manager'}
                </p>
                <div className="flex items-center gap-1.5">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                  </span>
                  <p className="text-[8px] font-black text-white/30 uppercase tracking-[0.15em] truncate">
                    {user?.office_name || user?.role?.split('_').join(' ') || 'Admin'}
                  </p>
                </div>
              </div>
              <button
                onClick={async () => {
                  if (window.confirm(t('dialogs.confirmLogout') || 'Are you sure you want to logout?')) {
                    await logout()
                    router.push('/login')
                  }
                }}
                className="p-1.5 rounded-lg text-white/40 hover:text-red-400 hover:bg-white/10 transition-all flex-shrink-0"
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default Sidebar
