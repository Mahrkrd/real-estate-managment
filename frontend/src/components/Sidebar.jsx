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
  const { t } = useLanguageStore()
  const [isMobileOpen, setIsMobileOpen] = useState(false)

  const navigation = [
    { name: t('navigation.dashboard') || 'Dashboard', id: 'dashboard', icon: LayoutDashboard, href: '/dashboard' },
    { name: t('navigation.map') || 'Map', id: 'map', icon: Map, href: '/map' },
    { name: t('navigation.listings') || 'Listings', id: 'listings', icon: Building, href: '/listings' },
    { name: t('navigation.clients') || 'Clients', id: 'clients', icon: Users, href: '/clients' },
    { name: t('navigation.archive') || 'Archive', id: 'archive', icon: Archive, href: '/archive' },
    { name: t('navigation.contracts-archive') || 'Contracts', id: 'contracts', icon: FileText, href: '/contracts-archive' },
    { name: t('navigation.favorites') || 'Favorites', id: 'favorites', icon: Heart, href: '/favorites' },
    { name: 'پێزانینێن نڤیسینگەهێ', id: 'settings', icon: Settings, href: '/settings' },
    ...(user?.role === 'super_admin' ? [{ name: t('navigation.admins') || 'Admins', id: 'admin-management', icon: Users, href: '/super-admin/admins' }] : []),
  ].filter(item => {
    // Super Admin sees everything
    if (user?.role === 'super_admin') return true

    // Admin management is handled specially
    if (item.id === 'admin-management') return false // only super admin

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
      <div className="md:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="p-2 rounded-xl bg-primary text-white shadow-lg"
        >
          {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Overlay for mobile */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed md:relative inset-y-0 left-0 z-40 w-64 bg-primary transform transition-transform duration-300 ease-in-out
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0 md:block
      `}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-center h-20 px-6 border-b border-primary-700">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-accent rounded-xl">
                <Building size={24} className="text-white" />
              </div>
              <span className="text-xl font-bold text-white">
                {t('sidebar.logo')}
              </span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
            {navigation.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item.href)}
                  className={`
                    w-full flex items-center px-4 py-3 text-sm font-medium rounded-2xl transition-all duration-200
                    ${isActive
                      ? 'bg-white text-primary shadow-lg transform scale-105'
                      : 'text-white hover:bg-primary-700 hover:text-white'
                    }
                  `}
                >
                  <Icon size={20} className="mr-3" />
                  {item.name}
                </button>
              )
            })}
          </nav>

          {/* Office & User info */}
          <div className="p-6 border-t border-primary-700 bg-primary-900/30">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-white p-1 shadow-inner overflow-hidden flex items-center justify-center">
                {user?.office_logo ? (
                  <img src={user.office_logo} alt="Office Logo" className="w-full h-full object-contain" />
                ) : (
                  <Building size={24} className="text-primary-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black text-white truncate">
                  {user?.manager_name || 'Office Manager'}
                </p>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400"></div>
                  <p className="text-[10px] font-bold text-primary-200 uppercase tracking-widest leading-none">
                    {user?.role?.replace('_', ' ') || 'Admin'}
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
