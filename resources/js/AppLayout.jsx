import { useEffect, useState } from 'react'
import { useNavigate, useLocation, Outlet } from 'react-router-dom'
import { useAuthStore } from './lib/auth'
import { useLanguageStore, usePropertyStore, useAdminStore } from './lib/data'
import Sidebar from './components/Sidebar'
import TopBar from './components/TopBar'
import FullScreenContractViewer from './components/FullScreenContractViewer'

const PUBLIC_PAGES = ['/login']

export default function AppLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const pathname = location.pathname
  const { user, hydrate, isHydrated } = useAuthStore()
  const { fetchAdmins } = useAdminStore()
  const { language, dir, t } = useLanguageStore()
  const [isMounted, setIsMounted] = useState(false)

  // Step 0: Sync document-level direction for browser native behaviors
  useEffect(() => {
    document.documentElement.dir = dir
    document.documentElement.lang = language
  }, [dir, language])

  // Step 1: Hydrate auth from localStorage ONCE on mount
  useEffect(() => {
    setIsMounted(true)
    if (!isHydrated) {
      hydrate()
    }
  }, [hydrate, isHydrated])

  // Step 1.5: Load lightweight data once authenticated
  // Pages now handle their own paginated data loading.
  // We only load admins here (small dataset, needed for name lookups across the app)
  // and favorites (just IDs, very lightweight).
  useEffect(() => {
    if (isHydrated && user) {
      fetchAdmins().catch(() => {})
      // Load favorite IDs (lightweight — just arrays of integers)
      usePropertyStore.getState().loadFavorites(user.id, user.role).catch(() => {})
    }
  }, [isHydrated, user, fetchAdmins])

  // Step 2: Route protection - ONLY after hydration completes
  useEffect(() => {
    if (!isMounted || !isHydrated) return

    const isPublicPage = PUBLIC_PAGES.includes(pathname)
    const isLoggedIn = !!user

    if (!isLoggedIn && !isPublicPage) {
      navigate('/login')
      return
    }

    if (isLoggedIn && isPublicPage) {
      navigate('/dashboard')
      return
    }

    if (pathname.startsWith('/super-admin') || pathname.startsWith('/admins')) {
      if (user.role !== 'super_admin') {
        navigate('/dashboard')
        return
      }
    }
  }, [user, pathname, navigate, isMounted, isHydrated])

  // Show loading screen during hydration
  if (!isMounted || !isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary"></div>
          <p className="text-gray-600">{t('status.loading')}</p>
        </div>
      </div>
    )
  }

  // If still no user after hydration, show loading (will redirect)
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary"></div>
          <p className="text-gray-600">{t('status.loading')}</p>
        </div>
      </div>
    )
  }

  // Protected layout for authenticated users
  return (
    <div className="flex h-screen bg-background overflow-hidden" dir={dir}>
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 bg-background overflow-hidden ring-1 ring-gray-200/50" dir={dir}>
        <TopBar />
        {pathname === '/dashboard' || pathname.startsWith('/dashboard/') || pathname === '/map' || pathname.startsWith('/map/') ? (
          <main id="main-content" className="flex-1 overflow-hidden bg-gray-50/30">
            <Outlet />
          </main>
        ) : pathname.match(/^\/super-admin\/admins\/\d/) ? (
          <main id="main-content" className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50/30">
            <Outlet />
          </main>
        ) : (
          <main id="main-content" className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50/30 p-4 md:p-6">
            <div className="max-w-[1920px] mx-auto">
              <Outlet />
            </div>
          </main>
        )}
        <FullScreenContractViewer />
      </div>
    </div>
  )
}
