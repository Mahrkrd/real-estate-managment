'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import 'leaflet/dist/leaflet.css'
import { useAuthStore } from '../../lib/auth'
import { usePropertyStore, useAdminStore } from '../../lib/data'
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
  const { t } = useLanguageStore()
  const [stats, setStats] = useState({
    totalProperties: 0,
    forSale: 0,
    forRent: 0,
    totalValue: 0,
    recentProperties: []
  })
  const [adminStats, setAdminStats] = useState({
    totalAdmins: 0,
    activeAdmins: 0
  })
  // Mini-map center: use first property if available, otherwise fallback to Duhok
  const miniMapCenter = storeProperties && storeProperties.length > 0
    ? [storeProperties[0].lat || 36.8676, storeProperties[0].lng || 43.0059]
    : [36.8676, 43.0059]

  useEffect(() => {
    if (user) {
      fetchProperties()
      if (user.role === 'super_admin') {
        fetchAdmins()
      }
    }
  }, [user, fetchProperties, fetchAdmins])

  useEffect(() => {
    if (!user) return
    if (storeProperties.length === 0 && isPropsLoading) return

    const properties = getProperties(user)
    const admins = user.role === 'super_admin' ? getAdmins() : []

    const forSale = properties.filter(p => p.status === 'Sale')
    const forRent = properties.filter(p => p.status === 'Rent')
    const totalValue = forSale.reduce((sum, p) => sum + p.price, 0)
    const recentProperties = properties
      .sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded))
      .slice(0, 5)

    setStats({
      totalProperties: properties.length,
      forSale: forSale.length,
      forRent: forRent.length,
      totalValue,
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
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {t('dashboard.welcomeBack')}
              </h1>
              <p className="text-gray-500 mt-1">
                {user?.role === 'super_admin'
                  ? t('dashboard.manageOffice')
                  : t('dashboard.manageListings')
                }
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.push('/listings')}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors font-medium"
              >
                <Eye size={18} />
                <span className="hidden sm:inline">{t('navigation.listings')}</span>
              </button>
              <button
                onClick={() => router.push('/map')}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
              >
                <Plus size={18} />
                <span className="hidden sm:inline">{t('actions.addProperty')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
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
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={20} className="text-amber-500" />
              <h3 className="font-bold text-sm text-amber-800">
                {expiringAdmins.length} Admin{expiringAdmins.length > 1 ? 's' : ''} Approaching Plan Expiry
              </h3>
            </div>
            <div className="space-y-2">
              {expiringAdmins.map(admin => (
                <div key={admin.id} className={`flex items-center justify-between p-3 rounded-lg ${admin.days_remaining <= 0 ? 'bg-red-100' :
                  admin.days_remaining <= 7 ? 'bg-orange-100' : 'bg-yellow-100'
                  }`}>
                  <div>
                    <span className="font-semibold text-sm text-gray-800">{admin.name}</span>
                    <span className="text-xs text-gray-500 ml-2">({admin.email})</span>
                    <span className={`ml-2 text-xs font-bold px-2 py-0.5 rounded-full ${admin.account_plan === 'trial' ? 'bg-purple-100 text-purple-700' : 'bg-teal-100 text-teal-700'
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Total Properties */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform duration-500">
              <Building size={80} />
            </div>
            <div className="flex items-center gap-4 relative z-10">
              <div className="w-14 h-14 flex items-center justify-center bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-inner shadow-blue-400/50 text-white">
                <Building size={24} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('dashboard.totalProperties')}</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <p className="text-3xl font-bold text-gray-900">{stats.totalProperties}</p>
                </div>
              </div>
            </div>
          </div>

          {/* For Sale */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform duration-500">
              <Home size={80} />
            </div>
            <div className="flex items-center gap-4 relative z-10">
              <div className="w-14 h-14 flex items-center justify-center bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-xl shadow-inner shadow-emerald-400/50 text-white">
                <Home size={24} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('dashboard.forSaleLabel')}</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <p className="text-3xl font-bold text-gray-900">{stats.forSale}</p>
                </div>
              </div>
            </div>
          </div>

          {/* For Rent */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform duration-500">
              <Calendar size={80} />
            </div>
            <div className="flex items-center gap-4 relative z-10">
              <div className="w-14 h-14 flex items-center justify-center bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl shadow-inner shadow-violet-400/50 text-white">
                <Calendar size={24} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('dashboard.forRentLabel')}</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <p className="text-3xl font-bold text-gray-900">{stats.forRent}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Super Admin Stats */}
        {user?.role === 'super_admin' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 flex items-center gap-5">
              <div className="w-12 h-12 flex items-center justify-center bg-indigo-50 rounded-full">
                <Users size={24} className="text-indigo-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{adminStats.totalAdmins}</p>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('dashboard.totalAdmins')}</p>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 flex items-center gap-5">
              <div className="w-12 h-12 flex items-center justify-center bg-teal-50 rounded-full">
                <TrendingUp size={24} className="text-teal-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{adminStats.activeAdmins}</p>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('dashboard.activeAdmins')}</p>
              </div>
            </div>
          </div>
        )}

        {/* Actions & Summary Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-8">
          {/* Quick Actions */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <h2 className="text-lg font-bold text-gray-900 px-1 mb-2">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-6 bg-primary rounded-full"></div>
                {t('dashboard.quickActions')}
              </div>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 h-full">
              {/* Card: Add Property */}
              <div
                role="button"
                onClick={() => router.push('/map')}
                className="cursor-pointer bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 flex items-center justify-center bg-primary-50 text-primary rounded-lg mb-3">
                    <Plus size={20} />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">{t('dashboard.addProperty') || t('dashboard.addPropertyOnMap')}</h3>
                  <p className="text-sm text-gray-500 mt-2">{t('dashboard.addPropertyShort') || t('dashboard.clickToAdd') || 'Place a property on the map'}</p>
                </div>
                <div className="mt-4 text-sm text-primary font-medium flex items-center">{t('actions.open') || 'Open'} <ArrowRight size={16} className="ml-2" /></div>
              </div>

              {/* Card: Browse Listings */}
              <div
                role="button"
                onClick={() => router.push('/listings')}
                className="cursor-pointer bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 flex items-center justify-center bg-emerald-50 text-emerald-600 rounded-lg mb-3">
                    <Building size={20} />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">{t('dashboard.browseListings')}</h3>
                  <p className="text-sm text-gray-500 mt-2">{t('dashboard.viewManage')}</p>
                </div>
                <div className="mt-4 text-sm text-emerald-600 font-medium flex items-center">{t('dashboard.browse') || 'Browse'} <ArrowRight size={16} className="ml-2" /></div>
              </div>

              {/* Card: View Map */}
              <div
                role="button"
                onClick={() => router.push('/map')}
                className="cursor-pointer bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 flex items-center justify-center bg-blue-50 text-blue-600 rounded-lg mb-3">
                    <MapPin size={20} />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">{t('dashboard.viewMap') || 'View map'}</h3>
                  <p className="text-sm text-gray-500 mt-2">{t('dashboard.openMapDesc') || 'Open the full map view'}</p>
                </div>
                <div className="mt-4 text-sm text-primary font-medium flex items-center">{t('dashboard.openMap') || 'Open map'} <ArrowRight size={16} className="ml-2" /></div>
              </div>

              {/* Super admin card spans full width on small screens */}
              {user?.role === 'super_admin' && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <div
                    role="button"
                    onClick={() => router.push('/super-admin/admins')}
                    className="w-full bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-200 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 flex items-center justify-center bg-violet-50 text-violet-600 rounded-lg">
                        <Users size={20} />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{t('dashboard.manageAdmins')}</h3>
                        <p className="text-sm text-gray-500 mt-1">{t('dashboard.manageAdminsDesc')}</p>
                      </div>
                    </div>
                    <div className="w-10 h-10 flex items-center justify-center bg-gray-50 rounded-full text-gray-400">
                      <ArrowRight size={18} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Portfolio Summary Visuals */}
          <div className="lg:col-span-4 flex flex-col pt-8 lg:pt-0 gap-4 h-full">
            <h2 className="text-lg font-bold text-gray-900 px-1 mb-2 opacity-0 lg:opacity-100 hidden lg:block">
              &nbsp;
            </h2>
            <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden h-full flex flex-col justify-between border border-gray-700">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-3xl -mr-20 -mt-20"></div>
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl -ml-20 -mb-20"></div>

                {/* Full-bleed map preview: no padding, no header/footer, attribution hidden */}
                <div className="relative z-10 h-full w-full p-0">
                  <MapContainer center={miniMapCenter} zoom={12} attributionControl={false} style={{ height: '100%', width: '100%' }} className="rounded-2xl">
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution=""
                    />
                    {storeProperties && storeProperties.slice(0, 30).map(p => (p.lat && p.lng) ? (
                      <Marker key={p.id} position={[p.lat, p.lng]}>
                        <Popup>{p.title || p.fullAddress}</Popup>
                      </Marker>
                    ) : null)}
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
