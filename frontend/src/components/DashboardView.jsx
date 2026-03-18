'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import 'leaflet/dist/leaflet.css'
import { usePropertyStore, useAdminStore, useBuildingStore, useContractStore, useLanguageStore, cities } from '../lib/data'
import {
  Archive,
  LayoutGrid,
  Eye,
  Plus,
  Home,
  Building,
  Users,
  AlertTriangle,
  TrendingUp,
  Calendar,
  Map as MapIcon,
  FileText,
  Activity,
  CheckCircle,
  ArrowLeft,
  LogOut,
  ChevronRight,
  DollarSign,
  Layers
} from 'lucide-react'
import { useAuthStore } from '../lib/auth'

// Dynamically import react-leaflet components for client-only rendering
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false })
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false })
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false })
const Popup = dynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false })

export default function DashboardView({ user, targetAdminId = null, isMonitoring = false }) {
  const router = useRouter()
  const { logout } = useAuthStore()

  // Stores
  const { fetchProperties, isLoading: isPropsLoading, properties: storeProperties, getProperties } = usePropertyStore()
  const { fetchAdmins, admins: storeAdmins, getAdmins, getAdminById } = useAdminStore()
  const { fetchBuildings, buildings: storeBuildings, getBuildings } = useBuildingStore()
  const { fetchContracts, contracts: storeContracts, getContractCount } = useContractStore()
  const { t } = useLanguageStore()

  const [dashboardReady, setDashboardReady] = useState(false)

  const [stats, setStats] = useState({
    totalProperties: 0,
    forSale: 0,
    forRent: 0,
    totalTransactions: 0,
    recentProperties: []
  })

  const [targetAdmin, setTargetAdmin] = useState(null)

  // Fetch data
  useEffect(() => {
    if (user) {
      const loadData = async () => {
        try {
          if (user.role === 'super_admin' && !targetAdminId) {
            await usePropertyStore.getState().fetchAllProperties()
          } else {
            await fetchProperties()
          }
          await Promise.all([fetchBuildings(), fetchContracts()])
          if (user.role === 'super_admin' || targetAdminId) {
            await fetchAdmins()
          }
        } finally {
          setDashboardReady(true)
        }
      }
      loadData()
    }
  }, [user, targetAdminId, fetchProperties, fetchAdmins, fetchContracts, fetchBuildings])

  // Compute Stats
  useEffect(() => {
    if (!user) return
    if (storeProperties.length === 0 && isPropsLoading) return

    // If targetAdminId is provided, we use it for filtering
    const properties = getProperties(user, targetAdminId)
    const admins = user.role === 'super_admin' ? getAdmins() : []

    if (targetAdminId) {
      const admin = getAdminById(parseInt(targetAdminId))
      setTargetAdmin(admin)
    }

    // Base set of all active properties for this context (user or target admin)
    const allActiveProperties = storeProperties.filter(p => {
      const isCorrectAdmin = targetAdminId ? String(p.addedBy) === String(targetAdminId) : (user.role === 'super_admin' || p.addedBy === user.id);
      const isActive = p.listingStatus !== 'archived' && p.listingStatus !== 'rented';
      return isCorrectAdmin && isActive;
    });

    const forSale = allActiveProperties.filter(p => p.status === 'Sale').length
    const forRent = allActiveProperties.filter(p => p.status === 'Rent').length
    const totalTransactions = getContractCount(user, targetAdminId)

    // Total includes all standalone listings and all active apartments
    const totalProperties = allActiveProperties.length

    setStats({
      totalProperties,
      forSale,
      forRent,
      totalTransactions,
      recentProperties: allActiveProperties
    })
  }, [user, targetAdminId, storeProperties, storeAdmins, getProperties, getAdmins, getAdminById, isPropsLoading])

  // Mini-map center
  const propertiesForMap = getProperties(user, targetAdminId)
  const buildingsForMap = getBuildings(user, targetAdminId)

  const allPoints = [
    ...(propertiesForMap || []).filter(p => p.lat && p.lng),
    ...(buildingsForMap || []).filter(b => b.lat && b.lng)
  ]
  const miniMapCenter = allPoints.length > 0
    ? [parseFloat(allPoints[0].lat), parseFloat(allPoints[0].lng)]
    : [36.8676, 43.0059]

  // Context for UI
  const displayUser = targetAdmin || user
  const isSuperAdminGlobal = user?.role === 'super_admin' && !targetAdminId

  return (
    <div className={`h-full flex flex-col overflow-hidden transition-all duration-500 ${isSuperAdminGlobal ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900' : 'bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50'}`}>

      {/* Loading Skeleton */}
      {!dashboardReady && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 animate-in fade-in duration-500">
          <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          <p className="text-sm font-medium text-gray-600">{t('dashboard.title') || 'Loading dashboard...'}</p>
        </div>
      )}

      {dashboardReady && (<>
      {/* Monitoring Header Indicator */}
      {isMonitoring && targetAdmin && (
        <div className="bg-gradient-to-r from-orange-600 via-red-600 to-pink-600 text-white px-4 py-1.5 text-xs font-bold flex items-center justify-between shadow-xl z-40 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-white animate-pulse shadow-lg shadow-white/50" />
            <span className="truncate uppercase tracking-wider">MONITORING: {targetAdmin.name}</span>
          </div>
          <button
            onClick={() => router.push('/super-admin/admins')}
            className="bg-white/20 hover:bg-white/30 px-3 py-1 rounded-lg flex items-center gap-1.5 transition-all flex-shrink-0 shadow-md hover:shadow-lg active:scale-95"
          >
            <ArrowLeft size={13} />
            <span className="hidden sm:inline">Back</span>
          </button>
        </div>
      )}

      {/* ── Header ── */}
      <div className={`${isSuperAdminGlobal ? 'bg-slate-900/95 border-slate-700/50' : 'bg-white/95 border-white/20'} backdrop-blur-xl border-b flex-shrink-0 z-30 shadow-lg`}>
        <div className="px-4 sm:px-5 py-1.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center overflow-hidden border-2 shadow-lg transition-all duration-300 hover:scale-105 ${isSuperAdminGlobal ? 'bg-gradient-to-br from-blue-500 to-indigo-600 border-blue-400/50' : 'bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-500 border-white/50'}`}>
                {displayUser?.office_logo ? (
                  <img src={displayUser.office_logo} alt="" className="w-full h-full object-cover" />
                ) : (
                  <LayoutGrid size={18} className="text-white drop-shadow-md" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className={`text-base sm:text-lg font-extrabold leading-tight truncate ${isSuperAdminGlobal ? 'text-white' : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent'}`}>
                  {isMonitoring ? targetAdmin?.name : t('dashboard.welcomeBack')}
                </h1>
                <p className={`text-[10px] font-semibold tracking-wide truncate ${isSuperAdminGlobal ? 'text-blue-400/70' : 'text-gray-500'}`}>
                  {displayUser?.office_name || (isSuperAdminGlobal ? 'SYSTEM CONTROL' : t('dashboard.manageOffice'))}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {!isMonitoring && (
                <>
                  <button
                    onClick={() => router.push('/listings')}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all text-xs font-bold border-2 shadow-sm hover:shadow-md active:scale-95 ${isSuperAdminGlobal
                      ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700 hover:border-slate-500'
                      : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300'}`}
                  >
                    <Eye size={14} />
                    <span className="hidden sm:inline">{t('navigation.listings') || 'لیستا مولکان'}</span>
                  </button>
                  <button
                    onClick={() => router.push('/map')}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all text-xs font-bold border-2 shadow-md hover:shadow-lg active:scale-95 ${isSuperAdminGlobal
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 border-blue-500 text-white hover:from-blue-500 hover:to-indigo-500'
                      : 'bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 border-blue-400 text-white hover:from-blue-600 hover:via-indigo-600 hover:to-purple-600'}`}
                  >
                    <Plus size={14} />
                    <span className="hidden sm:inline">{t('actions.addProperty') || 'زێدەکرنا مولکی'}</span>
                  </button>
                </>
              )}
              {isSuperAdminGlobal && (
                <button
                  onClick={async () => {
                    if (window.confirm('Are you sure you want to logout?')) {
                      await logout()
                      router.push('/login')
                    }
                  }}
                  className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border-2 bg-red-500/10 border-red-400/30 text-red-400 hover:bg-red-500 hover:border-red-500 hover:text-white transition-all shadow-sm hover:shadow-md active:scale-95"
                  title="Logout"
                >
                  <LogOut size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Account Warning */}
      {!isSuperAdminGlobal && displayUser?.days_remaining !== null && displayUser?.days_remaining !== undefined && displayUser?.days_remaining <= 30 && (
        <div className="mx-4 mt-1.5 rounded-xl px-4 py-1.5 flex items-center gap-3 border-2 bg-gradient-to-r from-red-50 via-orange-50 to-yellow-50 border-red-300 shadow-md flex-shrink-0">
          <div className="w-7 h-7 rounded-full bg-red-500 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={14} className="text-white" />
          </div>
          <p className="text-[11px] font-bold text-red-800">Subscription expires in <span className="text-red-600">{displayUser.days_remaining} days</span></p>
        </div>
      )}

      {/* ── Main Content: Map + Stats ── */}
      <div className="flex-1 px-4 sm:px-5 py-2 overflow-hidden">
        <div className="h-full grid grid-cols-1 lg:grid-cols-5 gap-2.5">

          {/* Map — 3/5 width */}
          <div className={`lg:col-span-3 rounded-2xl border-2 overflow-hidden flex flex-col shadow-2xl ${isSuperAdminGlobal ? 'bg-slate-900 border-slate-700/50' : 'bg-white border-gray-200'}`}>
            <div className={`px-4 py-1.5 border-b-2 flex items-center justify-between flex-shrink-0 ${isSuperAdminGlobal ? 'border-slate-700/50 bg-slate-800/50' : 'border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50'}`}>
              <div className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full animate-pulse shadow-lg ${isSuperAdminGlobal ? 'bg-blue-400 shadow-blue-400/50' : 'bg-emerald-500 shadow-emerald-500/50'}`} />
                <h2 className={`text-xs font-black uppercase tracking-wider ${isSuperAdminGlobal ? 'text-slate-300' : 'bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent'}`}>
                  {t('navigation.map') || 'نەخشە'}
                </h2>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${isSuperAdminGlobal ? 'bg-slate-700 text-slate-400' : 'bg-blue-100 text-blue-600'}`}>
                  {allPoints.length} pins
                </span>
              </div>
              <button
                onClick={() => router.push('/map')}
                className={`text-[10px] font-black uppercase tracking-wide px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 shadow-sm hover:shadow-md active:scale-95 ${isSuperAdminGlobal ? 'bg-blue-600 text-white hover:bg-blue-500' : 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white hover:from-blue-600 hover:to-indigo-600'}`}
              >
                {t('dashboard.viewAll') || 'دیتنا هەمیان'}
                <ChevronRight size={13} />
              </button>
            </div>

            <div className="flex-1 relative overflow-hidden">
              <MapContainer
                center={miniMapCenter}
                zoom={11}
                attributionControl={false}
                style={{ height: '100%', width: '100%' }}
                className="rounded-b-2xl"
              >
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                {allPoints.slice(0, 100).map((p, idx) => {
                  if (!p.lat || !p.lng) return null
                  let L
                  if (typeof window !== 'undefined') L = require('leaflet')

                  const isBuilding = p.type === 'Building'
                  const color = isBuilding ? '#F97316' // ORANGE for Building
                    : p.status === 'Sale' ? '#10B981' // GREEN for Sale
                    : p.status === 'Rent' ? '#3B82F6' // BLUE for Rent
                    : '#10B981' // Default: Green

                  const icon = L?.divIcon({
                    className: 'custom-premium-marker',
                    html: `<div style="width:22px;height:22px;border-radius:50%;background:white;box-shadow:0 2px 8px rgba(0,0,0,0.2);display:flex;align-items:center;justify-content:center;padding:2px;">
                              <div style="width:100%;height:100%;border-radius:50%;background:${color}"></div>
                           </div>`,
                    iconSize: [22, 22],
                    iconAnchor: [11, 11]
                  })

                  return (
                    <Marker key={idx} position={[parseFloat(p.lat), parseFloat(p.lng)]} icon={icon}>
                      <Popup>
                        <div className="text-xs font-bold p-1 text-gray-900">{p.title || p.name}</div>
                      </Popup>
                    </Marker>
                  )
                })}
              </MapContainer>
            </div>
          </div>

          {/* RIGHT: 3 Stat Cards — 2/5 width */}
          <div className="lg:col-span-2 grid grid-rows-3 gap-2.5 h-full">

            {/* Total Properties */}
            <button
              onClick={() => router.push('/listings')}
              className={`group relative rounded-2xl border-2 overflow-hidden flex items-center justify-center transition-all duration-300 hover:shadow-2xl hover:scale-[1.03] active:scale-[0.97] shadow-xl ${isSuperAdminGlobal
                ? 'bg-gradient-to-br from-blue-600 via-blue-500 to-indigo-600 border-blue-400/50'
                : 'bg-gradient-to-br from-blue-500 via-sky-500 to-indigo-500 border-blue-300'}`}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative flex items-center gap-4 px-5">
                <div className="w-14 h-14 rounded-2xl bg-white/25 backdrop-blur-md flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg">
                  <Layers size={28} className="text-white drop-shadow-lg" strokeWidth={2.5} />
                </div>
                <div className="text-left">
                  <p className="text-[10px] font-black text-white/80 uppercase tracking-[0.15em] mb-0.5">{t('dashboard.totalProperties') || 'کۆما هەمی مولکان'}</p>
                  <h3 className="text-5xl font-black text-white drop-shadow-lg tracking-tight leading-none">{stats.totalProperties}</h3>
                </div>
              </div>
            </button>

            {/* For Sale */}
            <button
              onClick={() => router.push('/listings')}
              className="group relative rounded-2xl border-2 overflow-hidden flex items-center justify-center transition-all duration-300 hover:shadow-2xl hover:scale-[1.03] active:scale-[0.97] shadow-xl bg-gradient-to-br from-orange-500 via-red-500 to-pink-500 border-orange-300"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative flex items-center gap-4 px-5">
                <div className="w-14 h-14 rounded-2xl bg-white/25 backdrop-blur-md flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg">
                  <DollarSign size={28} className="text-white drop-shadow-lg" strokeWidth={2.5} />
                </div>
                <div className="text-left">
                  <p className="text-[10px] font-black text-white/80 uppercase tracking-[0.15em] mb-0.5">{t('dashboard.forSaleLabel') || 'بۆ فروتنێ'}</p>
                  <h3 className="text-5xl font-black text-white drop-shadow-lg tracking-tight leading-none">{stats.forSale}</h3>
                </div>
              </div>
            </button>

            {/* For Rent */}
            <button
              onClick={() => router.push('/listings')}
              className="group relative rounded-2xl border-2 overflow-hidden flex items-center justify-center transition-all duration-300 hover:shadow-2xl hover:scale-[1.03] active:scale-[0.97] shadow-xl bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-500 border-violet-300"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative flex items-center gap-4 px-5">
                <div className="w-14 h-14 rounded-2xl bg-white/25 backdrop-blur-md flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg">
                  <Home size={28} className="text-white drop-shadow-lg" strokeWidth={2.5} />
                </div>
                <div className="text-left">
                  <p className="text-[10px] font-black text-white/80 uppercase tracking-[0.15em] mb-0.5">{t('dashboard.forRentLabel') || 'بۆ کرێ'}</p>
                  <h3 className="text-5xl font-black text-white drop-shadow-lg tracking-tight leading-none">{stats.forRent}</h3>
                </div>
              </div>
            </button>

          </div>

        </div>
      </div>
      </>)}
    </div>
  )
}
