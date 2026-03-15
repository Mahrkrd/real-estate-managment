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

  const [stats, setStats] = useState({
    totalProperties: 0,
    forSale: 0,
    forRent: 0,
    totalTransactions: 0,
    recentProperties: []
  })

  const [adminStats, setAdminStats] = useState({
    totalAdmins: 0,
    activeAdmins: 0
  })

  const [targetAdmin, setTargetAdmin] = useState(null)

  // Fetch data
  useEffect(() => {
    if (user) {
      if (user.role === 'super_admin' && !targetAdminId) {
        usePropertyStore.getState().fetchAllProperties()
      } else {
        fetchProperties()
      }
      fetchBuildings()
      fetchContracts()
      if (user.role === 'super_admin' || targetAdminId) {
        fetchAdmins()
      }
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

    if (user.role === 'super_admin' && !targetAdminId) {
      setAdminStats({
        totalAdmins: admins.length,
        activeAdmins: admins.filter(a => a.status !== 'suspended').length
      })
    }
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

  const expiringAdmins = (user?.role === 'super_admin' && !targetAdminId)
    ? getAdmins().filter(a => a.role !== 'super_admin' && a.days_remaining !== null && a.days_remaining !== undefined && a.days_remaining <= 30)
    : []

  // Context for UI
  const displayUser = targetAdmin || user
  const isSuperAdminGlobal = user?.role === 'super_admin' && !targetAdminId

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER HELPERS
  // ─────────────────────────────────────────────────────────────────────────────

  const renderSuperAdminStats = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-shrink-0">
      <div className="group relative overflow-hidden bg-slate-900 border border-slate-800 rounded-2xl p-4 text-white shadow-lg transition-all duration-300 hover:border-blue-500/50">
        <div className="relative z-10">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.25em] mb-1">{t('dashboard.totalAdmins')}</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-3xl font-black tracking-tighter">{adminStats.totalAdmins}</h3>
            <div className="flex items-center gap-1 px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20">
              <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[9px] font-bold uppercase">{adminStats.activeAdmins} Live</span>
            </div>
          </div>
        </div>
        <Users size={60} className="absolute -right-3 -bottom-3 text-white/5 group-hover:scale-110 transition-transform duration-500" />
      </div>

      <div className="group relative overflow-hidden bg-white border border-gray-100 rounded-2xl p-4 shadow-md transition-all duration-300 hover:shadow-lg hover:border-blue-100">
        <div className="relative z-10">
          <p className="text-[9px] font-black text-gray-400 uppercase tracking-[0.25em] mb-1">{t('dashboard.totalProperties')}</p>
          <h3 className="text-3xl font-black text-gray-900 tracking-tighter">{stats.totalProperties}</h3>
          <div className="mt-2 flex items-center gap-4 text-[10px] font-black uppercase">
            <span className="text-orange-500 flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-orange-500" /> {stats.forSale} Sale
            </span>
            <span className="text-violet-500 flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-violet-500" /> {stats.forRent} Rent
            </span>
          </div>
        </div>
        <Building size={60} className="absolute -right-3 -bottom-3 text-gray-50 group-hover:scale-110 transition-transform duration-500" />
      </div>

      <div className="group relative overflow-hidden bg-white border border-gray-100 rounded-2xl p-4 shadow-md transition-all duration-300 hover:shadow-lg hover:border-emerald-100">
        <div className="relative z-10">
          <p className="text-[9px] font-black text-gray-400 uppercase tracking-[0.25em] mb-1">{t('contracts.title') || 'Transactions'}</p>
          <h3 className="text-3xl font-black text-gray-900 tracking-tighter">{stats.totalTransactions}</h3>
          <div className="mt-2">
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100 text-[9px] font-black uppercase">
              <TrendingUp size={10} /> System Performance Peak
            </div>
          </div>
        </div>
        <Activity size={60} className="absolute -right-3 -bottom-3 text-gray-50 group-hover:scale-110 transition-transform duration-500" />
      </div>
    </div>
  )

  const renderAdminStats = () => (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 flex-shrink-0">
      {[
        { label: t('dashboard.totalProperties'), val: stats.totalProperties, icon: Building, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' },
        { label: t('contracts.title') || 'Transactions', val: stats.totalTransactions, icon: FileText, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
        { label: t('dashboard.forSaleLabel'), val: stats.forSale, icon: Home, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100' },
        { label: t('dashboard.forRentLabel'), val: stats.forRent, icon: Calendar, color: 'text-violet-600', bg: 'bg-violet-50', border: 'border-violet-100' }
      ].map((s, idx) => (
        <div key={idx} className={`bg-white rounded-xl p-3 shadow-sm border border-gray-100 flex items-center gap-3 transition-all hover:shadow-md group relative overflow-hidden`}>
          <div className={`w-10 h-10 rounded-lg ${s.bg} flex items-center justify-center flex-shrink-0 ${s.color} group-hover:scale-110 transition-transform`}>
            <s.icon size={20} strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{s.label}</p>
            <h3 className="text-xl font-black text-gray-900 leading-none mt-0.5">{s.val}</h3>
          </div>
        </div>
      ))}
    </div>
  )

  return (
    <div className={`min-h-screen lg:h-screen flex flex-col overflow-y-auto lg:overflow-hidden transition-colors duration-700 ${isSuperAdminGlobal ? 'bg-slate-50' : 'bg-gray-50'}`}>
      {/* Monitoring Header Indicator */}
      {isMonitoring && targetAdmin && (
        <div className="bg-orange-600 text-white px-4 py-1.5 text-xs font-bold flex items-center justify-between shadow-lg z-40 sticky top-0">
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

      {/* Header */}
      <div className={`${isSuperAdminGlobal ? 'bg-slate-900 border-slate-800' : 'bg-white/80 border-gray-200'} backdrop-blur-md border-b sticky top-0 md:relative md:top-auto z-30 transition-all duration-500`}>
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-2.5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center overflow-hidden border transition-all duration-500 ${isSuperAdminGlobal ? 'bg-white/10 border-white/10 text-blue-400' : 'bg-primary/10 border-primary/5 text-primary'}`}>
                {displayUser?.office_logo ? (
                  <img src={displayUser.office_logo} alt="Office Logo" className="w-full h-full object-cover" />
                ) : (
                  <LayoutGrid size={20} />
                )}
              </div>
              <div className="min-w-0">
                <h1 className={`text-xl md:text-2xl font-black tracking-tighter leading-none transition-colors duration-500 truncate ${isSuperAdminGlobal ? 'text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300' : 'text-gray-900'}`}>
                  {isMonitoring ? targetAdmin?.name : t('dashboard.welcomeBack')}
                </h1>
                <p className={`text-[9px] md:text-[10px] mt-1 uppercase font-black tracking-[0.3em] transition-colors duration-500 truncate ${isSuperAdminGlobal ? 'text-blue-400/60' : 'text-primary/60'}`}>
                  {displayUser?.office_name || (isSuperAdminGlobal ? 'TERMINAL :: SYSTEM ALPHA' : 'REAL ESTATE MANAGEMENT SYSTEM')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto pb-1 md:pb-0 scrollbar-hide">
              {!isMonitoring && (
                <>
                  <button
                    onClick={() => router.push('/listings')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all duration-300 font-bold text-xs shadow-sm active:scale-95 border whitespace-nowrap ${isSuperAdminGlobal
                      ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}
                  >
                    <Eye size={16} />
                    <span>{t('navigation.listings')}</span>
                  </button>
                  <button
                    onClick={() => router.push('/map')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all duration-300 font-bold text-xs shadow-lg active:scale-95 border whitespace-nowrap ${isSuperAdminGlobal
                      ? 'bg-blue-600 border-blue-500 text-white hover:bg-blue-500 shadow-blue-900/40'
                      : 'bg-primary border-primary-600 text-white hover:bg-primary-700 shadow-primary/20'}`}
                  >
                    <Plus size={16} />
                    <span>{t('actions.addProperty')}</span>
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
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all duration-300 font-bold text-xs shadow-sm active:scale-95 border whitespace-nowrap ${isSuperAdminGlobal
                    ? 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white'
                    : 'bg-white border-gray-200 text-red-600 hover:bg-red-50'}`}
                  title="Logout"
                >
                  <LogOut size={18} />
                  <span className="hidden lg:inline">Logout</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-[1920px] mx-auto px-4 sm:px-6 py-3 w-full flex flex-col gap-3 overflow-y-auto">

        {/* Account Plan Warning for Admin Users */}
        {!isSuperAdminGlobal && displayUser?.days_remaining !== null && displayUser?.days_remaining !== undefined && displayUser?.days_remaining <= 30 && (
          <div className="rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-sm border bg-gradient-to-r from-red-50 to-orange-50 border-red-200 text-red-900 flex-shrink-0">
            <div className="w-8 h-8 rounded-full bg-red-600 text-white flex-shrink-0 flex items-center justify-center shadow-md">
              <AlertTriangle size={16} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-[10px] uppercase tracking-tight">Access Period Ending Soon</h3>
              <p className="text-[10px] opacity-80 font-medium truncate sm:whitespace-normal">Your subscription expires in <span className="text-red-600">{displayUser.days_remaining} days</span>. Please contact the administrator.</p>
            </div>
          </div>
        )}

        {/* Super Admin Global: Show admins approaching expiry */}
        {isSuperAdminGlobal && expiringAdmins.length > 0 && (
          <div className="bg-white rounded-xl p-3 shadow-sm border border-orange-100 flex-shrink-0">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={14} className="text-orange-500 flex-shrink-0" />
              <h3 className="font-bold text-[10px] text-gray-900 uppercase tracking-wide truncate">Expiring Accounts</h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {expiringAdmins.slice(0, 4).map(admin => (
                <div key={admin.id} className="p-2 rounded-lg border bg-orange-50/50 border-orange-100 flex items-center justify-between group hover:bg-orange-100/50 transition-colors cursor-pointer" onClick={() => router.push(`/super-admin/admins/${admin.id}`)}>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold group-hover:text-orange-700 transition-colors block truncate">{admin.name}</span>
                    <span className="text-[8px] font-medium text-gray-400 uppercase truncate block">{admin.account_plan}</span>
                  </div>
                  <span className="text-[9px] font-bold bg-orange-600 text-white px-1.5 py-0.5 rounded shadow-sm flex-shrink-0 ms-2">{admin.days_remaining}D</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stats Section */}
        <div className="flex-shrink-0">
          {isSuperAdminGlobal ? renderSuperAdminStats() : renderAdminStats()}
        </div>

        {/* Main Dashboard Content - Balanced 3-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-12 gap-3 flex-shrink-0">

          {/* Left Column: Quick Actions */}
          <div className="xl:col-span-4 flex flex-col gap-3">

            <div className="flex items-center gap-2 px-1">
              <div className="w-1 h-1 rounded-full bg-blue-500 animate-pulse" />
              <h2 className={`text-[9px] font-bold uppercase tracking-wider ${isSuperAdminGlobal ? 'text-slate-400' : 'text-gray-500'}`}>
                {t('dashboard.quickActions')}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { label: t('navigation.map') || 'System Map', icon: MapIcon, color: 'bg-blue-600', href: '/map' },
                { label: t('dashboard.browseListings'), icon: LayoutGrid, color: 'bg-emerald-500', href: '/listings' },
                { label: t('dashboard.manageClients'), icon: Users, color: 'bg-violet-500', href: '/clients' },
                { label: t('dashboard.soldArchive'), icon: Archive, color: 'bg-rose-500', href: '/archive' }
              ].map((action, i) => (
                <button
                  key={i}
                  onClick={() => router.push(action.href)}
                  className={`group rounded-xl p-3 shadow-sm border transition-all flex flex-col items-center justify-center gap-2 hover:shadow-md hover:-translate-y-0.5 active:scale-95 ${isSuperAdminGlobal ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}
                >
                  <div className={`w-9 h-9 rounded-lg ${action.color} flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform`}>
                    <action.icon size={18} />
                  </div>
                  <h3 className={`text-[9px] font-bold uppercase tracking-wide leading-tight text-center ${isSuperAdminGlobal ? 'text-white' : 'text-gray-900'}`}>{action.label}</h3>
                </button>
              ))}
            </div>

            {/* System Status Card */}
            <div className={`rounded-xl p-3 shadow-sm border ${isSuperAdminGlobal ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle size={14} className="text-emerald-500" />
                <h3 className={`text-[9px] font-bold uppercase tracking-wide ${isSuperAdminGlobal ? 'text-slate-300' : 'text-gray-900'}`}>System Status</h3>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className={isSuperAdminGlobal ? 'text-slate-400' : 'text-gray-500'}>Database</span>
                  <span className="flex items-center gap-1 text-emerald-600 font-bold">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Online
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className={isSuperAdminGlobal ? 'text-slate-400' : 'text-gray-500'}>Properties</span>
                  <span className={`font-bold ${isSuperAdminGlobal ? 'text-white' : 'text-gray-900'}`}>{stats.totalProperties}</span>
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className={isSuperAdminGlobal ? 'text-slate-400' : 'text-gray-500'}>Last Sync</span>
                  <span className={`font-medium ${isSuperAdminGlobal ? 'text-slate-300' : 'text-gray-600'}`}>Just now</span>
                </div>
              </div>
            </div>
          </div>

          {/* Middle Column: Map (Compact) */}
          <div className="xl:col-span-5 flex flex-col gap-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                <h2 className={`text-[9px] font-bold uppercase tracking-wider ${isSuperAdminGlobal ? 'text-slate-400' : 'text-gray-500'}`}>
                  {t('navigation.map')}
                </h2>
              </div>
              <button
                onClick={() => router.push('/map')}
                className={`text-[9px] font-bold uppercase tracking-wide px-2 py-1 rounded-lg transition-colors ${isSuperAdminGlobal ? 'text-blue-400 hover:bg-slate-800' : 'text-primary hover:bg-gray-50'}`}
              >
                View Full
              </button>
            </div>

            <div className={`rounded-xl shadow-md border overflow-hidden h-[320px] ${isSuperAdminGlobal ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
              <div className="w-full h-full relative">
                <MapContainer
                  center={miniMapCenter}
                  zoom={11}
                  attributionControl={false}
                  style={{ height: '100%', width: '100%' }}
                  className="rounded-lg"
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
          </div>

          {/* Right Column: Overview Stats */}
          <div className="xl:col-span-3 flex flex-col gap-3">
            <div className="flex items-center gap-2 px-1">
              <div className="w-1 h-1 rounded-full bg-violet-500 animate-pulse" />
              <h2 className={`text-[9px] font-bold uppercase tracking-wider ${isSuperAdminGlobal ? 'text-slate-400' : 'text-gray-500'}`}>
                Overview
              </h2>
            </div>

            <div className="space-y-2">
              {/* Properties Breakdown */}
              <div className={`rounded-xl p-3 shadow-sm border ${isSuperAdminGlobal ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
                <h3 className={`text-[9px] font-bold uppercase tracking-wide mb-2 ${isSuperAdminGlobal ? 'text-slate-300' : 'text-gray-900'}`}>Properties</h3>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] flex items-center gap-1.5 ${isSuperAdminGlobal ? 'text-slate-400' : 'text-gray-600'}`}>
                      <div className="w-2 h-2 rounded-sm bg-orange-500" />
                      For Sale
                    </span>
                    <span className={`text-sm font-bold ${isSuperAdminGlobal ? 'text-white' : 'text-gray-900'}`}>{stats.forSale}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] flex items-center gap-1.5 ${isSuperAdminGlobal ? 'text-slate-400' : 'text-gray-600'}`}>
                      <div className="w-2 h-2 rounded-sm bg-violet-500" />
                      For Rent
                    </span>
                    <span className={`text-sm font-bold ${isSuperAdminGlobal ? 'text-white' : 'text-gray-900'}`}>{stats.forRent}</span>
                  </div>
                  <div className="pt-1.5 mt-1.5 border-t border-gray-100 flex items-center justify-between">
                    <span className={`text-[10px] font-bold ${isSuperAdminGlobal ? 'text-slate-300' : 'text-gray-700'}`}>Total Active</span>
                    <span className={`text-base font-bold ${isSuperAdminGlobal ? 'text-blue-400' : 'text-primary'}`}>{stats.totalProperties}</span>
                  </div>
                </div>
              </div>

              {/* Transactions Card */}
              <div className={`rounded-xl p-3 shadow-sm border ${isSuperAdminGlobal ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
                <h3 className={`text-[9px] font-bold uppercase tracking-wide mb-2 ${isSuperAdminGlobal ? 'text-slate-300' : 'text-gray-900'}`}>Transactions</h3>
                <div className="flex items-baseline gap-2">
                  <span className={`text-2xl font-bold ${isSuperAdminGlobal ? 'text-white' : 'text-gray-900'}`}>{stats.totalTransactions}</span>
                  <span className={`text-[10px] ${isSuperAdminGlobal ? 'text-slate-400' : 'text-gray-500'}`}>completed</span>
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-emerald-600 text-[10px] font-bold">
                  <TrendingUp size={12} />
                  Active system
                </div>
              </div>

              {/* Quick Info */}
              {isSuperAdminGlobal && (
                <div className={`rounded-xl p-3 shadow-sm border ${isSuperAdminGlobal ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
                  <h3 className={`text-[9px] font-bold uppercase tracking-wide mb-2 ${isSuperAdminGlobal ? 'text-slate-300' : 'text-gray-900'}`}>Admins</h3>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">Total</span>
                      <span className="font-bold text-white">{adminStats.totalAdmins}</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">Active</span>
                      <span className="font-bold text-emerald-400">{adminStats.activeAdmins}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
