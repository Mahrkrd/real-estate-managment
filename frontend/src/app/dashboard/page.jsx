'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import 'leaflet/dist/leaflet.css'
import { useAuthStore } from '../../lib/auth'
import { usePropertyStore, useAdminStore, useBuildingStore, useContractStore } from '../../lib/data'
import { useLanguageStore } from '../../lib/data'
import {
  Archive,
  Search,
  Map as MapIcon,
  FileText,
  LayoutGrid,
  Maximize2,
  X as CloseIcon,
  ChevronLeft,
  Eye,
  Plus,
  Home,
  Building,
  Users,
  AlertTriangle,
  TrendingUp,
  Calendar,
  Activity,
  CheckCircle
} from 'lucide-react'

// Dynamically import react-leaflet components for client-only rendering
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false })
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false })
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false })
const Popup = dynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false })

export default function DashboardPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const { fetchProperties, isLoading: isPropsLoading, properties: storeProperties, getProperties } = usePropertyStore()
  const { fetchAdmins, admins: storeAdmins, getAdmins } = useAdminStore()
  const { fetchBuildings, buildings: storeBuildings } = useBuildingStore()
  const { fetchContracts, contracts: storeContracts, getTotalContractValue } = useContractStore()
  const { t } = useLanguageStore()
  const [stats, setStats] = useState({
    totalProperties: 0,
    forSale: 0,
    forRent: 0,
    totalValue: 0,
    totalSales: 0,
    recentProperties: []
  })
  const [adminStats, setAdminStats] = useState({
    totalAdmins: 0,
    activeAdmins: 0
  })
  const [zoomedImage, setZoomedImage] = useState(null)
  // Mini-map center: use first precise property or building if available, otherwise fallback to Duhok
  const allPoints = [
    ...(storeProperties || []).filter(p => p.lat && p.lng),
    ...(storeBuildings || []).filter(b => b.lat && b.lng)
  ]
  const miniMapCenter = allPoints.length > 0
    ? [parseFloat(allPoints[0].lat), parseFloat(allPoints[0].lng)]
    : [36.8676, 43.0059]

  useEffect(() => {
    if (user) {
      fetchProperties()
      fetchBuildings()
      fetchContracts()
      if (user.role === 'super_admin') {
        fetchAdmins()
      }
    }
  }, [user, fetchProperties, fetchAdmins, fetchContracts, fetchBuildings])

  useEffect(() => {
    if (!user) return
    if (storeProperties.length === 0 && isPropsLoading) return

    const properties = getProperties(user)
    const admins = user.role === 'super_admin' ? getAdmins() : []

    const forSale = properties.filter(p => p.status === 'Sale')
    const forRent = properties.filter(p => p.status === 'Rent')
    const totalValue = forSale.reduce((sum, p) => sum + p.price, 0)
    const totalSales = getTotalContractValue(user)
    const recentProperties = properties
      .sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded))
      .slice(0, 5)

    setStats({
      totalProperties: properties.length,
      forSale: forSale.length,
      forRent: forRent.length,
      totalValue,
      totalSales,
      recentProperties
    })

    if (user.role === 'super_admin') {
      setAdminStats({
        totalAdmins: admins.length,
        activeAdmins: admins.filter(a => a.role === 'admin').length
      })
    }
  }, [user, storeProperties, storeAdmins, getProperties, getAdmins, isPropsLoading])

  // Precompute expiring admins list for super_admin view (avoid inline IIFE in JSX)
  const expiringAdmins = (user?.role === 'super_admin')
    ? getAdmins().filter(a => a.role !== 'super_admin' && a.days_remaining !== null && a.days_remaining !== undefined && a.days_remaining <= 30)
    : []

  return (
    <div className="h-screen bg-gray-50 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-1">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary overflow-hidden">
                  {user?.office_logo ? (
                    <img src={user.office_logo} alt="Office Logo" className="w-full h-full object-cover" />
                  ) : (
                    <LayoutGrid size={22} />
                  )}
                </div>
                <h1 className="text-xl font-black text-gray-900 tracking-tight">
                  {t('dashboard.welcomeBack')}
                </h1>
              </div>
              <p className="text-xs text-gray-500 mt-0.5 ms-12">
                {user?.role === 'super_admin'
                  ? t('dashboard.manageOffice')
                  : t('dashboard.manageListings')
                }
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.push('/listings')}
                className="flex items-center gap-2 px-3 py-1.5 text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all duration-300 font-bold text-xs shadow-sm active:scale-95"
              >
                <Eye size={16} className="text-gray-400" />
                <span>{t('navigation.listings')}</span>
              </button>
              <button
                onClick={() => router.push('/map')}
                className="flex items-center gap-2 px-3 py-1.5 bg-primary text-white rounded-xl hover:bg-primary-700 transition-all duration-300 font-bold text-xs shadow-lg shadow-primary/20 active:scale-95"
              >
                <Plus size={16} />
                <span>{t('actions.addProperty')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-[1920px] mx-auto px-4 sm:px-6 py-2 w-full flex flex-col space-y-2">
        {/* Account Plan Warning for Admin Users */}
        {user?.role !== 'super_admin' && user?.days_remaining !== null && user?.days_remaining !== undefined && user?.days_remaining <= 30 && (
          <div className={`rounded-xl px-4 py-2 flex items-start gap-3 shadow-sm border ${user.days_remaining <= 0
            ? 'bg-red-50 border-red-200'
            : user.days_remaining <= 7
              ? 'bg-orange-50 border-orange-200'
              : 'bg-yellow-50 border-yellow-200'
            }`}>
            <AlertTriangle size={20} className={`flex-shrink-0 mt-0.5 ${user.days_remaining <= 0 ? 'text-red-500' :
              user.days_remaining <= 7 ? 'text-orange-500' : 'text-yellow-500'
              }`} />
            <div className="flex-1">
              <h3 className={`font-bold text-xs ${user.days_remaining <= 0 ? 'text-red-800' :
                user.days_remaining <= 7 ? 'text-orange-800' : 'text-yellow-800'
                }`}>
                {user.days_remaining <= 0
                  ? 'Plan Expired!'
                  : `Plan expires in ${user.days_remaining} days`
                }
              </h3>
            </div>
          </div>
        )}

        {/* Super Admin: Show admins approaching expiry */}
        {user?.role === 'super_admin' && expiringAdmins.length > 0 && (
          <div className="bg-white rounded-xl p-3 shadow-sm border border-yellow-200 flex-shrink-0">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={18} className="text-yellow-500" />
              <h3 className="font-bold text-sm text-gray-900">{t('dashboard.expiringAdmins')}</h3>
            </div>
            <div className="space-y-2 max-h-24 overflow-y-auto pr-1">
              {expiringAdmins.map(admin => (
                <div key={admin.id} className={`flex items-center justify-between p-3 rounded-lg ${admin.days_remaining <= 0 ? 'bg-red-100' :
                  admin.days_remaining <= 7 ? 'bg-orange-100' : 'bg-yellow-100'
                  }`}>
                  <div>
                    <span className="font-semibold text-sm text-gray-800">{admin.name}</span>
                    <span className="text-xs text-gray-500 ms-2">({admin.email})</span>
                    <span className={`ms-2 text-xs font-bold px-2 py-0.5 rounded-full ${admin.account_plan === 'trial' ? 'bg-purple-100 text-purple-700' : 'bg-teal-100 text-teal-700'
                      }`}>
                      {admin.account_plan === 'trial' ? 'Trial' : 'Yearly'}
                    </span>
                  </div>
                  <span className={`text-xs font-bold ${admin.days_remaining <= 0 ? 'text-red-700' :
                    admin.days_remaining <= 7 ? 'text-orange-700' : 'text-yellow-700'
                    }`}>
                    {admin.days_remaining <= 0 ? 'EXPIRED' : `${admin.days_remaining} days left`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Total Properties */}
          <div className="bg-white rounded-xl p-2 shadow-sm border border-gray-100 flex items-center gap-2 transition-all hover:shadow-md hover:border-blue-100">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0 text-blue-600">
              <Building size={16} strokeWidth={2} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-medium text-gray-500 truncate">{t('dashboard.totalProperties')}</p>
              <h3 className="text-lg font-bold text-gray-900 leading-none mt-0.5">{stats.totalProperties}</h3>
            </div>
          </div>

          {/* For Sale */}
          <div className="bg-white rounded-xl p-2 shadow-sm border border-gray-100 flex items-center gap-2 transition-all hover:shadow-md hover:border-emerald-100">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0 text-emerald-600">
              <Home size={16} strokeWidth={2} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-medium text-gray-500 truncate">{t('dashboard.forSaleLabel')}</p>
              <h3 className="text-lg font-bold text-gray-900 leading-none mt-0.5">{stats.forSale}</h3>
            </div>
          </div>

          {/* For Rent */}
          <div className="bg-white rounded-xl p-2 shadow-sm border border-gray-100 flex items-center gap-2 transition-all hover:shadow-md hover:border-violet-100">
            <div className="w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center flex-shrink-0 text-violet-600">
              <Calendar size={16} strokeWidth={2} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-medium text-gray-500 truncate">{t('dashboard.forRentLabel')}</p>
              <h3 className="text-lg font-bold text-gray-900 leading-none mt-0.5">{stats.forRent}</h3>
            </div>
          </div>
        </div>

        {/* Super Admin Stats */}
        {user?.role === 'super_admin' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-shrink-0">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="w-12 h-12 flex items-center justify-center bg-indigo-50 rounded-full">
                <Users size={24} className="text-indigo-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{adminStats.totalAdmins}</p>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('dashboard.totalAdmins')}</p>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="w-10 h-10 flex items-center justify-center bg-teal-50 rounded-full">
                <TrendingUp size={20} className="text-teal-600" />
              </div>
              <div>
                <p className="text-xl font-bold text-gray-900">{adminStats.activeAdmins}</p>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{t('dashboard.activeAdmins')}</p>
              </div>
            </div>
          </div>
        )}

        {/* Actions & Summary Section */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-2 mb-1">
          {/* Quick Actions */}
          <div className="xl:col-span-2 flex flex-col gap-4">
            <h2 className="text-sm font-bold text-gray-900 px-1 flex items-center gap-2">
              <div className="w-1 h-4 bg-primary rounded-full"></div>
              {t('dashboard.quickActions')}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Card 1: Add Property */}
              <button
                onClick={() => router.push('/map')}
                className="bg-white rounded-xl p-2 shadow-sm border border-gray-100 hover:shadow-md hover:border-primary/30 transition-all flex flex-col text-start gap-1 h-full"
              >
                <div className="w-7 h-7 flex-shrink-0 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  <Plus size={16} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-gray-900">{t('actions.addProperty')}</h3>
                  <p className="text-[9px] text-gray-500 mt-0.5">{t('dashboard.addPropertyOnMap')}</p>
                </div>
              </button>

              {/* Card 2: Browse Property */}
              <button
                onClick={() => router.push('/listings')}
                className="bg-white rounded-xl p-2 shadow-sm border border-gray-100 hover:shadow-md hover:border-emerald-500/30 transition-all flex flex-col text-start gap-1 h-full"
              >
                <div className="w-7 h-7 flex-shrink-0 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <LayoutGrid size={16} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-gray-900">{t('dashboard.browseListings')}</h3>
                  <p className="text-[9px] text-gray-500 mt-0.5">{t('dashboard.viewManage')}</p>
                </div>
              </button>

              {/* Card 3: Manage Clients */}
              <button
                onClick={() => router.push('/clients')}
                className="bg-white rounded-xl p-2 shadow-sm border border-gray-100 hover:shadow-md hover:border-violet-500/30 transition-all flex flex-col text-start gap-1 h-full"
              >
                <div className="w-7 h-7 flex-shrink-0 rounded-lg bg-violet-50 flex items-center justify-center text-violet-600">
                  <Users size={16} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-gray-900">{t('dashboard.manageClients')}</h3>
                  <p className="text-[9px] text-gray-500 mt-0.5">{t('dashboard.manageClientsDesc')}</p>
                </div>
              </button>

              {/* Card 4: Archive */}
              <button
                onClick={() => router.push('/archive')}
                className="bg-white rounded-xl p-2 shadow-sm border border-gray-100 hover:shadow-md hover:border-rose-500/30 transition-all flex flex-col text-start gap-1 h-full"
              >
                <div className="w-7 h-7 flex-shrink-0 rounded-lg bg-rose-50 flex items-center justify-center text-rose-600">
                  <Archive size={16} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-gray-900">{t('dashboard.soldArchive')}</h3>
                  <p className="text-[9px] text-gray-500 mt-0.5">{t('dashboard.soldArchiveDesc')}</p>
                </div>
              </button>
            </div>

            {/* Admin Specific Action */}
            {user?.role === 'super_admin' && (
              <div className="mt-2 text-start">
                <button
                  onClick={() => router.push('/super-admin/admins')}
                  className="w-full bg-indigo-600 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex items-center justify-between text-white border border-indigo-500"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 flex items-center justify-center bg-white/20 rounded-xl">
                      <Users size={24} />
                    </div>
                    <div className="text-start">
                      <h3 className="text-lg font-bold">{t('dashboard.manageAdmins')}</h3>
                      <p className="text-sm text-indigo-100">{t('dashboard.manageAdminsDesc')}</p>
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Portfolio Summary Visuals */}
          <div className="xl:col-span-1 flex flex-col gap-1 min-h-[150px] h-full overflow-hidden">
            <h2 className="text-lg font-bold text-gray-900 px-1 opacity-0 xl:opacity-100 hidden xl:flex items-center gap-2">
              <div className="w-1.5 h-5 bg-transparent rounded-full"></div>
              &nbsp;
            </h2>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden h-full w-full">
              <div className="relative z-10 w-full h-full p-2 block rounded-2xl overflow-hidden">

                <MapContainer center={miniMapCenter} zoom={12} attributionControl={false} style={{ height: '100%', width: '100%' }} className="rounded-2xl">
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution=""
                  />
                  {/* Standalone Properties */}
                  {storeProperties && storeProperties.slice(0, 30).map(p => {
                    if (!p.lat || !p.lng || p.building_id) return null;

                    let L;
                    if (typeof window !== 'undefined') {
                      L = require('leaflet');
                    }

                    const icon = L?.divIcon({
                      className: 'custom-marker',
                      html: `<div class="w-6 h-6 rounded-full bg-primary border-2 border-white shadow-lg flex items-center justify-center">
                                <div class="w-2 h-2 rounded-full bg-white"></div>
                              </div>`,
                      iconSize: [24, 24],
                      iconAnchor: [12, 12]
                    });

                    return (
                      <Marker key={`prop-${p.id}`} position={[parseFloat(p.lat), parseFloat(p.lng)]} icon={icon}>
                        <Popup>{p.title || p.fullAddress}</Popup>
                      </Marker>
                    );
                  })}

                  {/* Buildings */}
                  {storeBuildings && storeBuildings.slice(0, 20).map(b => {
                    if (!b.lat || !b.lng) return null;

                    let L;
                    if (typeof window !== 'undefined') {
                      L = require('leaflet');
                    }

                    const icon = L?.divIcon({
                      className: 'custom-marker',
                      html: `<div class="w-7 h-7 rounded-lg bg-blue-600 border-2 border-white shadow-lg flex items-center justify-center">
                                <svg class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                  <path d="M3 21h18M3 7v14M13 3v18M13 7h8v14M8 12h2M8 16h2"/>
                                </svg>
                              </div>`,
                      iconSize: [28, 28],
                      iconAnchor: [14, 14]
                    });

                    return (
                      <Marker key={`bld-${b.id}`} position={[parseFloat(b.lat), parseFloat(b.lng)]} icon={icon}>
                        <Popup>{b.name || b.fullAddress}</Popup>
                      </Marker>
                    );
                  })}
                </MapContainer>
              </div>
              {/* Decorative dotted pattern */}
              <div className="absolute bottom-6 right-6 opacity-20 hidden md:block">
                <svg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
                  <g fill="#ffffff" fillRule="evenodd">
                    <circle cx="3" cy="3" r="3" />
                    <circle cx="15" cy="3" r="3" />
                    <circle cx="27" cy="3" r="3" />
                    <circle cx="39" cy="3" r="3" />
                    <circle cx="51" cy="3" r="3" />
                    <circle cx="3" cy="15" r="3" />
                    <circle cx="15" cy="15" r="3" />
                    <circle cx="27" cy="15" r="3" />
                    <circle cx="39" cy="15" r="3" />
                    <circle cx="51" cy="15" r="3" />
                    <circle cx="3" cy="27" r="3" />
                    <circle cx="15" cy="27" r="3" />
                    <circle cx="27" cy="27" r="3" />
                    <circle cx="39" cy="27" r="3" />
                    <circle cx="51" cy="27" r="3" />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
