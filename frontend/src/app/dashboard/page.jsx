'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import 'leaflet/dist/leaflet.css'
import { useAuthStore } from '../../lib/auth'
import { usePropertyStore, useAdminStore, useBuildingStore, useContractStore } from '../../lib/data'
import { useLanguageStore } from '../../lib/data'
import {
  MapPin,
  Users,
  DollarSign,
  TrendingUp,
  Home,
  Calendar,
  Eye,
  Building,
  ArrowRight,
  Plus,
  ChevronRight,
  AlertTriangle,
  Clock,
  Archive,
  Search,
  Map as MapIcon,
  FileText,
  LayoutGrid,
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
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-6">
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
                <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                  {t('dashboard.welcomeBack')}
                </h1>
              </div>
              <p className="text-sm text-gray-500 mt-1 ms-12">
                {user?.role === 'super_admin'
                  ? t('dashboard.manageOffice')
                  : t('dashboard.manageListings')
                }
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.push('/listings')}
                className="flex items-center gap-2 px-5 py-2.5 text-gray-700 bg-white border border-gray-200 rounded-2xl hover:bg-gray-50 hover:border-gray-300 transition-all duration-300 font-bold text-sm shadow-sm active:scale-95"
              >
                <Eye size={18} className="text-gray-400" />
                <span>{t('navigation.listings')}</span>
              </button>
              <button
                onClick={() => router.push('/map')}
                className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-2xl hover:bg-primary-700 transition-all duration-300 font-bold text-sm shadow-lg shadow-primary/20 active:scale-95"
              >
                <Plus size={18} />
                <span>{t('actions.addProperty')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden max-w-[1920px] mx-auto px-4 sm:px-6 py-4 w-full flex flex-col space-y-4">
        {/* Account Plan Warning for Admin Users */}
        {user?.role !== 'super_admin' && user?.days_remaining !== null && user?.days_remaining !== undefined && user?.days_remaining <= 30 && (
          <div className={`rounded-xl p-4 flex items-start gap-3 shadow-sm ${user.days_remaining <= 0
            ? 'bg-red-50 border border-red-200'
            : user.days_remaining <= 7
              ? 'bg-orange-50 border border-orange-200'
              : 'bg-yellow-50 border border-yellow-200'
            }`}>
            <AlertTriangle size={24} className={`flex-shrink-0 mt-0.5 ${user.days_remaining <= 0 ? 'text-red-500' :
              user.days_remaining <= 7 ? 'text-orange-500' : 'text-yellow-500'
              }`} />
            <div>
              <h3 className={`font-bold text-sm ${user.days_remaining <= 0 ? 'text-red-800' :
                user.days_remaining <= 7 ? 'text-orange-800' : 'text-yellow-800'
                }`}>
                {user.days_remaining <= 0
                  ? 'Your account plan has expired!'
                  : `Your account plan expires in ${user.days_remaining} days`
                }
              </h3>
              <p className={`text-xs mt-1 ${user.days_remaining <= 0 ? 'text-red-600' :
                user.days_remaining <= 7 ? 'text-orange-600' : 'text-yellow-600'
                }`}>
                {user.days_remaining <= 0
                  ? 'Please contact the super admin to renew your account. Your service will be stopped until renewal.'
                  : 'Please contact the super admin to renew your account before it expires to avoid service interruption.'
                }
              </p>
              <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                <Clock size={12} />
                <span>Plan: {user.account_plan === 'trial' ? '10-Day Trial' : '1-Year Plan'}</span>
                {user.plan_expires_at && (
                  <>
                    <span>•</span>
                    <span>Expires: {new Date(user.plan_expires_at).toLocaleDateString()}</span>
                  </>
                )}
              </div>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Total Properties */}
          <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-black/5 border border-white hover:shadow-blue-500/10 transition-all duration-700 relative overflow-hidden group">
            <div className="absolute -right-8 -top-8 text-blue-500/5 group-hover:scale-110 group-hover:rotate-12 transition-all duration-1000 transform-gpu select-none">
              <Building size={200} />
            </div>
            <div className="relative z-10">
              <div className="w-16 h-16 flex items-center justify-center bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg shadow-blue-500/20 text-white mb-6 transform group-hover:-rotate-3 transition-transform duration-500">
                <Building size={32} />
              </div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">{t('dashboard.totalProperties')}</p>
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-black text-gray-900 tracking-tighter leading-none">{stats.totalProperties}</span>
              </div>
            </div>
          </div>

          {/* For Sale */}
          <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-black/5 border border-white hover:shadow-emerald-500/10 transition-all duration-700 relative overflow-hidden group">
            <div className="absolute -right-8 -top-8 text-emerald-500/5 group-hover:scale-110 group-hover:rotate-12 transition-all duration-1000 transform-gpu select-none">
              <Home size={200} />
            </div>
            <div className="relative z-10">
              <div className="w-16 h-16 flex items-center justify-center bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-2xl shadow-lg shadow-emerald-500/20 text-white mb-6 transform group-hover:-rotate-3 transition-transform duration-500">
                <Home size={32} />
              </div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">{t('dashboard.forSaleLabel')}</p>
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-black text-gray-900 tracking-tighter leading-none">{stats.forSale}</span>
              </div>
            </div>
          </div>

          {/* For Rent */}
          <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-black/5 border border-white hover:shadow-violet-500/10 transition-all duration-700 relative overflow-hidden group">
            <div className="absolute -right-8 -top-8 text-violet-500/5 group-hover:scale-110 group-hover:rotate-12 transition-all duration-1000 transform-gpu select-none">
              <Calendar size={200} />
            </div>
            <div className="relative z-10">
              <div className="w-16 h-16 flex items-center justify-center bg-gradient-to-br from-violet-500 to-purple-700 rounded-2xl shadow-lg shadow-violet-500/20 text-white mb-6 transform group-hover:-rotate-3 transition-transform duration-500">
                <Calendar size={32} />
              </div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">{t('dashboard.forRentLabel')}</p>
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-black text-gray-900 tracking-tighter leading-none">{stats.forRent}</span>
              </div>
            </div>
          </div>

          {/* Total Sales Value */}
          <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-black/5 border border-white hover:shadow-emerald-500/10 transition-all duration-700 relative overflow-hidden group col-span-1 md:col-span-3 lg:col-span-1">
            <div className="absolute -right-8 -top-8 text-emerald-500/5 group-hover:scale-110 group-hover:rotate-12 transition-all duration-1000 transform-gpu select-none">
              <DollarSign size={200} />
            </div>
            <div className="relative z-10">
              <div className="w-16 h-16 flex items-center justify-center bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl shadow-lg shadow-emerald-500/20 text-white mb-6 transform group-hover:-rotate-3 transition-transform duration-500">
                <DollarSign size={32} />
              </div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">{t('clients.totalValue') || 'Total Sales'}</p>
              <div className="flex items-baseline gap-1 overflow-hidden">
                <span className="text-2xl font-black text-gray-400">$</span>
                <span className="text-4xl sm:text-5xl font-black text-gray-900 tracking-tighter leading-none truncate hover:overflow-visible transition-all">
                  {new Intl.NumberFormat('en-US').format(stats.totalSales)}
                </span>
              </div>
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
          {/* Quick Actions */}
          <div className="lg:col-span-8 flex flex-col gap-3 min-h-0">
            <h2 className="text-lg font-bold text-gray-900 px-1 mb-1 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-primary rounded-full"></div>
                {t('dashboard.quickActions')}
              </div>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 flex-1 min-h-0">
              {/* Card 1: Add Property */}
              <button
                onClick={() => router.push('/map')}
                className="group relative bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 hover:shadow-xl hover:border-primary/20 transition-all duration-500 overflow-hidden text-left h-full flex flex-col justify-between min-h-[160px]"
              >
                <div className="absolute -right-6 -top-6 w-32 h-32 bg-primary/5 rounded-full group-hover:scale-150 transition-transform duration-700"></div>
                <div className="relative z-10">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-4 group-hover:scale-110 transition-transform duration-500">
                    <Plus size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 group-hover:text-primary transition-colors">{t('actions.addProperty')}</h3>
                  <p className="text-sm text-gray-500 mt-1 line-clamp-1">{t('dashboard.addPropertyOnMap')}</p>
                </div>
                <div className="relative z-10 flex items-center justify-between mt-4">
                  <span className="text-xs font-bold text-primary tracking-wider uppercase opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-x-[-10px] group-hover:translate-x-0">{t('dashboard.startAdding') ? t('dashboard.startAdding').split('.')[0] : 'Go to Map'}</span>
                  <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all duration-500">
                    <ArrowRight size={16} />
                  </div>
                </div>
              </button>

              {/* Card 2: Browse Property */}
              <button
                onClick={() => router.push('/listings')}
                className="group relative bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 hover:shadow-xl hover:border-emerald-500/20 transition-all duration-500 overflow-hidden text-left h-full flex flex-col justify-between min-h-[160px]"
              >
                <div className="absolute -right-6 -top-6 w-32 h-32 bg-emerald-500/5 rounded-full group-hover:scale-150 transition-transform duration-700"></div>
                <div className="relative z-10">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 mb-4 group-hover:scale-110 transition-transform duration-500">
                    <LayoutGrid size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 group-hover:text-emerald-700 transition-colors">{t('dashboard.browseListings')}</h3>
                  <p className="text-sm text-gray-500 mt-1 line-clamp-1">{t('dashboard.viewManage')}</p>
                </div>
                <div className="relative z-10 flex items-center justify-between mt-4">
                  <span className="text-xs font-bold text-emerald-600 tracking-wider uppercase opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-x-[-10px] group-hover:translate-x-0">{t('dashboard.viewAll')}</span>
                  <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-all duration-500">
                    <ArrowRight size={16} />
                  </div>
                </div>
              </button>

              {/* Card 3: Manage Clients */}
              <button
                onClick={() => router.push('/clients')}
                className="group relative bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 hover:shadow-xl hover:border-violet-500/20 transition-all duration-500 overflow-hidden text-left h-full flex flex-col justify-between min-h-[160px]"
              >
                <div className="absolute -right-6 -top-6 w-32 h-32 bg-violet-500/5 rounded-full group-hover:scale-150 transition-transform duration-700"></div>
                <div className="relative z-10">
                  <div className="w-12 h-12 rounded-2xl bg-violet-50 flex items-center justify-center text-violet-600 mb-4 group-hover:scale-110 transition-transform duration-500">
                    <Users size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 group-hover:text-violet-700 transition-colors">{t('dashboard.manageClients')}</h3>
                  <p className="text-sm text-gray-500 mt-1 line-clamp-1">{t('dashboard.manageClientsDesc')}</p>
                </div>
                <div className="relative z-10 flex items-center justify-between mt-4">
                  <span className="text-xs font-bold text-violet-600 tracking-wider uppercase opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-x-[-10px] group-hover:translate-x-0">{t('dashboard.viewAll')}</span>
                  <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center group-hover:bg-violet-600 group-hover:text-white transition-all duration-500">
                    <ArrowRight size={16} />
                  </div>
                </div>
              </button>

              {/* Card 4: Archive */}
              <button
                onClick={() => router.push('/archive')}
                className="group relative bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 hover:shadow-xl hover:border-rose-500/20 transition-all duration-500 overflow-hidden text-left h-full flex flex-col justify-between min-h-[160px]"
              >
                <div className="absolute -right-6 -top-6 w-32 h-32 bg-rose-500/5 rounded-full group-hover:scale-150 transition-transform duration-700"></div>
                <div className="relative z-10">
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-600 mb-4 group-hover:scale-110 transition-transform duration-500">
                    <Archive size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 group-hover:text-rose-700 transition-colors">{t('dashboard.soldArchive')}</h3>
                  <p className="text-sm text-gray-500 mt-1 line-clamp-1">{t('dashboard.soldArchiveDesc')}</p>
                </div>
                <div className="relative z-10 flex items-center justify-between mt-4">
                  <span className="text-xs font-bold text-rose-600 tracking-wider uppercase opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-x-[-10px] group-hover:translate-x-0">{t('dashboard.viewAll')}</span>
                  <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center group-hover:bg-rose-600 group-hover:text-white transition-all duration-500">
                    <ArrowRight size={16} />
                  </div>
                </div>
              </button>
            </div>

            {/* Admin Specific Action */}
            {user?.role === 'super_admin' && (
              <div className="mt-2">
                <button
                  onClick={() => router.push('/super-admin/admins')}
                  className="w-full group bg-gradient-to-r from-indigo-600 to-violet-700 rounded-2xl p-4 shadow-lg hover:shadow-indigo-500/20 transition-all duration-300 flex items-center justify-between text-white"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 flex items-center justify-center bg-white/20 rounded-xl backdrop-blur-md">
                      <Users size={20} />
                    </div>
                    <div className="text-left">
                      <h3 className="text-base font-bold">{t('dashboard.manageAdmins')}</h3>
                      <p className="text-xs text-indigo-100 opacity-80">{t('dashboard.manageAdminsDesc')}</p>
                    </div>
                  </div>
                  <div className="w-8 h-8 flex items-center justify-center bg-white/10 rounded-full group-hover:translate-x-1 transition-transform">
                    <ChevronRight size={18} />
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Portfolio Summary Visuals */}
          <div className="lg:col-span-4 flex flex-col min-h-0">
            <h2 className="text-lg font-bold text-gray-900 px-1 mb-1 opacity-0 lg:opacity-100 hidden lg:block flex-shrink-0">
              &nbsp;
            </h2>
            <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-3xl p-[3px] text-white shadow-xl relative overflow-hidden h-full flex flex-col justify-between border border-gray-700">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-3xl -mr-20 -mt-20"></div>
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl -ml-20 -mb-20"></div>

              {/* Full-bleed map preview: static preview only */}
              <div className="relative z-10 h-full w-full p-0 block rounded-2xl overflow-hidden">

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
