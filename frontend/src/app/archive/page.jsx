'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '../../lib/auth'
import { usePropertyStore, useLanguageStore } from '../../lib/data'
import { 
  Building,
  MapPin,
  DollarSign,
  Calendar,
  Phone,
  ChevronDown,
  ChevronUp,
  Search,
  LayoutGrid,
  List,
  X,
  RotateCcw,
  Maximize,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  User,
  Clock,
  FileText,
  ShoppingBag,
  Bed,
  Bath,
  Square
} from 'lucide-react'

export default function SalesArchivePage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const { t } = useLanguageStore()
  const { getArchivedProperties, restoreProperty } = usePropertyStore()
  const [archivedProperties, setArchivedProperties] = useState([])
  const [filteredProperties, setFilteredProperties] = useState([])
  const [viewMode, setViewMode] = useState('grid')
  const [searchTerm, setSearchTerm] = useState('')
  const [galleryView, setGalleryView] = useState(null)
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [expandedProperty, setExpandedProperty] = useState(null)
  const [showRestoreModal, setShowRestoreModal] = useState(false)
  const [restorePropertyId, setRestorePropertyId] = useState(null)
  const [restoreData, setRestoreData] = useState({
    price: '',
    ownerName: '',
    ownerPhone: ''
  })

  // Stats
  const [stats, setStats] = useState({
    totalSales: 0,
    totalRevenue: 0,
    avgSalePrice: 0
  })

  useEffect(() => {
    if (user) {
      const archived = getArchivedProperties(user)
      setArchivedProperties(archived)
      setFilteredProperties(archived)
      
      // Calculate stats
      let totalRevenue = 0
      archived.forEach(item => {
        item.ownerHistory?.forEach(owner => {
          totalRevenue += parseFloat(owner.soldPrice) || 0
        })
      })
      
      setStats({
        totalSales: archived.length,
        totalRevenue,
        avgSalePrice: archived.length > 0 ? totalRevenue / archived.length : 0
      })
    }
  }, [user, getArchivedProperties])

  // Search filter
  useEffect(() => {
    let filtered = archivedProperties

    if (searchTerm) {
      filtered = filtered.filter(item => {
        const propData = item.propertyData
        return (
          propData.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          propData.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.ownerHistory?.some(owner => owner.ownerName.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      })
    }

    setFilteredProperties(filtered)
  }, [searchTerm, archivedProperties])

  const getCardImageIndex = (propertyId) => cardImageIndices[propertyId] || 0

  const nextCardImage = (propertyId, totalImages) => {
    setCardImageIndices(prev => ({
      ...prev,
      [propertyId]: (getCardImageIndex(propertyId) + 1) % totalImages
    }))
  }

  const prevCardImage = (propertyId, totalImages) => {
    setCardImageIndices(prev => ({
      ...prev,
      [propertyId]: (getCardImageIndex(propertyId) - 1 + totalImages) % totalImages
    }))
  }

  const handleRestoreClick = (propertyId) => {
    const archived = archivedProperties.find(a => a.propertyId === propertyId)
    const ownerHistory = archived?.ownerHistory
    const lastOwner = ownerHistory && ownerHistory.length > 0 
      ? ownerHistory[ownerHistory.length - 1]
      : null
    
    setRestorePropertyId(propertyId)
    setRestoreData({
      price: '',
      ownerName: lastOwner?.ownerName || '',
      ownerPhone: lastOwner?.ownerPhone || ''
    })
    setShowRestoreModal(true)
  }

  const handleRestoreSubmit = () => {
    if (user?.role === 'super_admin') return

    if (restorePropertyId && restoreData.price && restoreData.ownerName && restoreData.ownerPhone) {
      restoreProperty(
        restorePropertyId,
        restoreData.price,
        restoreData.ownerName,
        restoreData.ownerPhone
      )
      setShowRestoreModal(false)
      setRestorePropertyId(null)
      setRestoreData({ price: '', ownerName: '', ownerPhone: '' })
      const archived = getArchivedProperties(user)
      setArchivedProperties(archived)
      setFilteredProperties(archived)
    }
  }

  const handleOpenImageGallery = (propertyId, imageIndex = 0) => {
    setGalleryView({ propertyId, imageIndex })
  }

  const handlePreviousImage = () => {
    if (!galleryView) return
    const property = archivedProperties.find(item => item.propertyId === galleryView.propertyId)
    if (!property) return
    const propData = property.propertyData
    const images = propData.images || [propData.image]
    const newIndex = (galleryView.imageIndex - 1 + images.length) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const handleNextImage = () => {
    if (!galleryView) return
    const property = archivedProperties.find(item => item.propertyId === galleryView.propertyId)
    if (!property) return
    const propData = property.propertyData
    const images = propData.images || [propData.image]
    const newIndex = (galleryView.imageIndex + 1) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const closeGallery = () => setGalleryView(null)
  const closeRestoreModal = () => {
    setShowRestoreModal(false)
    setRestorePropertyId(null)
    setRestoreData({ price: '', ownerName: '', ownerPhone: '' })
  }

  const formatDate = (dateStr) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  // Property Card Component
  const PropertyCard = ({ item }) => {
    const propData = item.propertyData
    const images = propData.images || [propData.image]
    const currentIndex = getCardImageIndex(propData.id)
    const currentImage = images[currentIndex]
    const ownerHistory = item.ownerHistory || []
    const latestSale = ownerHistory[ownerHistory.length - 1]
    const isExpanded = expandedProperty === propData.id

    return (
      <div className="bg-white rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden group">
        {/* Image */}
        <div className="relative h-48 overflow-hidden bg-gray-100">
          <img
            src={currentImage}
            alt={propData.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 cursor-pointer"
            onClick={() => handleOpenImageGallery(propData.id, currentIndex)}
          />
          
          {/* Navigation */}
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prevCardImage(propData.id, images.length) }}
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors opacity-0 group-hover:opacity-100"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextCardImage(propData.id, images.length) }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors opacity-0 group-hover:opacity-100"
              >
                <ChevronRight size={16} />
              </button>
              <div className="absolute bottom-3 right-3 px-2 py-0.5 bg-black/60 text-white text-xs rounded-full">
                {currentIndex + 1}/{images.length}
              </div>
            </>
          )}
          
          {/* Sold Badge */}
          <div className="absolute top-3 left-3">
            <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-emerald-600 to-emerald-700 text-white flex items-center gap-1.5 shadow-lg">
              <ShoppingBag size={12} />
              SOLD
            </span>
          </div>
          
          <button
            onClick={() => handleOpenImageGallery(propData.id, currentIndex)}
            className="absolute top-3 right-3 p-2 bg-black/50 hover:bg-black/70 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all"
          >
            <Maximize size={14} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5">
          {/* Title & Type */}
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-lg font-bold text-gray-900 line-clamp-1 flex-1">{propData.title}</h3>
            <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded ml-2">{propData.type}</span>
          </div>

          {/* Location */}
          <div className="flex items-center text-sm text-gray-500 mb-3">
            <MapPin size={14} className="mr-1" />
            <span>{propData.city || 'Location N/A'}</span>
          </div>

          {/* Quick Stats */}
          <div className="flex items-center gap-3 text-sm text-gray-600 mb-4 pb-4 border-b border-gray-100">
            <span className="flex items-center gap-1"><Bed size={14} className="text-gray-400" /> {propData.bedrooms}</span>
            <span className="flex items-center gap-1"><Bath size={14} className="text-gray-400" /> {propData.bathrooms}</span>
            <span className="flex items-center gap-1"><Square size={14} className="text-gray-400" /> {propData.area}m²</span>
          </div>

          {/* Sale Info */}
          {latestSale && (
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl p-4 mb-4 border border-emerald-100">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-medium text-emerald-700 flex items-center gap-1">
                  <TrendingUp size={12} />
                  Sale Price
                </span>
                <span className="text-xs text-gray-500">{formatDate(latestSale.soldDate)}</span>
              </div>
              <p className="text-2xl font-bold text-emerald-700">${parseFloat(latestSale.soldPrice).toLocaleString()}</p>
              <div className="mt-2 pt-2 border-t border-emerald-100">
                <p className="text-sm text-gray-600 flex items-center gap-1">
                  <User size={12} />
                  <span className="font-medium">{latestSale.ownerName}</span>
                </p>
                <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                  <Phone size={10} />
                  {latestSale.ownerPhone}
                </p>
              </div>
            </div>
          )}

          {/* Owner History Toggle */}
          {ownerHistory.length > 1 && (
            <div className="mb-4">
              <button
                onClick={() => setExpandedProperty(isExpanded ? null : propData.id)}
                className="w-full flex items-center justify-between py-2 px-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors text-sm"
              >
                <span className="font-medium text-gray-700 flex items-center gap-2">
                  <Clock size={14} />
                  Sale History ({ownerHistory.length})
                </span>
                {isExpanded ? <ChevronUp size={16} className="text-gray-500" /> : <ChevronDown size={16} className="text-gray-400" />}
              </button>

              {isExpanded && (
                <div className="mt-2 space-y-2 max-h-48 overflow-y-auto">
                  {ownerHistory.slice(0, -1).reverse().map((owner, idx) => (
                    <div key={idx} className="p-3 bg-gray-50 rounded-lg text-sm border border-gray-100">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-medium text-gray-700">{owner.ownerName}</span>
                        <span className="text-xs text-gray-400">{formatDate(owner.soldDate)}</span>
                      </div>
                      <p className="text-emerald-600 font-semibold">
                        ${parseFloat(owner.soldPrice).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          {propData.addedBy === user?.id && user?.role !== 'super_admin' && (
            <button
              onClick={() => handleRestoreClick(propData.id)}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors font-medium text-sm"
            >
              <RotateCcw size={16} />
              Restore to Listings
            </button>
          )}
        </div>
      </div>
    )
  }

  // List View Component
  const PropertyListItem = ({ item }) => {
    const propData = item.propertyData
    const images = propData.images || [propData.image]
    const currentImage = images[0]
    const ownerHistory = item.ownerHistory || []
    const latestSale = ownerHistory[ownerHistory.length - 1]

    return (
      <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all p-4 flex gap-4">
        {/* Image */}
        <div className="relative w-32 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 group">
          <img
            src={currentImage}
            alt={propData.title}
            className="w-full h-full object-cover cursor-pointer"
            onClick={() => handleOpenImageGallery(propData.id, 0)}
          />
          <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white">
            SOLD
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-gray-900 truncate">{propData.title}</h3>
              <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                <MapPin size={12} /> {propData.city}
              </p>
            </div>
            {latestSale && (
              <div className="text-right ml-3">
                <p className="text-lg font-bold text-emerald-600">${parseFloat(latestSale.soldPrice).toLocaleString()}</p>
                <p className="text-xs text-gray-400">{formatDate(latestSale.soldDate)}</p>
              </div>
            )}
          </div>
          
          {latestSale && (
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
              <span className="flex items-center gap-1"><User size={12} /> {latestSale.ownerName}</span>
              <span className="flex items-center gap-1"><Phone size={12} /> {latestSale.ownerPhone}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        {propData.addedBy === user?.id && user?.role !== 'super_admin' && (
          <button
            onClick={() => handleRestoreClick(propData.id)}
            className="self-center px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors text-sm font-medium flex items-center gap-1.5"
          >
            <RotateCcw size={14} />
            Restore
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          {/* Title */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5 text-white" />
                </div>
                Sales Archive
              </h1>
              <p className="text-gray-500 mt-1">
                {filteredProperties.length} {filteredProperties.length === 1 ? 'property' : 'properties'} sold
              </p>
            </div>
            
            {/* View Toggle */}
            <div className="flex items-center bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                <LayoutGrid size={18} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                <List size={18} />
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl p-4 border border-emerald-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-emerald-700 font-medium">Total Sales</p>
                  <p className="text-2xl font-bold text-emerald-800">{stats.totalSales}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-emerald-600" />
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-700 font-medium">Total Revenue</p>
                  <p className="text-2xl font-bold text-blue-800">${stats.totalRevenue.toLocaleString()}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-purple-50 to-violet-50 rounded-xl p-4 border border-purple-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-700 font-medium">Avg. Sale Price</p>
                  <p className="text-2xl font-bold text-purple-800">${Math.round(stats.avgSalePrice).toLocaleString()}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search sold properties..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {filteredProperties.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-emerald-100 rounded-full">
              <ShoppingBag className="w-8 h-8 text-emerald-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">No Sales Yet</h3>
            <p className="text-gray-500">
              Properties will appear here once you complete a sale from the listings page.
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProperties.map(item => (
              <PropertyCard key={item.propertyId} item={item} />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredProperties.map(item => (
              <PropertyListItem key={item.propertyId} item={item} />
            ))}
          </div>
        )}
      </div>

      {/* Restore Modal */}
      {showRestoreModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-primary" />
                Restore to Listings
              </h2>
              <button onClick={closeRestoreModal} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
                <X size={20} className="text-gray-500" />
              </button>
            </div>
            
            <p className="text-gray-600 mb-4 text-sm">
              Update the property information to restore it to active listings.
            </p>
            
            <div className="space-y-3 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">New Price ($) *</label>
                <input
                  type="number"
                  value={restoreData.price}
                  onChange={(e) => setRestoreData({ ...restoreData, price: e.target.value })}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  placeholder="250000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Owner Name *</label>
                <input
                  type="text"
                  value={restoreData.ownerName}
                  onChange={(e) => setRestoreData({ ...restoreData, ownerName: e.target.value })}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  placeholder="Owner name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Owner Phone *</label>
                <input
                  type="tel"
                  value={restoreData.ownerPhone}
                  onChange={(e) => setRestoreData({ ...restoreData, ownerPhone: e.target.value })}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  placeholder="+964 750 000 0000"
                />
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={closeRestoreModal}
                className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRestoreSubmit}
                disabled={!restoreData.price || !restoreData.ownerName || !restoreData.ownerPhone}
                className="flex-1 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 font-medium"
              >
                <RotateCcw size={16} />
                Restore
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Gallery Modal */}
      {galleryView && (() => {
        const archived = archivedProperties.find(item => item.propertyId === galleryView.propertyId)
        if (!archived) return null
        const propData = archived.propertyData
        const images = propData.images || [propData.image]
        const currentImage = images[galleryView.imageIndex]
        
        return (
          <div className="fixed inset-0 bg-black/95 flex items-center justify-center z-50" onClick={closeGallery}>
            <button
              onClick={closeGallery}
              className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
            >
              <X size={20} />
            </button>

            <div className="relative max-w-5xl w-full px-16">
              {images.length > 1 && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); handlePreviousImage() }}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
                  >
                    <ChevronLeft size={24} />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleNextImage() }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
                  >
                    <ChevronRight size={24} />
                  </button>
                </>
              )}
              
              <img
                src={currentImage}
                alt="Gallery"
                className="max-h-[85vh] w-full object-contain"
                onClick={(e) => e.stopPropagation()}
              />
              
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-black/50 text-white text-sm rounded-full">
                {galleryView.imageIndex + 1} / {images.length}
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
