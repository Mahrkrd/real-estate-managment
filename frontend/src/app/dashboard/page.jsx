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

  const StatCard = ({ icon: Icon, title, value, subtitle, color = 'blue' }) => (
    <div className="bg-white rounded-lg shadow-md border-l-4 border-accent hover:shadow-lg transition-all duration-300 p-6 hover:-translate-y-1">
      <div className="flex items-center">
        <div className={`p-3 rounded-lg ${
          color === 'green' ? 'bg-green-50' :
          color === 'blue' ? 'bg-blue-50' :
          color === 'purple' ? 'bg-purple-50' :
          'bg-primary-50'
        }`}>
          <Icon className={`h-6 w-6 ${
            color === 'green' ? 'text-green-600' :
            color === 'blue' ? 'text-blue-600' :
            color === 'purple' ? 'text-purple-600' :
            'text-primary-600'
          }`} />
        </div>
        <div className="ml-4 flex-1">
          <p className="text-sm font-semibold text-text-light uppercase tracking-wide">{title}</p>
          <p className="text-2xl font-bold text-primary mt-1">{value}</p>
          {subtitle && <p className="text-xs text-text-light mt-1">{subtitle}</p>}
        </div>
      </div>
    </div>
  )

  return (
    <div className="space-y-8">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-primary-800 via-primary-700 to-primary-900 rounded-lg shadow-lg p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold font-heading">
              {t('dashboard.welcomeBack')}, {user?.name}!
            </h1>
            <p className="text-primary-100 mt-2 text-lg">
              {user?.role === 'super_admin' 
                ? t('dashboard.manageOffice')
                : t('dashboard.manageListings')
              }
            </p>
          </div>
          <div className="hidden md:flex items-center space-x-4">
            <button 
              onClick={() => router.push('/map')}
              className="px-6 py-2.5 bg-white text-primary rounded-lg hover:bg-accent hover:text-white transition-all duration-300 font-medium shadow-md hover:shadow-lg"
            >
              <MapPin className="inline w-4 h-4 mr-2" />
              {t('actions.viewOnMap')}
            </button>
            <button 
              onClick={() => router.push('/listings')}
              className="px-6 py-2.5 bg-accent text-primary rounded-lg hover:bg-accent-600 transition-all duration-300 font-medium shadow-md hover:shadow-lg"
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
      <div className="bg-white rounded-lg shadow-md border-l-4 border-accent p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-primary font-heading">{t('dashboard.recentProperties')}</h2>
          <button 
            onClick={() => router.push('/listings')}
            className="text-accent hover:text-accent-600 font-semibold transition-colors"
          >
            {t('dashboard.viewAll')} →
          </button>
        </div>

        {stats.recentProperties.length === 0 ? (
          <div className="text-center py-12">
            <Building className="mx-auto h-12 w-12 text-primary-200 mb-4" />
            <h3 className="text-lg font-semibold text-primary mb-2">{t('dashboard.noProperties')}</h3>
            <p className="text-text-light mb-6">{t('dashboard.startAdding')}</p>
            <button 
              onClick={() => router.push('/map')}
              className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary-700 transition-all duration-300 font-medium"
            >
              <MapPin className="inline w-4 h-4 mr-2" />
              {t('dashboard.addPropertyOnMap')}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {stats.recentProperties.map(property => {
              const images = property.images || [property.image]
              const currentImage = images[0]
              
              return (
                <div key={property.id} className="flex items-center space-x-4 p-4 bg-surface rounded-lg hover:bg-primary-50 transition-colors cursor-pointer border border-primary-100">
                  <img 
                    src={currentImage || property.image} 
                    alt={property.title}
                    className="w-16 h-16 rounded-lg object-cover shadow-sm"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-primary truncate">{property.title}</p>
                    <p className="text-xs text-text-light">{property.type} • {property.area}m²</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary">${property.price.toLocaleString()}</p>
                    <p className={`text-xs font-semibold ${property.status === 'Sale' ? 'text-green-600' : 'text-blue-600'}`}>{property.status}</p>
                  </div>
                  <button 
                    onClick={() => router.push('/map')}
                    className="p-2 text-primary-300 hover:text-accent hover:bg-accent/10 rounded-lg transition-colors"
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
          className="bg-white rounded-lg shadow-md border-l-4 border-accent p-6 text-left hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group"
        >
          <MapPin className="h-8 w-8 text-primary mb-4 group-hover:scale-110 transition-transform" />
          <h3 className="text-lg font-semibold text-primary mb-2 font-heading">{t('dashboard.addPropertyOnMap')}</h3>
          <p className="text-text-light">{t('dashboard.clickToAdd')}</p>
        </button>

        <button 
          onClick={() => router.push('/listings')}
          className="bg-white rounded-lg shadow-md border-l-4 border-accent p-6 text-left hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group"
        >
          <Building className="h-8 w-8 text-accent mb-4 group-hover:scale-110 transition-transform" />
          <h3 className="text-lg font-semibold text-primary mb-2 font-heading">{t('dashboard.browseListings')}</h3>
          <p className="text-text-light">{t('dashboard.viewManage')}</p>
        </button>

        {user?.role === 'super_admin' && (
          <button 
            onClick={() => router.push('/admins')}
            className="bg-white rounded-lg shadow-md border-l-4 border-accent p-6 text-left hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group"
          >
            <Users className="h-8 w-8 text-primary mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-semibold text-primary mb-2 font-heading">{t('dashboard.manageAdmins')}</h3>
            <p className="text-text-light">{t('dashboard.manageAdminsDesc')}</p>
          </button>
        )}
      </div>
    </div>
  )
}
