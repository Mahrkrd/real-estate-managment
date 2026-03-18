'use client'

import './globals.css'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuthStore } from '../lib/auth'
import { useLanguageStore, usePropertyStore, useAdminStore, useContractStore, useClientStore } from '../lib/data'
import Sidebar from '../components/Sidebar'
import TopBar from '../components/TopBar'

// Pages that don't require authentication
const PUBLIC_PAGES = ['/login']

export default function RootLayout({ children }) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, hydrate, isHydrated, canSee } = useAuthStore()
  const { fetchProperties } = usePropertyStore()
  const { fetchAdmins } = useAdminStore()
  const { fetchContracts } = useContractStore()
  const { fetchClients } = useClientStore()
  const { language, dir } = useLanguageStore()
  const [isMounted, setIsMounted] = useState(false)

  // Step 0: Sync document-level direction for browser native behaviors
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dir = dir
      document.documentElement.lang = language
    }
  }, [dir, language])

  // Step 1: Hydrate auth from localStorage ONCE on mount
  useEffect(() => {
    setIsMounted(true)
    if (!isHydrated) {
      hydrate()
    }
  }, [hydrate, isHydrated])

  // Step 1.5: Load all data once authenticated
  useEffect(() => {
    if (isHydrated && user) {
      fetchProperties()
      fetchAdmins()
      fetchContracts()
      fetchClients()
    }
  }, [isHydrated, user, fetchProperties, fetchAdmins, fetchContracts, fetchClients])

  // Step 2: Route protection - ONLY after hydration completes
  useEffect(() => {
    if (!isMounted || !isHydrated) return

    // Prevent any further routing changes during this effect
    const isPublicPage = PUBLIC_PAGES.includes(pathname)
    const isLoggedIn = !!user

    // User not logged in - redirect to login (except if already there)
    if (!isLoggedIn && !isPublicPage) {
      router.push('/login')
      return
    }

    // User logged in but on login page - redirect to dashboard
    if (isLoggedIn && isPublicPage) {
      router.push('/dashboard')
      return
    }
    // Find which permission key applies to current path
    const pathMap = {
      '/dashboard': 'dashboard',
      '/map': 'map',
      '/listings': 'listings',
      '/clients': 'clients',
      '/archive': 'archive',
      '/contracts-archive': 'contracts',
      '/contracts': 'contracts',
      '/favorites': 'favorites',
      '/sold': 'archive', // sold page is under archive permission
      '/trash': 'trash',  // trash page is its own permission
    }

    // Super-admin-only routes — redirect non-super_admin users
    if (pathname.startsWith('/super-admin') || pathname.startsWith('/admins')) {
      if (user.role !== 'super_admin') {
        router.push('/dashboard')
        return
      }
      // Super-admin has access, allow through
      return
    }

    const permissionKey = Object.keys(pathMap).find(p => pathname.startsWith(p))
    if (isLoggedIn && permissionKey && !canSee(pathMap[permissionKey]) && user.role !== 'super_admin') {
      router.push('/dashboard')
      return
    }
  }, [user, pathname, router, isMounted, isHydrated, canSee])

  // Login page without sidebar/topbar
  if (pathname === '/login') {
    return (
      <html lang={language} dir={dir}>
        <head>
          <title>Real Estate Office - Login</title>
          <meta name="description" content="Private Real Estate Office Management System" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
        </head>
        <body className="bg-background">
          {children}
        </body>
      </html>
    )
  }

  // Show loading screen during hydration
  if (!isMounted || !isHydrated) {
    return (
      <html lang={language} dir={dir}>
        <head>
          <title>Loading...</title>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
        </head>
        <body className="bg-background">
          <div className="min-h-screen flex items-center justify-center">
            <div className="flex flex-col items-center space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary"></div>
              <p className="text-gray-600">Loading...</p>
            </div>
          </div>
        </body>
      </html>
    )
  }

  // If still no user after hydration, show loading (will redirect)
  if (!user) {
    return (
      <html lang={language} dir={dir}>
        <head>
          <title>Loading...</title>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
        </head>
        <body className="bg-background">
          <div className="min-h-screen flex items-center justify-center">
            <div className="flex flex-col items-center space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary"></div>
              <p className="text-gray-600">Loading...</p>
            </div>
          </div>
        </body>
      </html>
    )
  }

  // Protected layout for authenticated users
  return (
    <html lang={language} dir={dir} className="h-full scroll-smooth">
      <head>
        <title>Real Estate Office System</title>
        <meta name="description" content="Private Real Estate Office Management System" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0" />
      </head>
      <body className="bg-background h-full text-text selection:bg-primary/10 selection:text-primary">
        {user && (
          <div className="flex h-screen bg-background overflow-hidden" dir={dir}>
            {/* Sidebar - Automatically swaps sides based on 'dir' */}
            <Sidebar />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 bg-background overflow-hidden ring-1 ring-gray-200/50" dir={dir}>
              <TopBar />
              {/* Dashboard & Map: no padding, no scroll. Other pages: normal scroll + padding */}
              {pathname === '/dashboard' || pathname.startsWith('/dashboard/') || pathname === '/map' || pathname.startsWith('/map/') || pathname.match(/^\/super-admin\/admins\/\d/) ? (
                <main id="main-content" className="flex-1 overflow-hidden bg-gray-50/30">
                  {children}
                </main>
              ) : (
                <main id="main-content" className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50/30 p-4 md:p-6">
                  <div className="max-w-[1920px] mx-auto">
                    {children}
                  </div>
                </main>
              )}
            </div>
          </div>
        )}
      </body>
    </html>
  )
}
