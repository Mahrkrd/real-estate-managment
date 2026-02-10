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
  Grid,
  List,
  X,
  Plus,
  Maximize,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'

export default function ArchivePage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const { t } = useLanguageStore()
  const { getArchivedProperties, getArchiveHistory, getArchivedPropertyData, restoreProperty } = usePropertyStore()
  const [archivedProperties, setArchivedProperties] = useState([])
  const [filteredProperties, setFilteredProperties] = useState([])
  const [viewMode, setViewMode] = useState('grid')
  const [searchTerm, setSearchTerm] = useState('')
  const [galleryView, setGalleryView] = useState(null) // {propertyId, imageIndex}
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [expandedProperty, setExpandedProperty] = useState(null)
  const [showRestoreModal, setShowRestoreModal] = useState(false)
  const [restorePropertyId, setRestorePropertyId] = useState(null)
  const [restoreData, setRestoreData] = useState({
    price: '',
    ownerName: '',
    ownerPhone: ''
  })

  useEffect(() => {
    if (user) {
      const archived = getArchivedProperties(user)
      setArchivedProperties(archived)
      setFilteredProperties(archived)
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
          propData.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.ownerHistory.some(owner => owner.ownerName.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      })
    }

    setFilteredProperties(filtered)
  }, [searchTerm, archivedProperties])

  const getCardImageIndex = (propertyId) => {
    return cardImageIndices[propertyId] || 0
  }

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
    const ownerHistory = archived.ownerHistory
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
    // Only allow non-super_admin users to perform restore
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

  const closeGallery = () => {
    setGalleryView(null)
  }

  const closeRestoreModal = () => {
    setShowRestoreModal(false)
    setRestorePropertyId(null)
    setRestoreData({ price: '', ownerName: '', ownerPhone: '' })
  }

  // Grid Card Component
  const PropertyCard = ({ item }) => {
    const propData = item.propertyData
    const images = propData.images || [propData.image]
    const currentIndex = getCardImageIndex(propData.id)
    const currentImage = images[currentIndex]
    const ownerHistory = item.ownerHistory
    const isExpanded = expandedProperty === propData.id

    return (
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 group relative">
        {/* Archive Badge */}
        <div className="absolute top-4 left-4 z-10">
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-600 text-white flex items-center space-x-1">
            <Building size={12} />
            <span>Archived</span>
          </span>
        </div>

        {/* Property Image Carousel */}
        <div className="relative h-48 overflow-hidden">
          <img
            src={currentImage}
            alt={propData.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
            onClick={() => handleOpenImageGallery(propData.id, currentIndex)}
          />
          
          {/* Navigation Arrows */}
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  prevCardImage(propData.id, images.length)
                }}
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors touch-manipulation z-10"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  nextCardImage(propData.id, images.length)
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors touch-manipulation z-10"
              >
                <ChevronRight size={16} />
              </button>
              
              {/* Image Counter */}
              <div className="absolute bottom-4 right-4 px-2 py-0.5 bg-black/60 text-white text-xs rounded-full z-10">
                {currentIndex + 1}/{images.length}
              </div>
            </>
          )}
          
          <button
            onClick={() => handleOpenImageGallery(propData.id, currentIndex)}
            className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/70 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity touch-manipulation z-10"
          >
            <Maximize size={14} />
          </button>
          
          <div className="absolute bottom-4 left-4 z-10">
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-white text-text shadow-md">
              {propData.type}
            </span>
          </div>
        </div>

        {/* Property Details */}
        <div className="p-6">
          <h3 className="text-lg font-bold text-text mb-2 group-hover:text-primary transition-colors">
            {propData.title}
          </h3>

          <div className="flex items-center space-x-2 text-sm text-gray-600 mb-4">
            <MapPin size={14} />
            <span>{propData.city}</span>
          </div>

          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <DollarSign size={18} className="text-primary" />
              <span className="text-xl font-bold text-primary">
                ${propData.price.toLocaleString()}
              </span>
            </div>
            <span className="text-gray-600">{propData.area}m²</span>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="text-center p-2 bg-gray-50 rounded-xl">
              <p className="text-xs text-gray-500">Rooms</p>
              <p className="font-semibold text-text">{propData.rooms}</p>
            </div>
            <div className="text-center p-2 bg-gray-50 rounded-xl">
              <p className="text-xs text-gray-500">Bedrooms</p>
              <p className="font-semibold text-text">{propData.bedrooms}</p>
            </div>
            <div className="text-center p-2 bg-gray-50 rounded-xl">
              <p className="text-xs text-gray-500">Bathrooms</p>
              <p className="font-semibold text-text">{propData.bathrooms}</p>
            </div>
          </div>

          {/* Owner History Section */}
          <div className="border-t pt-4 mb-4">
            <button
              onClick={() => setExpandedProperty(isExpanded ? null : propData.id)}
              className="w-full flex items-center justify-between py-2 px-3 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <span className="font-medium text-sm text-text">
                Owner History ({ownerHistory.length})
              </span>
              {isExpanded ? (
                <ChevronUp size={16} className="text-primary" />
              ) : (
                <ChevronDown size={16} className="text-gray-500" />
              )}
            </button>

            {isExpanded && (
              <div className="mt-3 space-y-3 max-h-64 overflow-y-auto">
                {ownerHistory.map((owner, idx) => (
                  <div key={idx} className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-sm text-text">
                        Owner {ownerHistory.length - idx}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(owner.soldDate).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="space-y-1 text-sm">
                      <p className="text-gray-700"><span className="font-medium">Name:</span> {owner.ownerName}</p>
                      <p className="text-gray-700"><span className="font-medium">Phone:</span> {owner.ownerPhone}</p>
                      <p className="text-green-600 font-medium">
                        <DollarSign size={12} className="inline mr-1" />
                        ${owner.soldPrice.toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Restore Button */}
          {propData.addedBy === user?.id && (
            <button
              onClick={() => handleRestoreClick(propData.id)}
              className="w-full flex items-center justify-center space-x-2 py-2 px-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors"
            >
              <Plus size={14} />
              <span>Restore to Listings</span>
            </button>
          )}
        </div>
      </div>
    )
  }

  // List Item Component
  const PropertyListItem = ({ item }) => {
    const propData = item.propertyData
    const images = propData.images || [propData.image]
    const currentImage = images[0]
    const ownerHistory = item.ownerHistory
    const isExpanded = expandedProperty === propData.id

    return (
      <div className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start space-y-4 sm:space-y-0 sm:space-x-4">
          {/* Property Image */}
          <div className="relative w-full sm:w-32 h-40 sm:h-32 flex-shrink-0 bg-gray-200 rounded-xl overflow-hidden group">
            <img
              src={currentImage}
              alt={propData.title}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform cursor-pointer"
              onClick={() => handleOpenImageGallery(propData.id, currentIndex)}
            />
            <div className="absolute top-2 left-2">
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-600 text-white flex items-center space-x-1">
                <Building size={12} />
                <span>Archived</span>
              </span>
            </div>
          </div>

          {/* Property Details */}
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-text mb-2">{propData.title}</h3>

            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600 mb-4">
              <div className="flex items-center space-x-1">
                <MapPin size={14} />
                <span>{propData.city}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Building size={14} />
                <span>{propData.area}m²</span>
              </div>
              <div className="flex items-center space-x-1">
                <Calendar size={14} />
                <span>{propData.yearBuilt}</span>
              </div>
            </div>

            <div className="mb-4">
              <div className="flex items-center space-x-2">
                <DollarSign size={16} className="text-primary" />
                <span className="text-lg font-bold text-primary">
                  ${propData.price.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Owner History */}
            <div className="mb-4">
              <button
                onClick={() => setExpandedProperty(isExpanded ? null : propData.id)}
                className="w-full flex items-center justify-between py-2 px-3 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <span className="font-medium text-sm text-text">
                  Owner History ({ownerHistory.length})
                </span>
                {isExpanded ? (
                  <ChevronUp size={16} className="text-primary" />
                ) : (
                  <ChevronDown size={16} className="text-gray-500" />
                )}
              </button>

              {isExpanded && (
                <div className="mt-3 space-y-3 max-h-48 overflow-y-auto">
                  {ownerHistory.map((owner, idx) => (
                    <div key={idx} className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-sm text-text">
                          Owner {ownerHistory.length - idx}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(owner.soldDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="space-y-1 text-sm">
                        <p className="text-gray-700"><span className="font-medium">Name:</span> {owner.ownerName}</p>
                        <p className="text-gray-700"><span className="font-medium">Phone:</span> {owner.ownerPhone}</p>
                        <p className="text-green-600 font-medium">
                          <DollarSign size={12} className="inline mr-1" />
                          ${owner.soldPrice.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Restore Button */}
            {propData.addedBy === user?.id && (
              <button
                onClick={() => handleRestoreClick(propData.id)}
                className="w-full flex items-center justify-center space-x-2 py-2 px-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors"
              >
                <Plus size={14} />
                <span>Restore to Listings</span>
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div>
            <h1 className="text-2xl font-bold text-text mb-2">Archived Properties</h1>
            <p className="text-gray-600">
              {user?.role === 'super_admin' 
                ? `All archived properties (${filteredProperties.length} of ${archivedProperties.length})`
                : `Your archived properties (${filteredProperties.length} of ${archivedProperties.length})`
              }
            </p>
          </div>
          <div className="flex items-center space-x-3">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-gray-100 rounded-xl p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'grid' ? 'bg-white shadow-sm text-primary' : 'text-gray-500'
                }`}
              >
                <Grid size={16} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'list' ? 'bg-white shadow-sm text-primary' : 'text-gray-500'
                }`}
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="mt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search archived properties..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Content */}
      {archivedProperties.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
          <Building size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold text-text mb-2">No Archived Properties</h3>
          <p className="text-gray-600">
            Properties will appear here when you move sold listings to the archive.
          </p>
        </div>
      ) : (
        <>
          {/* Results count */}
          <div className="text-sm text-gray-600">
            Showing {filteredProperties.length} of {archivedProperties.length} archived properties
          </div>

          {/* Grid View */}
          {viewMode === 'grid' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProperties.map(item => (
                <PropertyCard key={item.propertyId} item={item} />
              ))}
            </div>
          )}

          {/* List View */}
          {viewMode === 'list' && (
            <div className="space-y-4">
              {filteredProperties.map(item => (
                <PropertyListItem key={item.propertyId} item={item} />
              ))}
            </div>
          )}
        </>
      )}

      {/* Restore Property Modal */}
      {showRestoreModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-2xl max-w-md w-full mx-4 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-text">Restore to Listings</h2>
                <button
                  onClick={closeRestoreModal}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              
              <p className="text-gray-600 mb-4">
                Update property information before restoring to active listings:
              </p>
              
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-text mb-2">
                    Property Price ($) *
                  </label>
                  <input
                    type="number"
                    value={restoreData.price}
                    onChange={(e) => setRestoreData({ ...restoreData, price: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent touch-manipulation"
                    placeholder="250000"
                    autoFocus
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-text mb-2">
                    Current Owner Name *
                  </label>
                  <input
                    type="text"
                    value={restoreData.ownerName}
                    onChange={(e) => setRestoreData({ ...restoreData, ownerName: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent touch-manipulation"
                    placeholder="Owner name"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-text mb-2">
                    Current Owner Phone *
                  </label>
                  <input
                    type="tel"
                    value={restoreData.ownerPhone}
                    onChange={(e) => setRestoreData({ ...restoreData, ownerPhone: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent touch-manipulation"
                    placeholder="+964 750 000 0000"
                  />
                </div>
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={closeRestoreModal}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors touch-manipulation"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRestoreSubmit}
                  disabled={!restoreData.price || !restoreData.ownerName || !restoreData.ownerPhone}
                  className="flex-1 px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2 touch-manipulation"
                >
                  <Plus size={16} />
                  <span>Restore</span>
                </button>
              </div>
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
          <div 
            className="fixed inset-0 bg-black/95 flex items-center justify-center z-[9999] p-4"
            onClick={closeGallery}
          >
            {/* Close Button */}
            <button
              onClick={closeGallery}
              className="absolute top-4 right-4 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors touch-manipulation z-50"
            >
              <X size={24} />
            </button>

            {/* Image Container */}
            <div className="flex items-center justify-center relative max-w-6xl max-h-[90vh]">
              {/* Previous Button */}
              {images.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handlePreviousImage()
                  }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/20 hover:bg-white/40 text-white rounded-full transition-colors touch-manipulation z-40"
                >
                  <ChevronLeft size={28} />
                </button>
              )}

              {/* Image */}
              <div className="flex items-center justify-center overflow-auto max-w-full max-h-full">
                <img
                  src={currentImage}
                  alt="Gallery"
                  className="max-w-full max-h-[80vh] object-contain"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>

              {/* Next Button */}
              {images.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleNextImage()
                  }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/20 hover:bg-white/40 text-white rounded-full transition-colors touch-manipulation z-40"
                >
                  <ChevronRight size={28} />
                </button>
              )}

              {/* Bottom Controls */}
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center space-x-4 bg-black/50 px-6 py-3 rounded-full z-40">
                {/* Image Counter */}
                <div className="text-white/80 text-sm font-medium">
                  {galleryView.imageIndex + 1}/{images.length}
                </div>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
