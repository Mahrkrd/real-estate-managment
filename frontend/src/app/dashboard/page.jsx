'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {t('dashboard.welcomeBack')}, {user?.name}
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
          <div className={`rounded-xl p-4 flex items-start gap-3 shadow-sm ${
            user.days_remaining <= 0
              ? 'bg-red-50 border border-red-200'
              : user.days_remaining <= 7
                ? 'bg-orange-50 border border-orange-200'
                : 'bg-yellow-50 border border-yellow-200'
          }`}>
            <AlertTriangle size={24} className={`flex-shrink-0 mt-0.5 ${
              user.days_remaining <= 0 ? 'text-red-500' :
              user.days_remaining <= 7 ? 'text-orange-500' : 'text-yellow-500'
            }`} />
            <div>
              <h3 className={`font-bold text-sm ${
                user.days_remaining <= 0 ? 'text-red-800' :
                user.days_remaining <= 7 ? 'text-orange-800' : 'text-yellow-800'
              }`}>
                {user.days_remaining <= 0
                  ? 'Your account plan has expired!'
                  : `Your account plan expires in ${user.days_remaining} days`
                }
              </h3>
              <p className={`text-xs mt-1 ${
                user.days_remaining <= 0 ? 'text-red-600' :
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
        {user?.role === 'super_admin' && (() => {
          const allAdmins = getAdmins()
          const expiringAdmins = allAdmins.filter(a =>
            a.role !== 'super_admin' &&
            a.days_remaining !== null && a.days_remaining !== undefined &&
            a.days_remaining <= 30
          )
          if (expiringAdmins.length === 0) return null
          return (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle size={20} className="text-amber-500" />
                <h3 className="font-bold text-sm text-amber-800">
                  {expiringAdmins.length} Admin{expiringAdmins.length > 1 ? 's' : ''} Approaching Plan Expiry
                </h3>
              </div>
              <div className="space-y-2">
                {expiringAdmins.map(admin => (
                  <div key={admin.id} className={`flex items-center justify-between p-3 rounded-lg ${
                    admin.days_remaining <= 0 ? 'bg-red-100' :
                    admin.days_remaining <= 7 ? 'bg-orange-100' : 'bg-yellow-100'
                  }`}>
                    <div>
                      <span className="font-semibold text-sm text-gray-800">{admin.name}</span>
                      <span className="text-xs text-gray-500 ml-2">({admin.email})</span>
                      <span className={`ml-2 text-xs font-bold px-2 py-0.5 rounded-full ${
                        admin.account_plan === 'trial' ? 'bg-purple-100 text-purple-700' : 'bg-teal-100 text-teal-700'
                      }`}>
                        {admin.account_plan === 'trial' ? 'Trial' : 'Yearly'}
                      </span>
                    </div>
                    <span className={`text-xs font-bold ${
                      admin.days_remaining <= 0 ? 'text-red-700' :
                      admin.days_remaining <= 7 ? 'text-orange-700' : 'text-yellow-700'
                    }`}>
                      {admin.days_remaining <= 0 ? 'EXPIRED' : `${admin.days_remaining} days left`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        })()}
        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Properties */}
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 flex items-center justify-center bg-blue-50 rounded-lg">
                <Building size={20} className="text-blue-600" />
              </div>
            </div>
            <div className="mt-4">
              <p className="text-2xl font-bold text-gray-900">{stats.totalProperties}</p>
              <p className="text-sm text-gray-500 mt-0.5">{t('dashboard.totalProperties')}</p>
            </div>
          </div>

          {/* For Sale */}
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 flex items-center justify-center bg-emerald-50 rounded-lg">
                <Home size={20} className="text-emerald-600" />
              </div>
            </div>
            <div className="mt-4">
              <p className="text-2xl font-bold text-gray-900">{stats.forSale}</p>
              <p className="text-sm text-gray-500 mt-0.5">{t('dashboard.forSaleLabel')}</p>
            </div>
          </div>

          {/* For Rent */}
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 flex items-center justify-center bg-violet-50 rounded-lg">
                <Calendar size={20} className="text-violet-600" />
              </div>
            </div>
            <div className="mt-4">
              <p className="text-2xl font-bold text-gray-900">{stats.forRent}</p>
              <p className="text-sm text-gray-500 mt-0.5">{t('dashboard.forRentLabel')}</p>
            </div>
          </div>

          {/* Total Value */}
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 flex items-center justify-center bg-amber-50 rounded-lg">
                <DollarSign size={20} className="text-amber-600" />
              </div>
            </div>
            <div className="mt-4">
              <p className="text-2xl font-bold text-gray-900">${(stats.totalValue / 1000).toFixed(0)}K</p>
              <p className="text-sm text-gray-500 mt-0.5">{t('dashboard.propertyValue')}</p>
            </div>
          </div>
        </div>

        {/* Super Admin Stats */}
        {user?.role === 'super_admin' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-xl p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 flex items-center justify-center bg-indigo-50 rounded-lg">
                  <Users size={20} className="text-indigo-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{adminStats.totalAdmins}</p>
                  <p className="text-sm text-gray-500">{t('dashboard.totalAdmins')}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 flex items-center justify-center bg-teal-50 rounded-lg">
                  <TrendingUp size={20} className="text-teal-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{adminStats.activeAdmins}</p>
                  <p className="text-sm text-gray-500">{t('dashboard.activeAdmins')}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Properties */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">{t('dashboard.recentProperties')}</h2>
              <button
                onClick={() => router.push('/listings')}
                className="text-sm text-primary hover:text-primary-700 font-medium flex items-center gap-1"
              >
                {t('dashboard.viewAll')}
                <ChevronRight size={16} />
              </button>
            </div>

            {stats.recentProperties.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-12 h-12 mx-auto mb-3 flex items-center justify-center bg-gray-100 rounded-full">
                  <Building size={24} className="text-gray-400" />
                </div>
                <h3 className="font-medium text-gray-900 mb-1">{t('dashboard.noProperties')}</h3>
                <p className="text-sm text-gray-500 mb-4">{t('dashboard.startAdding')}</p>x
                <button
                  onClick={() => router.push('/map')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm rounded-lg hover:bg-primary-700 transition-colors"
                >
                  <Plus size={16} />
                  {t('dashboard.addPropertyOnMap')}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {stats.recentProperties.map(property => {
                  const images = property.images || [property.image]
                  const currentImage = images[0]

                  return (
                    <div
                      key={property.id}
                      className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors cursor-pointer"
                      onClick={() => router.push(`/map?propertyId=${property.id}`)}
                    >
                      <img
                        src={currentImage || property.image}
                        alt={property.title}
                        className="w-14 h-14 rounded-lg object-cover bg-gray-100 flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{property.title}</p>
                        <p className="text-sm text-gray-500">{t(`property.${property.type?.toLowerCase()}`)} · {property.area}m²</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-semibold text-gray-900">${property.price.toLocaleString()}</p>
                        <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded ${property.status === 'Sale'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-blue-100 text-blue-700'
                          }`}>
                          {property.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="space-y-4">
            <h2 className="font-semibold text-gray-900 px-1">{t('dashboard.quickActions')}</h2>

            <button
              onClick={() => router.push('/map')}
              className="w-full bg-white rounded-xl p-5 shadow-sm text-left hover:shadow-md transition-shadow group"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 flex items-center justify-center bg-primary-50 rounded-lg group-hover:bg-primary-100 transition-colors">
                  <MapPin size={20} className="text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{t('dashboard.addPropertyOnMap')}</h3>
                  <p className="text-sm text-gray-500 mt-0.5">{t('dashboard.clickToAdd')}</p>
                </div>
                <ArrowRight size={18} className="text-gray-400 group-hover:text-primary transition-colors mt-1" />
              </div>
            </button>

            <button
              onClick={() => router.push('/listings')}
              className="w-full bg-white rounded-xl p-5 shadow-sm text-left hover:shadow-md transition-shadow group"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 flex items-center justify-center bg-emerald-50 rounded-lg group-hover:bg-emerald-100 transition-colors">
                  <Building size={20} className="text-emerald-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{t('dashboard.browseListings')}</h3>
                  <p className="text-sm text-gray-500 mt-0.5">{t('dashboard.viewManage')}</p>
                </div>
                <ArrowRight size={18} className="text-gray-400 group-hover:text-emerald-600 transition-colors mt-1" />
              </div>
            </button>

            {user?.role === 'super_admin' && (
              <button
                onClick={() => router.push('/super-admin/admins')}
                className="w-full bg-white rounded-xl p-5 shadow-sm text-left hover:shadow-md transition-shadow group"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 flex items-center justify-center bg-violet-50 rounded-lg group-hover:bg-violet-100 transition-colors">
                    <Users size={20} className="text-violet-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{t('dashboard.manageAdmins')}</h3>
                    <p className="text-sm text-gray-500 mt-0.5">{t('dashboard.manageAdminsDesc')}</p>
                  </div>
                  <ArrowRight size={18} className="text-gray-400 group-hover:text-violet-600 transition-colors mt-1" />
                </div>
              </button>
            )}

            {/* Stats Summary Card */}
            <div className="bg-gradient-to-br from-primary to-primary-800 rounded-xl p-5 text-white">
              <h3 className="font-medium mb-3">{t('dashboard.portfolioSummary')}</h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-primary-100 text-sm">{t('dashboard.totalListings')}</span>
                  <span className="font-semibold">{stats.totalProperties}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-primary-100 text-sm">{t('dashboard.forSaleLabel')}</span>
                  <span className="font-semibold">{stats.forSale}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-primary-100 text-sm">{t('dashboard.forRentLabel')}</span>
                  <span className="font-semibold">{stats.forRent}</span>
                </div>
                <div className="border-t border-primary-600 my-2"></div>
                <div className="flex justify-between items-center">
                  <span className="text-primary-100 text-sm">{t('dashboard.propertyValue')}</span>
                  <span className="font-bold text-lg">${stats.totalValue.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
