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
  Building
} from 'lucide-react'

export default function DashboardPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const { getProperties } = usePropertyStore()
  const { getAdmins } = useAdminStore()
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
    if (!user) return

    // Get properties based on user role
    const properties = getProperties(user)
    const admins = user.role === 'super_admin' ? getAdmins() : []
    
    // Calculate property statistics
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
  }, [user, getProperties, getAdmins])

  const StatCard = ({ icon: Icon, title, value, subtitle, color = 'primary' }) => (
    <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
      <div className="flex items-center">
        <div className={`p-3 rounded-2xl bg-${color}-100`}>
          <Icon className={`h-6 w-6 text-${color}-600`} />
        </div>
        <div className="ml-4 flex-1">
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">{title}</p>
          <p className="text-2xl font-bold text-text">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-text">
              {t('dashboard.welcomeBack')}, {user?.name}!
            </h1>
            <p className="text-gray-600 mt-2">
              {user?.role === 'super_admin' 
                ? t('dashboard.manageOffice')
                : t('dashboard.manageListings')
              }
            </p>
          </div>
          <div className="hidden md:flex items-center space-x-4">
            <button 
              onClick={() => router.push('/map')}
              className="px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors"
            >
              <MapPin className="inline w-4 h-4 mr-2" />
              {t('actions.viewOnMap')}
            </button>
            <button 
              onClick={() => router.push('/listings')}
              className="px-4 py-2 bg-accent text-white rounded-xl hover:bg-accent-600 transition-colors"
            >
              <Eye className="inline w-4 h-4 mr-2" />
              {t('navigation.listings')}
            </button>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={Building}
          title={t('dashboard.totalProperties')}
          value={stats.totalProperties}
          subtitle={t('dashboard.activeListings')}
        />
        <StatCard
          icon={Home}
          title={t('dashboard.forSaleLabel')}
          value={stats.forSale}
          subtitle={t('dashboard.available')}
          color="accent"
        />
        <StatCard
          icon={Calendar}
          title={t('dashboard.forRentLabel')}
          value={stats.forRent}
          subtitle={t('property.forRent')}
          color="green"
        />
        <StatCard
          icon={DollarSign}
          title={t('dashboard.title')}
          value={`$${stats.totalValue.toLocaleString()}`}
          subtitle={t('dashboard.propertyValue')}
          color="purple"
        />
      </div>

      {/* Super Admin Stats */}
      {user?.role === 'super_admin' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <StatCard
            icon={Users}
            title={t('dashboard.totalAdmins')}
            value={adminStats.totalAdmins}
            subtitle={t('dashboard.systemUsers')}
          />
          <StatCard
            icon={TrendingUp}
            title={t('dashboard.activeAdmins')}
            value={adminStats.activeAdmins}
            subtitle={t('dashboard.adminUsers')}
            color="accent"
          />
        </div>
      )}

      {/* Recent Properties */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-text">{t('dashboard.recentProperties')}</h2>
          <button 
            onClick={() => router.push('/listings')}
            className="text-primary hover:text-primary-700 font-medium"
          >
            {t('dashboard.viewAll')}
          </button>
        </div>

        {stats.recentProperties.length === 0 ? (
          <div className="text-center py-12">
            <Building className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">{t('dashboard.noProperties')}</h3>
            <p className="text-gray-500 mb-6">{t('dashboard.startAdding')}</p>
            <button 
              onClick={() => router.push('/map')}
              className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors"
            >
              <MapPin className="inline w-4 h-4 mr-2" />
              {t('dashboard.addPropertyOnMap')}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {stats.recentProperties.map(property => {
              const images = property.images || [property.image]
              const currentImage = images[0]
              
              return (
                <div key={property.id} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer">
                  <img 
                    src={currentImage || property.image} 
                    alt={property.title}
                    className="w-16 h-16 rounded-xl object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text truncate">{property.title}</p>
                    <p className="text-xs text-gray-500">{property.type} • {property.area}m²</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-text">${property.price.toLocaleString()}</p>
                    <p className="text-xs text-accent">{property.status}</p>
                  </div>
                  <button 
                    onClick={() => router.push('/map')}
                    className="p-2 text-gray-400 hover:text-primary rounded-lg transition-colors"
                  >
                    <MapPin size={16} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <button 
          onClick={() => router.push('/map')}
          className="bg-white rounded-2xl shadow-lg p-6 text-left hover:shadow-xl transition-all duration-300 group"
        >
          <MapPin className="h-8 w-8 text-primary mb-4 group-hover:scale-110 transition-transform" />
          <h3 className="text-lg font-semibold text-text mb-2">{t('dashboard.addPropertyOnMap')}</h3>
          <p className="text-gray-600">{t('dashboard.clickToAdd')}</p>
        </button>

        <button 
          onClick={() => router.push('/listings')}
          className="bg-white rounded-2xl shadow-lg p-6 text-left hover:shadow-xl transition-all duration-300 group"
        >
          <Building className="h-8 w-8 text-accent mb-4 group-hover:scale-110 transition-transform" />
          <h3 className="text-lg font-semibold text-text mb-2">{t('dashboard.browseListings')}</h3>
          <p className="text-gray-600">{t('dashboard.viewManage')}</p>
        </button>

        {user?.role === 'super_admin' && (
          <button 
            onClick={() => router.push('/admins')}
            className="bg-white rounded-2xl shadow-lg p-6 text-left hover:shadow-xl transition-all duration-300 group"
          >
            <Users className="h-8 w-8 text-purple-600 mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-semibold text-text mb-2">{t('dashboard.manageAdmins')}</h3>
            <p className="text-gray-600">{t('dashboard.manageAdminsDesc')}</p>
          </button>
        )}
      </div>
    </div>
  )
}
