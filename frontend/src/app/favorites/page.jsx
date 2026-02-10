'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '../../lib/auth'
import { usePropertyStore, useLanguageStore } from '../../lib/data'
import { 
  Building, 
  MapPin, 
  DollarSign, 
  Home, 
  Calendar, 
  Phone,
  Search,
  Grid,
  List,
  Eye,
  Edit,
  Trash2,
  X,
  Maximize,
  ChevronLeft,
  ChevronRight,
  Heart,
  Archive,
  AlertCircle
} from 'lucide-react'

export default function FavoritesPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const { t } = useLanguageStore()
  const { getProperties, deleteProperty, toggleFavorite, isFavorite, archiveProperty } = usePropertyStore()
  const [properties, setProperties] = useState([])
  const [filteredProperties, setFilteredProperties] = useState([])
  const [favoriteProperties, setFavoriteProperties] = useState([])
  const [viewMode, setViewMode] = useState('grid')
  const [searchTerm, setSearchTerm] = useState('')
  const [galleryView, setGalleryView] = useState(null) // {propertyId, imageIndex}
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [showArchiveModal, setShowArchiveModal] = useState(false)
  const [archivePropertyId, setArchivePropertyId] = useState(null)
  const [archiveData, setArchiveData] = useState({ ownerName: '', ownerPhone: '', soldPrice: '' })

  useEffect(() => {
    if (user) {
      const userProperties = getProperties(user)
      setProperties(userProperties)
      
      // Filter only favorite properties
      const favorites = userProperties.filter(prop => isFavorite(prop.id, user.id))
      setFavoriteProperties(favorites)
      setFilteredProperties(favorites)
    }
  }, [user, getProperties, isFavorite])

  // Search filter for favorites
  useEffect(() => {
    let filtered = favoriteProperties

    if (searchTerm) {
      filtered = filtered.filter(property =>
        property.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.type.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    setFilteredProperties(filtered)
  }, [searchTerm, favoriteProperties])

  const handleViewProperty = (property) => {
    router.push(`/map?propertyId=${property.id}`)
  }

  const handleDeleteProperty = (propertyId) => {
    if (window.confirm('Are you sure you want to delete this property?')) {
      deleteProperty(propertyId)
      const updatedFavorites = favoriteProperties.filter(p => p.id !== propertyId)
      setFavoriteProperties(updatedFavorites)
      setFilteredProperties(updatedFavorites)
    }
  }

  const handleRemoveFavorite = (propertyId) => {
    // Super Admins are read-only and cannot modify favorites
    if (user?.role === 'super_admin') return
    toggleFavorite(propertyId, user?.id)
    const updatedFavorites = favoriteProperties.filter(p => p.id !== propertyId)
    setFavoriteProperties(updatedFavorites)
    setFilteredProperties(updatedFavorites)
  }

  const handleArchiveClick = (propertyId) => {
    setArchivePropertyId(propertyId)
    setArchiveData({ ownerName: '', ownerPhone: '', soldPrice: '' })
    setShowArchiveModal(true)
  }

  const handleArchiveSubmit = () => {
    if (archivePropertyId && archiveData.ownerName && archiveData.ownerPhone && archiveData.soldPrice) {
      archiveProperty(archivePropertyId, archiveData.ownerName, archiveData.ownerPhone, parseFloat(archiveData.soldPrice))
      setShowArchiveModal(false)
      setArchivePropertyId(null)
      setArchiveData({ ownerName: '', ownerPhone: '', soldPrice: '' })
      const updatedFavorites = favoriteProperties.filter(p => p.id !== archivePropertyId)
      setFavoriteProperties(updatedFavorites)
      setFilteredProperties(updatedFavorites)
    }
  }

  const closeArchiveModal = () => {
    setShowArchiveModal(false)
    setArchivePropertyId(null)
    setArchiveData({ ownerName: '', ownerPhone: '', soldPrice: '' })
  }

  const handleOpenImageGallery = (propertyId, imageIndex = 0) => {
    setGalleryView({ propertyId, imageIndex })
  }

  const handlePreviousImage = () => {
    if (!galleryView) return
    const property = properties.find(p => p.id === galleryView.propertyId)
    if (!property) return
    const images = property.images || [property.image]
    const newIndex = (galleryView.imageIndex - 1 + images.length) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const handleNextImage = () => {
    if (!galleryView) return
    const property = properties.find(p => p.id === galleryView.propertyId)
    if (!property) return
    const images = property.images || [property.image]
    const newIndex = (galleryView.imageIndex + 1) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const closeGallery = () => {
    setGalleryView(null)
  }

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

  // Grid Card Component
  const PropertyCard = ({ property }) => {
    const images = property.images || [property.image]
    const currentIndex = getCardImageIndex(property.id)
    const currentImage = images[currentIndex]
    const isFav = isFavorite(property.id, user?.id)

    return (
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 group">
        {/* Image Section */}
        <div className="relative h-48 bg-gray-200 overflow-hidden">
          <img
            src={currentImage}
            alt={property.title}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300 cursor-pointer"
            onClick={() => handleOpenImageGallery(property.id, currentIndex)}
          />

          {/* Navigation Arrows */}
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  prevCardImage(property.id, images.length)
                }}
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity touch-manipulation"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  nextCardImage(property.id, images.length)
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity touch-manipulation"
              >
                <ChevronRight size={16} />
              </button>
              <div className="absolute top-2 right-2 px-2 py-1 bg-black/60 text-white text-xs rounded-full">
                {currentIndex + 1}/{images.length}
              </div>
            </>
          )}

          {/* Status Badges */}
          <div className="absolute bottom-2 left-2 flex space-x-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold text-white ${
              property.status === 'Sale' ? 'bg-green-500' : 'bg-blue-500'
            }`}>
              {property.status}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-primary text-white">
              {property.type}
            </span>
          </div>

          {/* Favorite Button */}
          <button
            onClick={(e) => {
              e.stopPropagation()
              // prevent super_admin from modifying favorites
              if (user?.role === 'super_admin') return
              handleRemoveFavorite(property.id)
            }}
            title={user?.role === 'super_admin' ? 'Read-only' : 'Remove favorite'}
            className={`absolute top-2 right-2 p-2 bg-white rounded-full shadow-lg transition-all duration-300 ${user?.role === 'super_admin' ? 'opacity-70 cursor-not-allowed' : 'hover:bg-red-50'}`}
          >
            <Heart size={20} className="fill-red-500 text-red-500" />
          </button>

          {/* Maximize Button */}
          <button
            onClick={() => handleOpenImageGallery(property.id, currentIndex)}
            className="absolute top-12 right-2 p-2 bg-black/50 hover:bg-black/70 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity touch-manipulation"
          >
            <Maximize size={16} />
          </button>
        </div>

        {/* Content Section */}
        <div className="p-4">
          <h3 className="text-lg font-bold text-text mb-2 line-clamp-2">{property.title}</h3>
          
          <div className="space-y-3">
            {/* Price */}
            <div className="flex items-center justify-between">
              <div className="flex items-center text-gray-600">
                <DollarSign size={16} className="mr-2" />
                <span className="font-semibold">${property.price.toLocaleString()}</span>
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex items-center text-gray-600">
                <Home size={14} className="mr-2" />
                <span>{property.bedrooms} bed</span>
              </div>
              <div className="flex items-center text-gray-600">
                <Building size={14} className="mr-2" />
                <span>{property.area}m²</span>
              </div>
              <div className="flex items-center text-gray-600">
                <Calendar size={14} className="mr-2" />
                <span>{property.yearBuilt || 'N/A'}</span>
              </div>
              <div className="flex items-center text-gray-600">
                <Phone size={14} className="mr-2" />
                <span className="truncate">{property.ownerPhone}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 pt-3 border-t">
              <button
                onClick={() => handleViewProperty(property)}
                className="flex-1 px-3 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors flex items-center justify-center space-x-1 touch-manipulation"
              >
                <MapPin size={14} />
                <span>View Map</span>
              </button>
              
              {property.addedBy === user?.id && (
                <>
                  <button
                    onClick={() => handleArchiveClick(property.id)}
                    className="flex-1 px-3 py-2 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600 transition-colors flex items-center justify-center space-x-1 touch-manipulation"
                  >
                    <Archive size={14} />
                    <span>Archive</span>
                  </button>
                  
                  <button
                    onClick={() => handleDeleteProperty(property.id)}
                    className="px-3 py-2 bg-red-100 text-red-600 text-sm font-medium rounded-lg hover:bg-red-200 transition-colors touch-manipulation"
                  >
                    <Trash2 size={14} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // List Item Component
  const PropertyListItem = ({ property }) => {
    const images = property.images || [property.image]
    const currentImage = images[0]
    const isFav = isFavorite(property.id, user?.id)

    return (
      <div className="bg-white rounded-2xl shadow-lg p-4 hover:shadow-xl transition-shadow group">
        <div className="flex gap-4">
          {/* Image */}
          <div className="relative w-32 h-32 flex-shrink-0 bg-gray-200 rounded-xl overflow-hidden">
            <img
              src={currentImage}
              alt={property.title}
              className="w-full h-full object-cover cursor-pointer group-hover:scale-110 transition-transform"
              onClick={() => handleOpenImageGallery(property.id, currentIndex)}
            />
          </div>

          {/* Content */}
          <div className="flex-1">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="text-lg font-bold text-text">{property.title}</h3>
                <p className="text-sm text-gray-500">{property.type} • {property.area}m²</p>
              </div>
              <div className="flex gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold text-white ${
                  property.status === 'Sale' ? 'bg-green-500' : 'bg-blue-500'
                }`}>
                  {property.status}
                </span>
                <button
                  onClick={() => handleRemoveFavorite(property.id)}
                  className="p-1.5 bg-red-50 text-red-500 rounded-full hover:bg-red-100 transition-colors"
                >
                  <Heart size={16} className="fill-current" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-4 text-sm">
              <div>
                <p className="text-gray-500">Price</p>
                <p className="font-bold text-text">${property.price.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-gray-500">Owner</p>
                <p className="font-bold text-text">{property.ownerName}</p>
              </div>
              <div>
                <p className="text-gray-500">Phone</p>
                <p className="font-bold text-text text-xs">{property.ownerPhone}</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => handleViewProperty(property)}
                className="flex-1 px-3 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors flex items-center justify-center space-x-1 touch-manipulation"
              >
                <MapPin size={14} />
                <span>View on Map</span>
              </button>

              {property.addedBy === user?.id && (
                <>
                  <button
                    onClick={() => handleArchiveClick(property.id)}
                    className="px-3 py-2 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600 transition-colors flex items-center space-x-1 touch-manipulation"
                  >
                    <Archive size={14} />
                  </button>
                  
                  <button
                    onClick={() => handleDeleteProperty(property.id)}
                    className="px-3 py-2 bg-red-100 text-red-600 text-sm font-medium rounded-lg hover:bg-red-200 transition-colors touch-manipulation"
                  >
                    <Trash2 size={14} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Heart className="h-8 w-8 text-red-500 fill-red-500" />
            <div>
              <h1 className="text-3xl font-bold text-text">{t('favorites.title')}</h1>
              <p className="text-gray-600">Properties you've marked as favorites</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-text">{favoriteProperties.length}</p>
            <p className="text-sm text-gray-600">Saved properties</p>
          </div>
        </div>

        {/* Search and Controls */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search favorites..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-3 rounded-xl transition-colors ${
                viewMode === 'grid'
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title="Grid view"
            >
              <Grid size={20} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-3 rounded-xl transition-colors ${
                viewMode === 'list'
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title="List view"
            >
              <List size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {favoriteProperties.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
          <AlertCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-text mb-2">No Favorites Yet</h2>
          <p className="text-gray-600 mb-6">
            Click the heart icon on any property to add it to your favorites.
          </p>
          <button
            onClick={() => router.push('/listings')}
            className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors"
          >
            Browse Listings
          </button>
        </div>
      ) : (
        <>
          {/* Results count */}
          <div className="text-sm text-gray-600">
            Showing {filteredProperties.length} of {favoriteProperties.length} properties
          </div>

          {/* Grid View */}
          {viewMode === 'grid' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProperties.map(property => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}

          {/* List View */}
          {viewMode === 'list' && (
            <div className="space-y-4">
              {filteredProperties.map(property => (
                <PropertyListItem key={property.id} property={property} />
              ))}
            </div>
          )}
        </>
      )}

      {/* Archive Modal */}
      {showArchiveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Archive Property</h3>
              <button
                onClick={closeArchiveModal}
                className="p-1 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Owner Name:
                </label>
                <input
                  type="text"
                  value={archiveData.ownerName}
                  onChange={(e) => setArchiveData({ ...archiveData, ownerName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter owner name"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Owner Phone:
                </label>
                <input
                  type="tel"
                  value={archiveData.ownerPhone}
                  onChange={(e) => setArchiveData({ ...archiveData, ownerPhone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter owner phone"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sale Price:
                </label>
                <input
                  type="number"
                  value={archiveData.soldPrice}
                  onChange={(e) => setArchiveData({ ...archiveData, soldPrice: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter sale price"
                />
              </div>
              
              <div className="flex gap-3 mt-6">
                <button
                  onClick={closeArchiveModal}
                  className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleArchiveSubmit}
                  className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition-colors"
                >
                  Archive
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Gallery Modal */}
      {galleryView && (() => {
        const property = properties.find(p => p.id === galleryView.propertyId)
        if (!property) return null
        const images = property.images || [property.image]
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
