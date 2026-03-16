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
  LogOut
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
    <div className={`h-screen flex flex-col overflow-hidden transition-colors duration-700 ${isSuperAdminGlobal ? 'bg-slate-50' : 'bg-gray-50'}`}>

      {/* Loading Skeleton */}
      {!dashboardReady && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 animate-in fade-in duration-500">
          <div className="w-10 h-10 border-4 border-gray-200 border-t-primary rounded-full animate-spin" />
          <p className="text-sm font-medium text-gray-400">Loading dashboard...</p>
        </div>
      )}

      {dashboardReady && (<>
      {/* Monitoring Header Indicator */}
      {isMonitoring && targetAdmin && (
        <div className="bg-orange-600 text-white px-4 py-1.5 text-xs font-bold flex items-center justify-between shadow-lg z-40 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Activity size={14} className="animate-pulse flex-shrink-0" />
            <span className="truncate">MONITORING MODE: {targetAdmin.name}</span>
          </div>
          <button
            onClick={() => router.push('/super-admin/admins')}
            className="bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded flex items-center gap-1 transition-all flex-shrink-0"
          >
            <ArrowLeft size={12} />
            <span className="hidden sm:inline">Back</span>
          </button>
        </div>
      )}

      {/* Compact Header */}
      <div className={`${isSuperAdminGlobal ? 'bg-slate-900 border-slate-800' : 'bg-white/80 border-gray-200'} backdrop-blur-md border-b flex-shrink-0 z-30 transition-all duration-500`}>
        <div className="px-4 sm:px-6 py-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className={`w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center overflow-hidden border transition-all duration-500 ${isSuperAdminGlobal ? 'bg-white/10 border-white/10 text-blue-400' : 'bg-primary/10 border-primary/5 text-primary'}`}>
                {displayUser?.office_logo ? (
                  <img src={displayUser.office_logo} alt="Office Logo" className="w-full h-full object-cover" />
                ) : (
                  <LayoutGrid size={16} />
                )}
              </div>
              <div className="min-w-0">
                <h1 className={`text-base sm:text-lg font-black tracking-tight leading-none transition-colors duration-500 truncate ${isSuperAdminGlobal ? 'text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300' : 'text-gray-900'}`}>
                  {isMonitoring ? targetAdmin?.name : t('dashboard.welcomeBack')}
                </h1>
                <p className={`text-[8px] mt-0.5 uppercase font-bold tracking-wider transition-colors duration-500 truncate ${isSuperAdminGlobal ? 'text-blue-400/60' : 'text-primary/60'}`}>
                  {displayUser?.office_name || (isSuperAdminGlobal ? 'SYSTEM ALPHA' : 'DASHBOARD')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {!isMonitoring && (
                <>
                  <button
                    onClick={() => router.push('/listings')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all duration-300 font-bold text-xs active:scale-95 border whitespace-nowrap ${isSuperAdminGlobal
                      ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}
                  >
                    <Eye size={14} />
                    <span className="hidden sm:inline">{t('navigation.listings')}</span>
                  </button>
                  <button
                    onClick={() => router.push('/map')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all duration-300 font-bold text-xs active:scale-95 border whitespace-nowrap ${isSuperAdminGlobal
                      ? 'bg-blue-600 border-blue-500 text-white hover:bg-blue-500'
                      : 'bg-primary border-primary-600 text-white hover:bg-primary-700'}`}
                  >
                    <Plus size={14} />
                    <span className="hidden sm:inline">{t('actions.addProperty')}</span>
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
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all duration-300 font-bold text-xs active:scale-95 border bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white"
                  title="Logout"
                >
                  <LogOut size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Account Warning - Compact */}
      {!isSuperAdminGlobal && displayUser?.days_remaining !== null && displayUser?.days_remaining !== undefined && displayUser?.days_remaining <= 30 && (
        <div className="mx-4 mt-2 rounded-lg px-3 py-1.5 flex items-center gap-2 border bg-gradient-to-r from-red-50 to-orange-50 border-red-200 text-red-900 flex-shrink-0">
          <AlertTriangle size={14} className="flex-shrink-0" />
          <p className="text-[10px] font-bold truncate">Subscription expires in {displayUser.days_remaining} days</p>
        </div>
      )}

      {/* Main Dashboard Layout - NO SCROLL */}
      <div className="flex-1 px-4 sm:px-6 py-3 overflow-hidden">
        <div className="h-full grid grid-cols-1 lg:grid-cols-2 gap-4">
          
          {/* LEFT: Map Section (50% width) */}
          <div className={`rounded-2xl shadow-lg border overflow-hidden flex flex-col ${isSuperAdminGlobal ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'}`}>
            <div className={`px-4 py-2.5 border-b flex items-center justify-between flex-shrink-0 ${isSuperAdminGlobal ? 'border-slate-800' : 'border-gray-100'}`}>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full animate-pulse ${isSuperAdminGlobal ? 'bg-blue-400' : 'bg-emerald-500'}`} />
                <h2 className={`text-xs font-black uppercase tracking-wider ${isSuperAdminGlobal ? 'text-slate-300' : 'text-gray-700'}`}>
                  {t('navigation.map') || 'System Map'}
                </h2>
              </div>
              <button
                onClick={() => router.push('/map')}
                className={`text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-lg transition-colors ${isSuperAdminGlobal ? 'text-blue-400 hover:bg-slate-800' : 'text-primary hover:bg-gray-50'}`}
              >
                Expand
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
                  if (!p.lat || !p.lng) return null;

                  let L;
                  if (typeof window !== 'undefined') {
                    L = require('leaflet');
                  }

                  const isBuilding = p.office_name === undefined;
                  const color = isBuilding ? '#2563eb' : '#3b82f6';

                  const icon = L?.divIcon({
                    className: 'custom-premium-marker',
                    html: `<div class="w-6 h-6 rounded-full bg-white shadow-lg flex items-center justify-center p-0.5">
                                <div class="w-full h-full rounded-full" style="background-color: ${color}"></div>
                              </div>`,
                    iconSize: [24, 24],
                    iconAnchor: [12, 12]
                  });

                  return (
                    <Marker
                      key={idx}
                      position={[parseFloat(p.lat), parseFloat(p.lng)]}
                      icon={icon}
                    >
                      <Popup>
                        <div className="text-xs font-bold p-1 text-gray-900">{p.title || p.name}</div>
                      </Popup>
                    </Marker>
                  )
                })}
              </MapContainer>
            </div>
          </div>

          {/* RIGHT: 4 Priority Cards in 2x2 Grid (50% width) */}
          <div className="grid grid-cols-2 gap-4 h-full">
            
            {/* Card 1: Total Properties */}
            <button
              onClick={() => router.push('/listings')}
              className={`group rounded-2xl shadow-lg border overflow-hidden flex flex-col items-center justify-center transition-all duration-300 hover:shadow-xl hover:-translate-y-1 active:scale-95 ${isSuperAdminGlobal ? 'bg-gradient-to-br from-blue-600 to-blue-700 border-blue-500' : 'bg-gradient-to-br from-blue-500 to-blue-600 border-blue-400'}`}
            >
              <div className="p-6 flex flex-col items-center justify-center gap-3 w-full h-full">
                <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Building size={32} className="text-white" strokeWidth={2.5} />
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-black text-white/80 uppercase tracking-[0.2em] mb-1">Total Properties</p>
                  <h3 className="text-5xl font-black text-white tracking-tight">{stats.totalProperties}</h3>
                </div>
              </div>
            </button>

            {/* Card 2: For Sale */}
            <button
              onClick={() => router.push('/listings')}
              className="group rounded-2xl shadow-lg border overflow-hidden flex flex-col items-center justify-center transition-all duration-300 hover:shadow-xl hover:-translate-y-1 active:scale-95 bg-gradient-to-br from-orange-500 to-orange-600 border-orange-400"
            >
              <div className="p-6 flex flex-col items-center justify-center gap-3 w-full h-full">
                <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Home size={32} className="text-white" strokeWidth={2.5} />
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-black text-white/80 uppercase tracking-[0.2em] mb-1">For Sale</p>
                  <h3 className="text-5xl font-black text-white tracking-tight">{stats.forSale}</h3>
                </div>
              </div>
            </button>

            {/* Card 3: For Rent */}
            <button
              onClick={() => router.push('/listings')}
              className="group rounded-2xl shadow-lg border overflow-hidden flex flex-col items-center justify-center transition-all duration-300 hover:shadow-xl hover:-translate-y-1 active:scale-95 bg-gradient-to-br from-violet-500 to-violet-600 border-violet-400"
            >
              <div className="p-6 flex flex-col items-center justify-center gap-3 w-full h-full">
                <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Calendar size={32} className="text-white" strokeWidth={2.5} />
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-black text-white/80 uppercase tracking-[0.2em] mb-1">For Rent</p>
                  <h3 className="text-5xl font-black text-white tracking-tight">{stats.forRent}</h3>
                </div>
              </div>
            </button>

            {/* Card 4: Total Transactions */}
            <button
              onClick={() => router.push('/clients')}
              className="group rounded-2xl shadow-lg border overflow-hidden flex flex-col items-center justify-center transition-all duration-300 hover:shadow-xl hover:-translate-y-1 active:scale-95 bg-gradient-to-br from-emerald-500 to-emerald-600 border-emerald-400"
            >
              <div className="p-6 flex flex-col items-center justify-center gap-3 w-full h-full">
                <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <FileText size={32} className="text-white" strokeWidth={2.5} />
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-black text-white/80 uppercase tracking-[0.2em] mb-1">Transactions</p>
                  <h3 className="text-5xl font-black text-white tracking-tight">{stats.totalTransactions}</h3>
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
