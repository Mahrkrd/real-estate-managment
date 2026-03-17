'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '../../lib/auth'
import { usePropertyStore, useLanguageStore } from '../../lib/data'
import Pagination from '../../components/Pagination'
import {
  Building,
  MapPin,
  Search,
  LayoutGrid,
  List,
  Eye,
  Edit,
  Trash2,
  Plus,
  X,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Users,
  Bed,
  Bath,
  Square,
  ShoppingBag,
  Calendar,
  AlertCircle
} from 'lucide-react'

export default function FavoritesPage() {
  const router = useRouter()
  const { user, can } = useAuthStore()
  const { t } = useLanguageStore()
  const { getProperties, deleteProperty, toggleFavorite, isFavorite, archiveProperty, updateProperty, fetchProperties, loadFavorites } = usePropertyStore()
  const [properties, setProperties] = useState([])
  const [filteredProperties, setFilteredProperties] = useState([])
  const [favoriteProperties, setFavoriteProperties] = useState([])
  const [viewMode, setViewMode] = useState('grid')
  const [typeFilter, setTypeFilter] = useState('all') // 'all', 'sold', 'rent'
  const [searchTerm, setSearchTerm] = useState('')
  const [galleryView, setGalleryView] = useState(null) // {propertyId, imageIndex}
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [showArchiveModal, setShowArchiveModal] = useState(false)
  const [showApartmentsModal, setShowApartmentsModal] = useState(false)
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [archivePropertyId, setArchivePropertyId] = useState(null)
  const [archiveData, setArchiveData] = useState({ ownerName: '', ownerPhone: '', soldPrice: '' })
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12

  // Helper: compute favorites list from properties
  const computeFavorites = (userProperties) => {
    // Direct favorites (root properties that are NOT buildings, or buildings that are directly favorited)
    const directFavorites = userProperties.filter(prop => isFavorite(prop.id, user.id))

    // Buildings with favorited apartments (building itself not directly favorited)
    const buildingsWithFavApts = userProperties.filter(prop => {
      if (isFavorite(prop.id, user.id)) return false
      if (prop.type !== 'Building' || !prop.apartmentListings?.length) return false
      return prop.apartmentListings.some(apt => isFavorite(apt.id, user.id))
    })

    return [...directFavorites, ...buildingsWithFavApts]
      .sort((a, b) => new Date(b.createdAt || b.created_at || 0) - new Date(a.createdAt || a.created_at || 0))
  }

  useEffect(() => {
    if (user) {
      // Load favorites from backend first, then fetch properties
      loadFavorites(user.id).then(() => {
        fetchProperties().then(() => {
          const userProperties = getProperties(user)
          setProperties(userProperties)
          const allFavorites = computeFavorites(userProperties)
          setFavoriteProperties(allFavorites)
          setFilteredProperties(allFavorites)
        })
      })
    }
  }, [user])

  // Search and Type Filter for favorites
  useEffect(() => {
    let filtered = favoriteProperties

    // Filter by type (sale vs rent)
    if (typeFilter !== 'all') {
      const typeMap = {
        'sold': 'Sale',
        'rent': 'Rent'
      }
      filtered = filtered.filter(p => {
        if (p.status === typeMap[typeFilter]) return true
        // For buildings appearing due to favorited apartments, check apartment statuses
        if (p.type === 'Building' && p.apartmentListings?.length) {
          return p.apartmentListings.some(apt =>
            isFavorite(apt.id, user?.id) && apt.status === typeMap[typeFilter]
          )
        }
        return false
      })
    }

    if (searchTerm) {
      filtered = filtered.filter(property =>
        property.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.type.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    setFilteredProperties(filtered)
    setCurrentPage(1) // Reset pagination on filter
  }, [searchTerm, typeFilter, favoriteProperties])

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
    // Recompute favorites after toggle (store updates synchronously via optimistic update)
    const updated = computeFavorites(properties)
    setFavoriteProperties(updated)
    setFilteredProperties(updated)
  }

  const handleArchiveClick = (propertyId) => {
    // Redirect to sale contract page to enter buyer info
    router.push(`/listings/sale/${propertyId}`)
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

  // Building Favorite Card - Shows building as container with departments inline
  const BuildingFavoriteCard = ({ property }) => {
    const images = property.images || [property.image]
    const currentIndex = getCardImageIndex(property.id)
    const currentImage = images[currentIndex]
    const buildingFavorited = isFavorite(property.id, user?.id) && user?.role !== 'super_admin'
    const apartments = property.apartmentListings || []
    // If building itself is favorited, show ALL departments; otherwise show only favorited ones
    const visibleApartments = buildingFavorited
      ? apartments
      : apartments.filter(apt => isFavorite(apt.id, user?.id))

    return (
      <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 col-span-full">
        {/* Building Header */}
        <div className="flex flex-col sm:flex-row gap-4 p-4 border-b border-gray-100">
          {/* Building Image */}
          <div className="relative w-full sm:w-48 h-36 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 group">
            <img
              src={currentImage}
              alt={property.title}
              className="w-full h-full object-cover cursor-pointer"
              onClick={() => handleOpenImageGallery(property.id, currentIndex)}
            />
            {images.length > 1 && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); prevCardImage(property.id, images.length) }}
                  className="absolute left-1 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center bg-white/90 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); nextCardImage(property.id, images.length) }}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center bg-white/90 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <ChevronRight size={14} />
                </button>
              </>
            )}
          </div>

          {/* Building Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Building size={16} className="text-blue-600" />
                  <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{t('property.building')}</span>
                  <span className="text-xs text-gray-400">{apartments.length} units</span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">{property.title}</h3>
                <div className="flex items-center text-sm text-gray-500 mb-2">
                  <MapPin size={14} className="mr-1 flex-shrink-0" />
                  <span className="truncate">{property.city || `${property.lat?.toFixed(4)}, ${property.lng?.toFixed(4)}`}</span>
                </div>
                {property.ownerName && (
                  <div>
                    <p className="text-sm font-medium text-gray-900">{property.ownerName}</p>
                    {property.ownerPhone && <p className="text-xs text-gray-500">{property.ownerPhone}</p>}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  onClick={() => { if (user?.role !== 'super_admin') handleRemoveFavorite(property.id) }}
                  className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${buildingFavorited
                    ? 'bg-red-500 text-white'
                    : 'bg-gray-100 text-gray-400 hover:bg-red-50 hover:text-red-400'
                    }`}
                  title={buildingFavorited ? 'Remove building from favorites' : 'Add building to favorites'}
                >
                  <Heart size={16} className={buildingFavorited ? 'fill-current' : ''} />
                </button>
                <button
                  onClick={() => handleViewProperty(property)}
                  className="p-2 text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-colors"
                  title={t('actions.viewOnMap')}
                >
                  <Eye size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Departments Grid */}
        {visibleApartments.length > 0 && (
          <div className="p-4 bg-gray-50/50">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              {buildingFavorited ? `All Departments (${visibleApartments.length})` : `Favorited Departments (${visibleApartments.length})`}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {visibleApartments.map((apt) => {
                const aptFavorited = isFavorite(apt.id, user?.id)
                const isArchived = apt.listingStatus === 'archived'
                return (
                  <div key={apt.id} className={`bg-white border rounded-xl p-3 hover:shadow-lg transition-all duration-200 flex flex-col h-full ${isArchived ? 'border-red-100 bg-red-50/20' : aptFavorited ? 'border-red-200 bg-red-50/10' : 'border-gray-100 hover:border-primary/20'}`}>
                    {apt.images && apt.images.length > 0 && (
                      <div className="relative mb-2.5 rounded-lg overflow-hidden bg-gray-50 aspect-[4/3]">
                        <img src={apt.images[0]} alt={apt.title} className="w-full h-full object-cover" />
                        {apt.images.length > 1 && (
                          <div className="absolute top-1.5 right-1.5 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                            +{apt.images.length - 1}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-start justify-between mb-2 gap-2">
                      <h3 className="text-sm font-bold text-gray-900 leading-snug break-words flex-1">{apt.title}</h3>
                      <div className="flex items-start gap-1.5 shrink-0">
                        {user?.role !== 'super_admin' && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleRemoveFavorite(apt.id) }}
                            className={`p-1 rounded-full transition-all ${aptFavorited ? 'text-red-500' : 'text-gray-300 hover:text-red-400'}`}
                            title="Favorite"
                          >
                            <Heart size={13} className={aptFavorited ? 'fill-current' : ''} />
                          </button>
                        )}
                        <div className="flex flex-col items-end gap-1">
                          <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${apt.status === 'Sale' ? 'bg-orange-500 text-white' : apt.status === 'Rent' ? 'bg-blue-600 text-white' : 'bg-emerald-500 text-white'}`}>
                            {apt.status}
                          </span>
                          {isArchived && (
                            <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border bg-red-50 border-red-200 text-red-700">Sold</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 mb-2.5 bg-gray-50/60 p-2.5 rounded-lg border border-gray-100/50 text-xs">
                      {apt.price > 0 && (
                        <div className="col-span-2">
                          <p className="text-base font-bold text-slate-900">${apt.price.toLocaleString()}</p>
                        </div>
                      )}
                      {apt.area > 0 && <p className="font-semibold text-gray-600">{apt.area}m²</p>}
                      {apt.floors > 0 && <p className="font-semibold text-gray-600">Floor {apt.floors}</p>}
                      <div className="col-span-2 pt-1 mt-0.5 border-t border-gray-100 flex items-center gap-2.5">
                        {apt.bedrooms > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Bed size={12} /> {apt.bedrooms}</span>}
                        {apt.bathrooms > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Bath size={12} /> {apt.bathrooms}</span>}
                        {apt.rooms > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Building size={12} /> {apt.rooms}</span>}
                      </div>
                    </div>

                    <div className="mt-auto">
                      {apt.ownerName && (
                        <div className="pt-2 mb-2.5 border-t border-gray-100">
                          <p className="text-xs font-bold text-gray-900">{apt.ownerName}</p>
                          {apt.ownerPhone && <p className="text-[11px] font-medium text-primary/80">{apt.ownerPhone}</p>}
                        </div>
                      )}
                      {user?.role !== 'super_admin' && apt.addedBy === user?.id && !isArchived && (
                        <button
                          onClick={() => router.push(`/listings/sale/${apt.id}`)}
                          className="w-full px-3 py-2 bg-emerald-500 text-white hover:bg-emerald-600 rounded-lg transition-colors text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
                        >
                          <ShoppingBag size={14} /> Contract
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Property Card Component - Clean Modern Design
  const PropertyCard = ({ property }) => {
    const images = property.images || [property.image]
    const currentIndex = getCardImageIndex(property.id)
    const currentImage = images[currentIndex]
    const favorited = isFavorite(property.id, user?.id) && user?.role !== 'super_admin'

    return (
      <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 group">
        {/* Image Section */}
        <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
          <img
            src={currentImage}
            alt={property.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
            onClick={() => handleOpenImageGallery(property.id, currentIndex)}
          />

          {/* Image Navigation */}
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prevCardImage(property.id, images.length) }}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronLeft size={18} className="text-gray-700" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextCardImage(property.id, images.length) }}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronRight size={18} className="text-gray-700" />
              </button>
              {/* Dot Indicators */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1">
                {images.slice(0, 5).map((_, idx) => (
                  <span key={idx} className={`w-1.5 h-1.5 rounded-full transition-colors ${idx === currentIndex ? 'bg-white' : 'bg-white/50'}`} />
                ))}
                {images.length > 5 && <span className="text-white text-xs ml-1">+{images.length - 5}</span>}
              </div>
            </>
          )}

          {/* Top Actions */}
          <div className="absolute top-3 left-3 right-3 flex justify-between items-start">
            {property.type !== 'Building' && (
              <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${property.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'
                }`}>
                {property.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
              </span>
            )}

            <button
              onClick={(e) => {
                e.stopPropagation()
                if (user?.role !== 'super_admin') handleRemoveFavorite(property.id)
              }}
              className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${favorited
                ? 'bg-red-500 text-white'
                : 'bg-white/90 text-gray-600 hover:bg-white hover:text-red-50'
                }`}
            >
              <Heart size={16} className={favorited ? 'fill-current' : ''} />
            </button>
          </div>

          {/* Expand Button */}
          <button
            onClick={() => handleOpenImageGallery(property.id, currentIndex)}
            className="absolute bottom-3 right-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Maximize2 size={14} className="text-gray-700" />
          </button>
        </div>

        {/* Content Section */}
        <div className="p-4">
          {/* Price & Type */}
          <div className="flex items-baseline justify-between mb-2">
            <div className="flex items-baseline gap-1">
              {property.type !== 'Building' && (
                <>
                  <span className="text-xl font-bold text-gray-900">${property.price.toLocaleString()}</span>
                  {property.status === 'Rent' && <span className="text-sm text-gray-500">/{t('listings.monthAbbr') || 'mo'}</span>}
                </>
              )}
            </div>
            <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{t(`property.${property.type?.toLowerCase()}`)}</span>
          </div>

          {/* Title */}
          <h3 className="font-semibold text-gray-900 mb-2 line-clamp-1">{property.title}</h3>

          {/* Favorited Departments Indicator */}
          {property.type === 'Building' && property.apartmentListings?.length > 0 && (() => {
            const favCount = property.apartmentListings.filter(apt => isFavorite(apt.id, user?.id)).length
            if (favCount > 0) return (
              <div className="flex items-center gap-1 text-xs text-red-500 mb-2">
                <Heart size={12} className="fill-current" />
                <span className="font-medium">{favCount} favorited dept{favCount !== 1 ? 's' : ''}</span>
              </div>
            )
            return null
          })()}

          {/* Location */}
          <div className="flex items-center text-sm text-gray-500 mb-3">
            <MapPin size={14} className="mr-1 flex-shrink-0" />
            <span className="truncate">{property.city || `${property.lat?.toFixed(4)}, ${property.lng?.toFixed(4)}`}</span>
          </div>

          {/* Quick Stats */}
          <div className="flex items-center gap-4 text-sm text-gray-600 mb-4 pb-4 border-b border-gray-100">
            {property.type !== 'Building' && property.bedrooms > 0 && (
              <div className="flex items-center gap-1">
                <Bed size={14} className="text-gray-400" />
                <span>{property.bedrooms}</span>
              </div>
            )}
            {property.type !== 'Building' && property.bathrooms > 0 && (
              <div className="flex items-center gap-1">
                <Bath size={14} className="text-gray-400" />
                <span>{property.bathrooms}</span>
              </div>
            )}
            {property.area > 0 && (
              <div className="flex items-center gap-1">
                <Square size={14} className="text-gray-400" />
                <span>{property.area}m²</span>
              </div>
            )}
          </div>

          {/* Owner & Actions */}
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{property.ownerName}</p>
              <p className="text-xs text-gray-500">{property.ownerPhone}</p>
            </div>

            <div className="flex items-center gap-1">
              {/* Show Apartments Button - Only for Building type with apartments */}
              {property.type === 'Building' && property.apartmentListings && property.apartmentListings.length > 0 && (
                <button
                  onClick={() => {
                    setSelectedBuilding(property)
                    setShowApartmentsModal(true)
                  }}
                  className="relative p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  title="View Apartments"
                >
                  <Building size={18} />
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {property.apartmentListings.length}
                  </span>
                </button>
              )}
              <button
                onClick={() => handleViewProperty(property)}
                className="p-2 text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-colors"
                title={t('actions.viewOnMap')}
              >
                <Eye size={18} />
              </button>
              {user?.role !== 'super_admin' && property.addedBy === user?.id && !can('view_only') && (
                <>
                  {can('create_contracts') && property.type !== 'Building' && (
                    <button
                      onClick={() => handleArchiveClick(property.id)}
                      className="p-2 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                      title={t('actions.markAsSold')}
                    >
                      <ShoppingBag size={18} />
                    </button>
                  )}
                  {can('delete_listings') && (
                    <button
                      onClick={() => handleDeleteProperty(property.id)}
                      className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title={t('actions.delete')}
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Property List Item - Clean Design
  const PropertyListItem = ({ property }) => {
    const images = property.images || [property.image]
    const currentIndex = getCardImageIndex(property.id)
    const currentImage = images[currentIndex]
    const favorited = isFavorite(property.id, user?.id) && user?.role !== 'super_admin'

    return (
      <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-4 flex flex-col sm:flex-row gap-4">
        {/* Image */}
        <div className="relative flex-shrink-0 w-full sm:w-32 h-40 sm:h-32 rounded-lg overflow-hidden bg-gray-100 group">
          <img
            src={currentImage}
            alt={property.title}
            className="w-full h-full object-cover cursor-pointer"
            onClick={() => handleOpenImageGallery(property.id, currentIndex)}
          />
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prevCardImage(property.id, images.length) }}
                className="absolute left-1 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-white/90 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextCardImage(property.id, images.length) }}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-white/90 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronRight size={14} />
              </button>
              <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-xs bg-black/60 text-white px-2 py-0.5 rounded-full">
                {currentIndex + 1}/{images.length}
              </span>
            </>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-start gap-2 mb-1">
            {property.type !== 'Building' && (
              <span className={`px-2 py-0.5 text-xs font-medium rounded ${property.status === 'Sale' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                }`}>
                {property.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
              </span>
            )}
            <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600 rounded">{t(`property.${property.type?.toLowerCase()}`)}</span>
          </div>

          <h3 className="font-semibold text-gray-900 mb-1 line-clamp-1">{property.title}</h3>

          <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mb-2">
            {property.type !== 'Building' && property.bedrooms > 0 && <span className="flex items-center gap-1"><Bed size={14} /> {property.bedrooms} bed</span>}
            {property.type !== 'Building' && property.bathrooms > 0 && <span className="flex items-center gap-1"><Bath size={14} /> {property.bathrooms} bath</span>}
            {property.area > 0 && <span className="flex items-center gap-1"><Square size={14} /> {property.area}m²</span>}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-lg font-bold text-gray-900">
              {property.type !== 'Building' ? (
                <>
                  ${property.price.toLocaleString()}
                  {property.status === 'Rent' && <span className="text-sm font-normal text-gray-500">/mo</span>}
                </>
              ) : ''}
            </span>

            <div className="flex items-center gap-1">
              <button
                onClick={(e) => { e.stopPropagation(); if (user?.role !== 'super_admin') handleRemoveFavorite(property.id) }}
                className={`p-2 rounded-lg transition-colors ${favorited ? 'text-red-500 bg-red-50' : 'text-gray-400 hover:text-red-500 hover:bg-red-50'}`}
              >
                <Heart size={16} className={favorited ? 'fill-current' : ''} />
              </button>
              <button onClick={() => handleViewProperty(property)} className="p-2 text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-colors">
                <Eye size={16} />
              </button>
              {property.addedBy === user?.id && !can('view_only') && (
                <>
                  {can('create_contracts') && property.type !== 'Building' && (
                    <button onClick={() => handleArchiveClick(property.id)} className="p-2 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">
                      <ShoppingBag size={16} />
                    </button>
                  )}
                  {can('delete_listings') && (
                    <button onClick={() => handleDeleteProperty(property.id)} className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 size={16} />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-3">
          {/* Title Row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-red-50 rounded-xl">
                <Heart className="h-6 w-6 text-red-500 fill-red-500" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{t('favorites.title')}</h1>
                <p className="text-sm text-gray-500">
                  {favoriteProperties.length === 1
                    ? t('listings.singlePropertyCount')
                    : t('listings.countSummary', { count: favoriteProperties.length })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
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
          </div>

          {/* Search */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder={t('listings.searchPlaceholder') || "Search favorites..."}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-colors"
              />
            </div>
            {/* Filter */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl flex-shrink-0">
              {[
                { value: 'all', label: 'هەمی', cls: 'bg-white text-gray-700' },
                { value: 'sold', label: '🏷️ فروتن', cls: 'bg-emerald-500 text-white' },
                { value: 'rent', label: '🏠 کرێ', cls: 'bg-blue-500 text-white' },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setTypeFilter(opt.value)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${typeFilter === opt.value ? opt.cls + ' shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-4">
        {favoriteProperties.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Heart className="h-8 w-8 text-gray-300" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">No Favorites Yet</h2>
            <p className="text-sm text-gray-500 mb-6 max-w-sm mx-auto">
              Click the heart icon on any property to add it to your favorites and see it here.
            </p>
            <button
              onClick={() => router.push('/listings')}
              className="px-6 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 transition-all shadow-lg shadow-primary/20 font-bold text-sm"
            >
              Browse Listings
            </button>
          </div>
        ) : (
          <div className="space-y-6">

            {/* Grid View */}
            {viewMode === 'grid' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-4">
                {(() => {
                  const indexOfLastItem = currentPage * itemsPerPage
                  const indexOfFirstItem = indexOfLastItem - itemsPerPage
                  const paginatedProperties = filteredProperties.slice(indexOfFirstItem, indexOfLastItem)
                  return paginatedProperties.map(property => (
                    property.type === 'Building' && property.apartmentListings?.length > 0
                      ? <BuildingFavoriteCard key={property.id} property={property} />
                      : <PropertyCard key={property.id} property={property} />
                  ))
                })()}
              </div>
            )}

            {/* List View */}
            {viewMode === 'list' && (
              <div className="space-y-4">
                {(() => {
                  const indexOfLastItem = currentPage * itemsPerPage
                  const indexOfFirstItem = indexOfLastItem - itemsPerPage
                  const paginatedProperties = filteredProperties.slice(indexOfFirstItem, indexOfLastItem)
                  return paginatedProperties.map(property => (
                    property.type === 'Building' && property.apartmentListings?.length > 0
                      ? <BuildingFavoriteCard key={property.id} property={property} />
                      : <PropertyListItem key={property.id} property={property} />
                  ))
                })()}
              </div>
            )}

            {/* Pagination */}
            {filteredProperties.length > 0 && (
              <div className="sticky bottom-0 bg-white/90 backdrop-blur-sm border-t border-gray-100 mt-6 -mx-4 px-4 sm:-mx-6 sm:px-6">
                <Pagination
                  currentPage={currentPage}
                  totalItems={filteredProperties.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </div>
        )}

        {/* Archive Modal */}
        {showArchiveModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">هەڤبەستا فروتنێ</h3>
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
              className="fixed inset-0 bg-black/95 flex items-center justify-center z-[99999] p-4"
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

        {/* Apartments Modal */}
        {showApartmentsModal && selectedBuilding && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4" onClick={() => setShowApartmentsModal(false)}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[85vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <div className="sticky top-0 bg-white border-b px-5 py-3 flex items-center justify-between z-10 shrink-0">
                <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <Building size={20} className="text-blue-600" />
                  {selectedBuilding.title}
                  <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-0.5 rounded-lg">
                    {(selectedBuilding.apartmentListings || []).length} units
                  </span>
                </h2>
                <button onClick={() => setShowApartmentsModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 overflow-y-auto">
                {(selectedBuilding.apartmentListings || []).length === 0 ? (
                  <p className="text-center text-gray-400 py-8">No apartments added yet</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {(selectedBuilding.apartmentListings || []).map((apt) => {
                      const isArchived = apt.listingStatus === 'archived'
                      return (
                        <div key={apt.id} className={`bg-white border rounded-xl p-3 hover:shadow-lg transition-all duration-200 flex flex-col h-full ${isArchived ? 'border-red-100 bg-red-50/20' : 'border-gray-100 hover:border-primary/20'}`}>
                          {apt.images && apt.images.length > 0 && (
                            <div className="relative mb-2.5 rounded-lg overflow-hidden bg-gray-50 aspect-[4/3]">
                              <img src={apt.images[0]} alt={apt.title} className="w-full h-full object-cover" />
                              {apt.images.length > 1 && (
                                <div className="absolute top-1.5 right-1.5 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                                  +{apt.images.length - 1}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex items-start justify-between mb-2 gap-2">
                            <h3 className="text-sm font-bold text-gray-900 leading-snug break-words flex-1">{apt.title}</h3>
                            <div className="flex items-start gap-1.5 shrink-0">
                              {user?.role !== 'super_admin' && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleRemoveFavorite(apt.id) }}
                                  className={`p-1 rounded-full transition-all ${isFavorite(apt.id, user?.id) ? 'text-red-500' : 'text-gray-300 hover:text-red-400'}`}
                                  title="Favorite"
                                >
                                  <Heart size={13} className={isFavorite(apt.id, user?.id) ? 'fill-current' : ''} />
                                </button>
                              )}
                              <div className="flex flex-col items-end gap-1">
                                <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${apt.status === 'Sale' ? 'bg-orange-500 text-white' : apt.status === 'Rent' ? 'bg-blue-600 text-white' : 'bg-emerald-500 text-white'}`}>
                                  {apt.status}
                                </span>
                                {isArchived && (
                                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border bg-red-50 border-red-200 text-red-700">Sold</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-x-3 gap-y-1 mb-2.5 bg-gray-50/60 p-2.5 rounded-lg border border-gray-100/50 text-xs">
                            {apt.price > 0 && (
                              <div className="col-span-2">
                                <p className="text-base font-bold text-slate-900">${apt.price.toLocaleString()}</p>
                              </div>
                            )}
                            {apt.area > 0 && <p className="font-semibold text-gray-600">{apt.area}m²</p>}
                            {apt.floors > 0 && <p className="font-semibold text-gray-600">Floor {apt.floors}</p>}
                            <div className="col-span-2 pt-1 mt-0.5 border-t border-gray-100 flex items-center gap-2.5">
                              {apt.bedrooms > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Bed size={12} /> {apt.bedrooms}</span>}
                              {apt.bathrooms > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Bath size={12} /> {apt.bathrooms}</span>}
                              {apt.rooms > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Building size={12} /> {apt.rooms}</span>}
                            </div>
                          </div>

                          <div className="mt-auto">
                            {apt.ownerName && (
                              <div className="pt-2 mb-2.5 border-t border-gray-100">
                                <p className="text-xs font-bold text-gray-900">{apt.ownerName}</p>
                                {apt.ownerPhone && <p className="text-[11px] font-medium text-primary/80">{apt.ownerPhone}</p>}
                              </div>
                            )}
                            {user?.role !== 'super_admin' && apt.addedBy === user?.id && !isArchived && (
                              <button
                                onClick={() => { setShowApartmentsModal(false); router.push(`/listings/sale/${apt.id}`) }}
                                className="w-full px-3 py-2 bg-emerald-500 text-white hover:bg-emerald-600 rounded-lg transition-colors text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
                              >
                                <ShoppingBag size={14} /> Contract
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
