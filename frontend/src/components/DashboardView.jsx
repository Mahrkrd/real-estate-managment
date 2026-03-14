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
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-shrink-0">
      <div className="group relative overflow-hidden bg-slate-900 border border-slate-800 rounded-3xl p-6 text-white shadow-2xl transition-all duration-500 hover:border-blue-500/50">
        <div className="relative z-10">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2">{t('dashboard.totalAdmins')}</p>
          <div className="flex items-baseline gap-3">
            <h3 className="text-4xl font-black tracking-tighter">{adminStats.totalAdmins}</h3>
            <div className="flex items-center gap-1.5 px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-bold uppercase">{adminStats.activeAdmins} Live</span>
            </div>
          </div>
        </div>
        <Users size={80} className="absolute -right-4 -bottom-4 text-white/5 group-hover:scale-110 transition-transform duration-700" />
      </div>

      <div className="group relative overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-xl transition-all duration-500 hover:shadow-2xl hover:border-blue-100">
        <div className="relative z-10">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] mb-2">{t('dashboard.totalProperties')}</p>
          <h3 className="text-4xl font-black text-gray-900 tracking-tighter">{stats.totalProperties}</h3>
          <div className="mt-3 flex items-center gap-6 text-[11px] font-black uppercase">
            <span className="text-orange-500 flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-orange-500" /> {stats.forSale} Sale
            </span>
            <span className="text-violet-500 flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-violet-500" /> {stats.forRent} Rent
            </span>
          </div>
        </div>
        <Building size={80} className="absolute -right-4 -bottom-4 text-gray-50 group-hover:scale-110 transition-transform duration-700" />
      </div>

      <div className="group relative overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-xl transition-all duration-500 hover:shadow-2xl hover:border-emerald-100">
        <div className="relative z-10">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] mb-2">{t('contracts.title') || 'Transactions'}</p>
          <h3 className="text-4xl font-black text-gray-900 tracking-tighter">{stats.totalTransactions}</h3>
          <div className="mt-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100 text-[10px] font-black uppercase">
              <TrendingUp size={12} /> System Performance Peak
            </div>
          </div>
        </div>
        <Activity size={80} className="absolute -right-4 -bottom-4 text-gray-50 group-hover:scale-110 transition-transform duration-700" />
      </div>
    </div>
  )

  const renderAdminStats = () => (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 flex-shrink-0">
      {[
        { label: t('dashboard.totalProperties'), val: stats.totalProperties, icon: Building, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' },
        { label: t('contracts.title') || 'Transactions', val: stats.totalTransactions, icon: FileText, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
        { label: t('dashboard.forSaleLabel'), val: stats.forSale, icon: Home, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100' },
        { label: t('dashboard.forRentLabel'), val: stats.forRent, icon: Calendar, color: 'text-violet-600', bg: 'bg-violet-50', border: 'border-violet-100' }
      ].map((s, idx) => (
        <div key={idx} className={`bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-4 transition-all hover:shadow-md hover:-rotate-1 group relative overflow-hidden`}>
          <div className={`w-12 h-12 rounded-xl ${s.bg} flex items-center justify-center flex-shrink-0 ${s.color} group-hover:scale-110 transition-transform`}>
            <s.icon size={24} strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{s.label}</p>
            <h3 className="text-2xl font-black text-gray-900 leading-none mt-1">{s.val}</h3>
          </div>
          <div className="absolute bottom-0 right-0 w-full h-1 bg-gray-50 group-hover:bg-primary transition-colors duration-500 opacity-20" />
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
      <div className={`${isSuperAdminGlobal ? 'bg-slate-900 border-slate-800' : 'bg-white/80 border-gray-200'} backdrop-blur-md border-b sticky top-0 md:relative md:top-auto z-30 transition-all duration-700`}>
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-4 md:py-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex-shrink-0 flex items-center justify-center overflow-hidden border transition-all duration-700 ${isSuperAdminGlobal ? 'bg-white/10 border-white/10 text-blue-400' : 'bg-primary/10 border-primary/5 text-primary'}`}>
                {displayUser?.office_logo ? (
                  <img src={displayUser.office_logo} alt="Office Logo" className="w-full h-full object-cover" />
                ) : (
                  <LayoutGrid size={24} />
                )}
              </div>
              <div className="min-w-0">
                <h1 className={`text-2xl md:text-4xl font-black tracking-tighter leading-none transition-colors duration-700 truncate ${isSuperAdminGlobal ? 'text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300' : 'text-gray-900'}`}>
                  {isMonitoring ? targetAdmin?.name : t('dashboard.welcomeBack')}
                </h1>
                <p className={`text-[10px] md:text-[11px] mt-2 uppercase font-black tracking-[0.4em] transition-colors duration-700 truncate ${isSuperAdminGlobal ? 'text-blue-400/60' : 'text-primary/60'}`}>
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

      <div className="flex-1 max-w-[1920px] mx-auto px-4 sm:px-6 py-5 w-full flex flex-col gap-6 lg:overflow-hidden overflow-y-visible">

        {/* Account Plan Warning for Admin Users */}
        {!isSuperAdminGlobal && displayUser?.days_remaining !== null && displayUser?.days_remaining !== undefined && displayUser?.days_remaining <= 30 && (
          <div className="rounded-2xl px-5 py-3 flex items-center gap-4 shadow-sm border bg-gradient-to-r from-red-50 to-orange-50 border-red-200 text-red-900 flex-shrink-0">
            <div className="w-10 h-10 rounded-full bg-red-600 text-white flex-shrink-0 flex items-center justify-center shadow-lg shadow-red-200">
              <AlertTriangle size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-black text-xs uppercase tracking-tight">Access Period Ending Soon</h3>
              <p className="text-xs opacity-80 font-bold truncate sm:whitespace-normal">Your subscription expires in <span className="text-red-600">{displayUser.days_remaining} days</span>. Please contact the administrator for renewal.</p>
            </div>
          </div>
        )}

        {/* Super Admin Global: Show admins approaching expiry */}
        {isSuperAdminGlobal && expiringAdmins.length > 0 && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-orange-100 flex-shrink-0 overflow-hidden">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle size={16} className="text-orange-500 flex-shrink-0" />
                <h3 className="font-black text-[11px] text-gray-900 uppercase tracking-widest truncate">Action Required: Expiring Accounts</h3>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {expiringAdmins.slice(0, 4).map(admin => (
                <div key={admin.id} className="p-3 rounded-xl border bg-orange-50/50 border-orange-100 flex items-center justify-between group hover:bg-orange-100/50 transition-colors cursor-pointer" onClick={() => router.push(`/super-admin/admins/${admin.id}`)}>
                  <div className="min-w-0">
                    <span className="text-[11px] font-black group-hover:text-orange-700 transition-colors block truncate">{admin.name}</span>
                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter truncate block">{admin.account_plan}</span>
                  </div>
                  <span className="text-[10px] font-black bg-orange-600 text-white px-2 py-0.5 rounded-lg shadow-sm shadow-orange-200 flex-shrink-0 ms-2">{admin.days_remaining}D</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stats Section */}
        <div className="flex-shrink-0">
          {isSuperAdminGlobal ? renderSuperAdminStats() : renderAdminStats()}
        </div>

        {/* Middle Section: Quick Actions & Map */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-12 gap-8 lg:min-h-0">

          {/* Dashboard Left Column: Insights & Actions */}
          <div className="xl:col-span-4 flex flex-col gap-6 lg:min-h-0">

            {/* Quick Links Section */}
            <div className="flex flex-col gap-4 flex-shrink-0">
              <div className="flex items-center justify-between px-2">
                <h2 className={`text-[11px] font-black uppercase tracking-[0.5em] flex items-center gap-3 ${isSuperAdminGlobal ? 'text-slate-400' : 'text-gray-900'}`}>
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse flex-shrink-0" />
                  <span className="truncate">{t('dashboard.quickActions')}</span>
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {[
                  { label: t('navigation.map') || 'System Map', sub: 'Interactive', icon: MapIcon, color: 'bg-blue-600', href: '/map' },
                  { label: t('dashboard.browseListings'), sub: 'Inventory', icon: LayoutGrid, color: 'bg-emerald-500', href: '/listings' },
                  { label: t('dashboard.manageClients'), sub: 'Client Portal', icon: Users, color: 'bg-violet-500', href: '/clients' },
                  { label: t('dashboard.soldArchive'), sub: 'Completed', icon: Archive, color: 'bg-rose-500', href: '/archive' }
                ].map((action, i) => (
                  <button
                    key={i}
                    onClick={() => router.push(action.href)}
                    className={`group relative rounded-3xl p-4 sm:p-5 shadow-sm border transition-all flex flex-col items-center justify-center text-center gap-3 sm:gap-4 hover:shadow-2xl hover:-translate-y-1 active:scale-95 ${isSuperAdminGlobal ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}
                  >
                    <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl ${action.color} flex items-center justify-center text-white shadow-xl shadow-${action.color}/20 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500`}>
                      <action.icon size={24} />
                    </div>
                    <div className="min-w-0">
                      <h3 className={`text-[10px] sm:text-[11px] font-black uppercase tracking-wider leading-tight break-words ${isSuperAdminGlobal ? 'text-white' : 'text-gray-900'}`}>{action.label}</h3>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Recent Activity / Listings Section */}
            <div className={`flex-1 lg:min-h-0 flex flex-col rounded-[2.5rem] p-6 border shadow-xl relative overflow-hidden transition-all duration-700 ${isSuperAdminGlobal ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-50'}`}>
              <div className="relative z-10 flex flex-col h-full">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center text-blue-500">
                      <Activity size={20} />
                    </div>
                    <div>
                      <h4 className={`text-md font-black uppercase tracking-wider ${isSuperAdminGlobal ? 'text-white' : 'text-gray-900'}`}>{t('dashboard.recentActivity') || 'Recent Feed'}</h4>
                      <p className="text-[9px] text-gray-400 font-bold uppercase tracking-[0.2em]">Latest Updates</p>
                    </div>
                  </div>
                  <button onClick={() => router.push('/archive')} className="text-[10px] font-black uppercase tracking-widest text-blue-500 hover:text-blue-600 transition-colors">
                    View All
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto scrollbar-hide space-y-4">
                  {(stats.recentProperties.slice(0, 5).length > 0) ? (
                    stats.recentProperties.slice(0, 5).map((p, i) => (
                      <div key={i} className={`p-4 rounded-2xl border transition-all hover:scale-[1.01] cursor-pointer group flex items-center gap-4 ${isSuperAdminGlobal ? 'bg-slate-800/50 border-slate-700/50 hover:bg-slate-800' : 'bg-gray-50/50 border-gray-100 hover:bg-white hover:shadow-md'}`}>
                        <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-gray-200">
                          <img src={p.image || p.images?.[0]} alt={p.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h5 className={`text-[13px] font-black truncate mb-0.5 ${isSuperAdminGlobal ? 'text-white' : 'text-gray-900'}`}>{p.title}</h5>
                          <p className="text-[10px] text-gray-400 font-bold uppercase truncate">{p.city} • ${p.price?.toLocaleString()}</p>
                        </div>
                        <div className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase ${p.status === 'Sale' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-blue-500/10 text-blue-500'}`}>
                          {p.status}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center py-12">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4 text-gray-300">
                        <Archive size={32} />
                      </div>
                      <p className="text-sm font-bold text-gray-400 italic">No recent activity found</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Map Column */}
          <div className="xl:col-span-8 flex flex-col gap-6 lg:min-h-0">
            <div className="flex items-center justify-between px-2 flex-shrink-0">
              <h2 className={`text-[11px] font-black uppercase tracking-[0.5em] flex items-center gap-3 ${isSuperAdminGlobal ? 'text-slate-400' : 'text-gray-900'}`}>
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
                <span className="truncate">{t('navigation.map')}</span>
              </h2>
            </div>

            <div className="flex-1 min-h-[400px] lg:min-h-0 bg-white rounded-[2.5rem] shadow-2xl border border-gray-100 p-2 sm:p-3 relative group overflow-hidden transition-all duration-700 hover:shadow-primary/5">
              <div className="w-full h-full rounded-[2rem] overflow-hidden border border-gray-50 relative">
                <MapContainer
                  center={miniMapCenter}
                  zoom={11}
                  attributionControl={false}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

                  {allPoints.slice(0, 100).map((p, idx) => {
                    if (!p.lat || !p.lng) return null;

                    let L;
                    if (typeof window !== 'undefined') {
                      L = require('leaflet');
                    }

                    const isBuilding = p.office_name === undefined; // Simple heuristic
                    const color = isBuilding ? '#2563eb' : '#3b82f6';

                    const icon = L?.divIcon({
                      className: 'custom-premium-marker',
                      html: `<div class="w-8 h-8 rounded-full bg-white shadow-2xl flex items-center justify-center p-1">
                                  <div class="w-full h-full rounded-full" style="background-color: ${color}"></div>
                                </div>`,
                      iconSize: [32, 32],
                      iconAnchor: [16, 16]
                    });

                    return (
                      <Marker
                        key={idx}
                        position={[parseFloat(p.lat), parseFloat(p.lng)]}
                        icon={icon}
                      >
                        <Popup>
                          <div className="text-sm font-black p-1 text-gray-900">{p.title || p.name}</div>
                        </Popup>
                      </Marker>
                    )
                  })}
                </MapContainer>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
