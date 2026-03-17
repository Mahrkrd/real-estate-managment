'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '../../lib/auth'
import { usePropertyStore, useLanguageStore, useAdminStore } from '../../lib/data'
import { apiClient } from '../../lib/api'
import Pagination from '../../components/Pagination'
import {
  Building,
  MapPin,
  Search,
  SlidersHorizontal,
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
  Home,
  CheckCircle,
} from 'lucide-react'

export default function ListingsPage() {
  const router = useRouter()
  const { user, can } = useAuthStore()
  const { t } = useLanguageStore()
  const { fetchProperties, isLoading, properties: storeProperties, getProperties, deleteProperty, toggleFavorite, isFavorite, archiveProperty, updateProperty } = usePropertyStore()
  const { fetchAdmins, getAdminById } = useAdminStore()
  const [properties, setProperties] = useState([])
  const [filteredProperties, setFilteredProperties] = useState([])
  const [viewMode, setViewMode] = useState('grid')
  const [searchTerm, setSearchTerm] = useState('')
  const [galleryView, setGalleryView] = useState(null)
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [filters, setFilters] = useState({
    type: 'all',
    status: 'all',
    priceRange: 'all'
  })
  const [showFilters, setShowFilters] = useState(false)
  const [adminMap, setAdminMap] = useState({})
  const [showEditModal, setShowEditModal] = useState(false)
  const [editProperty, setEditProperty] = useState(null)
  const [editImages, setEditImages] = useState([])
  const [editImageError, setEditImageError] = useState('')
  const editFileInputRef = useRef(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(12)
  const [totalItems, setTotalItems] = useState(0)
  const [showApartmentsModal, setShowApartmentsModal] = useState(false)
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [apartmentCount, setApartmentCount] = useState(null)

  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, filters])

  const fetchData = async () => {
    if (!user) return

    const params = {
      page: currentPage,
      per_page: itemsPerPage,
      search: searchTerm,
      type: filters.type === 'all' ? undefined : filters.type,
      root_only: true,
      sort_by: 'created_at',
      sort_order: 'desc'
    }

    // Map status filter to backend params
    if (filters.status === 'Sale') {
      params.status = 'Sale'
    } else if (filters.status === 'Rent') {
      params.status = 'Rent'
    } else if (filters.status === 'Rented') {
      params.listing_status = 'rented'
    } else if (filters.status === 'Sold') {
      params.listing_status = 'archived'
    }

    // Price range logic
    if (filters.priceRange !== 'all') {
      const ranges = {
        'under-100k': { max_price: 100000 },
        '100k-300k': { min_price: 100000, max_price: 300000 },
        '300k-500k': { min_price: 300000, max_price: 500000 },
        'over-500k': { min_price: 500000 },
      }
      Object.assign(params, ranges[filters.priceRange])
    }

    try {
      const result = await usePropertyStore.getState().fetchPaginatedProperties(params)
      setTotalItems(result.total)
     
      // Extra safety: Filter out any items that might have a parent on the frontend,
      // UNLESS we are specifically searching for something.
      const visibleItems = searchTerm
        ? (result.data || [])
        : (result.data || []).filter(p => !p.parent_listing_id && !p.parentListing)
      setFilteredProperties(visibleItems)
    } catch (error) {
      console.error('Failed to fetch properties:', error)
    }
  }

  const refreshListings = usePropertyStore(state => state.refreshListings)

  useEffect(() => {
    fetchData()
  }, [user, currentPage, searchTerm, filters, itemsPerPage, refreshListings])

  useEffect(() => {
    if (user?.role === 'super_admin') {
      fetchAdmins()
    }
  }, [user, fetchAdmins])

  // NOTE: We intentionally do NOT sync with storeProperties here because storeProperties
  // may contain ALL properties (including archived/rented) from other fetch operations.
  // The filteredProperties are managed exclusively by fetchData() above.

  // Map admin names for Super Admin view
  useEffect(() => {
    if (user?.role === 'super_admin' && storeProperties.length > 0) {
      const adminMapping = {}
      storeProperties.forEach(prop => {
        if (prop.addedBy && !adminMapping[prop.addedBy]) {
          const admin = getAdminById(prop.addedBy)
          if (admin) adminMapping[prop.addedBy] = admin.name
        }
      })
      setAdminMap(adminMapping)
    }
  }, [user, storeProperties, getAdminById])

  const ApartmentsModalContent = ({ building, onCountUpdate }) => {
    const { fetchApartmentsPaginated } = usePropertyStore()
    const [apartments, setApartments] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
      const load = async () => {
        try {
          const res = await fetchApartmentsPaginated(building.id, 1, 1000, false, true) // activeOnly=true: hide sold/rented
          setApartments(res.data)
          if (onCountUpdate) onCountUpdate(res.total || res.data.length)
        } catch (err) {
          console.error(err)
        } finally {
          setLoading(false)
        }
      }
      load()
    }, [building.id, onCountUpdate])

    const handleApartmentImageClick = (apt) => {
      if (apt.images && apt.images.length > 0) {
        setGalleryView({ images: apt.images, imageIndex: 0 })
      }
    }

    if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div></div>

    if (apartments.length === 0) return <p className="text-center text-gray-400 py-12">No apartments added yet</p>

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {apartments.map((apt) => {
          const isArchived = apt.listingStatus === 'archived' || apt.listingStatus === 'rented'
          return (
            <div key={apt.id} className={`bg-white border rounded-xl p-3 hover:shadow-lg transition-all duration-200 group flex flex-col h-full ${isArchived ? 'border-red-100 bg-red-50/20' : 'border-gray-100 hover:border-primary/20'}`}>
              {/* Apartment Images */}
              {apt.images && apt.images.length > 0 && (
                <div className="relative mb-2.5 rounded-lg overflow-hidden bg-gray-50 aspect-[4/3]">
                  <img
                    src={apt.images[0]}
                    alt={apt.title}
                    className="w-full h-full object-cover cursor-zoom-in group-hover:scale-105 transition-transform duration-500"
                    onClick={() => handleApartmentImageClick(apt)}
                  />
                  {apt.images.length > 1 && (
                    <div className="absolute top-1.5 right-1.5 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                      +{apt.images.length - 1}
                    </div>
                  )}
                </div>
              )}

              {/* Apartment Header */}
              <div className="flex items-start justify-between mb-2 gap-2">
                <h3 className="text-sm font-bold text-gray-900 leading-snug break-words flex-1">{apt.title}</h3>
                <div className="flex items-start gap-1.5 shrink-0">
                  {user?.role !== 'super_admin' && (
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(apt.id, user?.id) }}
                      className={`p-1 rounded-full transition-all ${isFavorite(apt.id, user?.id) ? 'text-red-500' : 'text-gray-300 hover:text-red-400'}`}
                      title="Favorite"
                    >
                      <Heart size={13} className={isFavorite(apt.id, user?.id) ? 'fill-current' : ''} />
                    </button>
                  )}
                  <div className="flex flex-col items-end gap-1">
                  <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${apt.status === 'Sale' ? 'bg-orange-500 text-white' :
                    apt.status === 'Rent' ? 'bg-blue-600 text-white' :
                      'bg-emerald-500 text-white'
                    }`}>
                    {apt.status}
                  </span>
                  {isArchived && (
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${apt.listingStatus === 'rented' ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
                      {apt.listingStatus === 'rented' ? 'Rented' : 'Sold'}
                    </span>
                  )}
                  </div>
                </div>
              </div>

              {/* Apartment Stats */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 mb-2.5 bg-gray-50/60 p-2.5 rounded-lg border border-gray-100/50 text-xs">
                {apt.price > 0 && (
                  <div className="col-span-2">
                    <p className="text-base font-bold text-slate-900">${apt.price.toLocaleString()}</p>
                  </div>
                )}
                {apt.area > 0 && (
                  <p className="font-semibold text-gray-600">{apt.area}m²</p>
                )}
                {apt.floors > 0 && (
                  <p className="font-semibold text-gray-600">Floor {apt.floors}</p>
                )}
                <div className="col-span-2 pt-1 mt-0.5 border-t border-gray-100 flex items-center gap-2.5">
                   {apt.bedrooms > 0 && (
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500">
                      <Bed size={12} className="text-gray-400" /> {apt.bedrooms}
                    </span>
                  )}
                  {apt.bathrooms > 0 && (
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500">
                      <Bath size={12} className="text-gray-400" /> {apt.bathrooms}
                    </span>
                  )}
                   {apt.rooms > 0 && (
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500">
                      <Building size={12} className="text-gray-400" /> {apt.rooms}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-auto">
                {/* Owner Info */}
                {apt.ownerName && (
                  <div className="pt-2 mb-2.5 border-t border-gray-100">
                    <p className="text-xs font-bold text-gray-900 break-words leading-tight">{apt.ownerName}</p>
                    {apt.ownerPhone && (
                      <p className="text-[11px] font-medium text-primary/80 tracking-tight">{apt.ownerPhone}</p>
                    )}
                  </div>
                )}

                {/* Management Action */}
                {user?.role !== 'super_admin' && apt.addedBy === user?.id && !isArchived && (
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => {
                        setShowApartmentsModal(false)
                        handleEditClick(apt)
                      }}
                      className="w-9 h-9 flex-shrink-0 flex items-center justify-center border border-gray-200 text-gray-500 hover:text-blue-600 hover:bg-blue-50 hover:border-blue-100 rounded-lg transition-all"
                      title={t('actions.edit')}
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => {
                        setShowApartmentsModal(false)
                        if (apt.status === 'Rent') {
                          router.push(`/listings/rent/${apt.id}`)
                        } else {
                          router.push(`/listings/sale/${apt.id}`)
                        }
                      }}
                      className={`flex-1 px-3 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${apt.status === 'Rent'
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'bg-emerald-500 text-white hover:bg-emerald-600'
                        }`}
                    >
                      {apt.status === 'Rent' ? <Home size={14} /> : <ShoppingBag size={14} />}
                      <span className="truncate">Contract</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  const paginatedProperties = filteredProperties // Content is already paginated from backend

  const handleViewOnMap = (property) => {
    router.push(`/map?propertyId=${property.id}&adminId=${property.addedBy}`)
  }

  const handleOpenImageGallery = (propertyId, imageIndex = 0) => {
    const property = filteredProperties.find(p => p.id === propertyId)
      || storeProperties.find(p => p.id === propertyId)
    const images = property?.images || [property?.image]
    setGalleryView({ images, imageIndex, propertyId })
  }

  const handlePreviousImage = () => {
    if (!galleryView) return
    let images = []
    if (galleryView.images) {
      images = galleryView.images
    } else {
      const property = properties.find(p => p.id === galleryView.propertyId)
      if (!property) return
      images = property.images || [property.image]
    }
    if (images.length === 0) return
    const newIndex = (galleryView.imageIndex - 1 + images.length) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const handleNextImage = () => {
    if (!galleryView) return
    let images = []
    if (galleryView.images) {
      images = galleryView.images
    } else {
      const property = properties.find(p => p.id === galleryView.propertyId)
      if (!property) return
      images = property.images || [property.image]
    }
    if (images.length === 0) return
    const newIndex = (galleryView.imageIndex + 1) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const closeGallery = () => {
    setGalleryView(null)
  }

  const handleEditClick = (property) => {
    if (user?.role === 'super_admin') return
    if (property.addedBy !== user?.id) {
      alert('You are not allowed to edit this listing')
      return
    }

    setEditProperty({ ...property })
    setEditImages(property.images ? property.images.map(url => ({ url, file: null })) : [])
    setEditImageError('')
    setShowEditModal(true)
  }

  const handleEditImageSelect = (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return

    const totalImages = editImages.length + files.length
    if (totalImages > 10) {
      setEditImageError(`Maximum 10 images allowed. You tried to add ${files.length} but already have ${editImages.length}.`)
      return
    }

    setEditImageError('')
    files.forEach(file => {
      const reader = new FileReader()
      reader.onload = (event) => {
        setEditImages(prev => [...prev, { url: event.target.result, file }])
      }
      reader.readAsDataURL(file)
    })

    if (editFileInputRef.current) editFileInputRef.current.value = ''
  }

  const removeEditImage = (url) => {
    setEditImages(prev => prev.filter(img => img.url !== url))
  }

  const closeEditModal = () => {
    setShowEditModal(false)
    setEditProperty(null)
    setEditImages([])
    setEditImageError('')
  }

  const handleEditSave = async (e) => {
    e.preventDefault()
    if (!editProperty) return

    const isBuilding = editProperty.type?.toLowerCase() === 'building'
    if (!editProperty.title || (!isBuilding && !editProperty.price) || !editProperty.area || !editProperty.ownerName || !editProperty.ownerPhone) {
      alert('Please fill required fields')
      return
    }

    try {
      // Upload any new images (those with a file), keep existing URLs
      const imageUrls = await Promise.all(
        editImages.map(img =>
          img.file
            ? apiClient.uploadImage(img.file)
            : Promise.resolve(img.url)
        )
      )

      const updates = {
        title: editProperty.title,
        price: parseFloat(editProperty.price),
        area: parseFloat(editProperty.area),
        city: editProperty.city,
        ownerName: editProperty.ownerName,
        ownerPhone: editProperty.ownerPhone,
        images: imageUrls,
        description: editProperty.description || '',
        rooms: parseInt(editProperty.rooms) || 0,
        bedrooms: parseInt(editProperty.bedrooms) || 0,
        bathrooms: parseInt(editProperty.bathrooms) || 0,
        floors: parseInt(editProperty.floors) || 0,
        yearBuilt: editProperty.yearBuilt ? parseInt(editProperty.yearBuilt) : null,
        facing: editProperty.facing || '',
        areaNumber: editProperty.areaNumber || '',
        type: editProperty.type || 'House',
        status: editProperty.status || 'Sale',
        lat: typeof editProperty.lat === 'number' ? editProperty.lat : parseFloat(editProperty.lat) || null,
        lng: typeof editProperty.lng === 'number' ? editProperty.lng : parseFloat(editProperty.lng) || null
      }

      await updateProperty(editProperty.id, updates)
      usePropertyStore.getState().triggerListingsRefresh()
      closeEditModal()
    } catch (error) {
      alert('Failed to save listing: ' + error.message)
    }
  }

  const handleDeleteProperty = async (propertyId) => {
    if (window.confirm('Are you sure you want to delete this property?')) {
      try {
        await deleteProperty(propertyId)
        usePropertyStore.getState().triggerListingsRefresh()
      } catch (error) {
        alert('Failed to delete listing: ' + error.message)
      }
    }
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

  const handleSaleClick = (property) => {
    if (property.status === 'Rent') {
      // Rent listings go to rent contract page
      router.push(`/listings/rent/${property.id}`)
    } else {
      // Sale listings go to sale contract page
      router.push(`/listings/sale/${property.id}`)
    }
  }

  // Property Card Component - Clean Modern Design
  const PropertyCard = ({ property }) => {
    const images = property.images || [property.image]
    const currentIndex = getCardImageIndex(property.id)
    const currentImage = images[currentIndex]
    const favorited = isFavorite(property.id, user?.id) && user?.role !== 'super_admin'

    return (
      <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 group flex flex-col h-full">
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
                className="absolute start-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronLeft size={18} className="text-gray-700" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextCardImage(property.id, images.length) }}
                className="absolute end-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronRight size={18} className="text-gray-700" />
              </button>
              {/* Dot Indicators */}
              <div className="absolute bottom-3 start-1/2 -translate-x-1/2 flex gap-1">
                {images.slice(0, 5).map((_, idx) => (
                  <span key={idx} className={`w-1.5 h-1.5 rounded-full transition-colors ${idx === currentIndex ? 'bg-white' : 'bg-white/50'}`} />
                ))}
                {images.length > 5 && <span className="text-white text-xs ms-1">+{images.length - 5}</span>}
              </div>
            </>
          )}

          {/* Top Actions */}
          <div className="absolute top-3 start-3 end-3 flex justify-between items-start">
            <div className="flex flex-col gap-1">
              {property.type !== 'Building' && (
                <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${property.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                  {property.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
                </span>
              )}
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-900/70 backdrop-blur-sm text-white flex items-center gap-1">
                <CheckCircle size={10} /> Active
              </span>
              {/* RENTED / SOLD status overlay */}
              {property.listingStatus === 'rented' && (
                <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-blue-700 text-white flex items-center gap-1 shadow">
                  🏠 RENTED
                </span>
              )}
              {property.listingStatus === 'archived' && (
                <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-red-600 text-white flex items-center gap-1 shadow">
                  🏷️ SOLD
                </span>
              )}
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation()
                if (user?.role !== 'super_admin') toggleFavorite(property.id, user?.id)
              }}
              className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${favorited
                ? 'bg-red-500 text-white'
                : 'bg-white/90 text-gray-600 hover:bg-white hover:text-red-500'
                }`}
            >
              <Heart size={16} className={favorited ? 'fill-current' : ''} />
            </button>
          </div>

          {/* Expand Button */}
          <button
            onClick={() => handleOpenImageGallery(property.id, currentIndex)}
            className="absolute bottom-3 end-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Maximize2 size={14} className="text-gray-700" />
          </button>
        </div>

        {/* Content Section */}
        <div className="p-2 sm:p-3 flex flex-col flex-1 bg-white">
          {/* Price & Type */}
          <div className="flex items-baseline justify-between mb-1.5 flex-wrap gap-1">
            <div className="flex items-baseline gap-1">
              {property.type !== 'Building' ? (
                <>
                  <span className="text-base sm:text-[17px] 2xl:text-xl font-bold text-gray-900 leading-tight">${property.price.toLocaleString()}</span>
                  {property.status === 'Rent' && <span className="text-[10px] 2xl:text-xs text-gray-500">/{t('listings.monthAbbr') || 'mo'}</span>}
                </>
              ) : (
                <span className="text-base sm:text-[17px] 2xl:text-xl font-bold text-gray-900 leading-tight">${property.price.toLocaleString()}</span>
              )}
            </div>
            <span className="text-[9px] 2xl:text-[11px] font-semibold text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100 uppercase tracking-tight">{t(`property.${property.type?.toLowerCase()}`)}</span>
          </div>

          {/* Title */}
          <h3 className="text-[13px] 2xl:text-base font-bold text-gray-900 mb-1 line-clamp-1 leading-tight">{property.title}</h3>

          {/* Location */}
          <div className="flex items-center text-[11px] 2xl:text-[13px] text-gray-500 mb-2 truncate">
            <MapPin className="me-1 flex-shrink-0 text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
            <span className="truncate">{property.city || `${property.lat?.toFixed(2)}, ${property.lng?.toFixed(2)}`}</span>
          </div>

          {/* Quick Stats */}
          <div className="flex items-center gap-3 text-[11px] 2xl:text-[13px] text-gray-600 mb-1.5">
            {property.type !== 'Building' && property.bedrooms > 0 && (
              <div className="flex items-center gap-1">
                <Bed className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
                <span>{property.bedrooms}</span>
              </div>
            )}
            {property.type !== 'Building' && property.bathrooms > 0 && (
              <div className="flex items-center gap-1">
                <Bath className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
                <span>{property.bathrooms}</span>
              </div>
            )}
            {property.type === 'Building' && (property.activeApartmentCount > 0 || property.archivedApartmentCount > 0) && (
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1">
                  <Building className="text-blue-400 w-3 h-3 2xl:w-4 2xl:h-4" />
                  <span className="font-medium">{property.activeApartmentCount || 0} active</span>
                </div>
                {property.archivedApartmentCount > 0 && (
                  <div className="flex items-center gap-1 text-rose-500">
                    <span className="font-medium">{property.archivedApartmentCount} sold</span>
                  </div>
                )}
                {property.apartmentListings && property.apartmentListings.length > 0 && (() => {
                  const saleCount = property.apartmentListings.filter(a => a.status === 'Sale').length
                  const rentCount = property.apartmentListings.filter(a => a.status === 'Rent').length
                  return (
                    <>
                      {saleCount > 0 && <span className="text-[10px] px-1.5 py-0.5 bg-emerald-50 text-emerald-600 rounded font-bold">{saleCount} Sale</span>}
                      {rentCount > 0 && <span className="text-[10px] px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded font-bold">{rentCount} Rent</span>}
                    </>
                  )
                })()}
              </div>
            )}
          </div>

          {/* Area Row - Dedicated for clarity */}
          {property.area > 0 && (
            <div className="flex items-center gap-1 text-[11px] 2xl:text-[13px] text-gray-600 mb-2.5 pb-2 border-b border-gray-50">
              <Square className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
              <span className="font-medium">{property.area}m&sup2;</span>
            </div>
          )}

          {/* Managed By Info (Super Admin ONLY) */}
          {user?.role === 'super_admin' && (
            <div className="mb-2 px-1.5 py-1 bg-blue-50/50 rounded-lg border border-blue-100/50 flex items-center gap-1.5">
              <span className="text-[10px] 2xl:text-xs font-black text-blue-700 uppercase tracking-tight truncate flex items-center gap-1">
                <Users size={12} className="text-blue-500" />
                {adminMap[property.addedBy] || 'SYSTEM'}
              </span>
            </div>
          )}

          {/* Owner Info - Full Name Visibility */}
          <div className="mb-3 bg-gray-50/50 p-1.5 rounded-lg border border-gray-100/50">
            <div className="flex items-start gap-1.5 mb-0.5">
              <div className="w-1.5 h-1.5 2xl:w-2 2xl:h-2 rounded-full bg-primary/40 mt-1 flex-shrink-0"></div>
              <p className="text-[11px] 2xl:text-[13px] font-bold text-gray-900 leading-tight break-words">{property.ownerName}</p>
            </div>
            <p className="text-[10px] 2xl:text-xs text-primary font-medium ps-3">{property.ownerPhone}</p>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between gap-1 mt-auto">
            <div className="flex items-center gap-0.5 ms-auto">
              {/* Show Apartments Button */}
              {property.type === 'Building' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedBuilding(property);
                    setApartmentCount(property.apartment_listings_count || 0);
                    setShowApartmentsModal(true);
                  }}
                  className="relative p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <Building size={15} />
                  <span className="absolute -top-1 -end-1 w-3.5 h-3.5 bg-blue-600 text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                    {property.activeApartmentCount || 0}
                  </span>
                </button>
              )}
              <button
                onClick={(e) => { e.stopPropagation(); handleViewOnMap(property); }}
                className="p-1.5 text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Eye size={15} />
              </button>
              {user?.role !== 'super_admin' && property.addedBy === user?.id && !can('view_only') && (
                <>
                  {can('edit_listings') && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleEditClick(property); }}
                      className="p-1.5 text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                      title={t('actions.edit')}
                    >
                      <Edit size={15} />
                    </button>
                  )}
                  {can('create_contracts') && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleSaleClick(property); }}
                      className={`p-1.5 text-gray-500 rounded-lg transition-colors ${property.status === 'Rent' ? 'hover:text-blue-600 hover:bg-blue-50' : 'hover:text-emerald-600 hover:bg-emerald-50'}`}
                      title={property.status === 'Rent' ? t('actions.markAsRented') || 'Mark as Rented' : t('actions.markAsSold')}
                    >
                      {property.status === 'Rent' ? <Home size={15} /> : <ShoppingBag size={15} />}
                    </button>
                  )}
                  {can('delete_listings') && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteProperty(property.id); }}
                      className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title={t('actions.delete')}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Admin Badge - For Super Admin */}
          {user?.role === 'super_admin' && adminMap[property.addedBy] && (
            <button
              onClick={(e) => { e.stopPropagation(); router.push(`/super-admin/admins?admin=${property.addedBy}`); }}
              className="mt-2 w-full flex items-center justify-center gap-1 text-[9px] py-1 bg-gray-50 text-gray-500 rounded hover:bg-gray-100 transition-colors border border-gray-100"
            >
              <Users size={10} />
              <span className="truncate">{adminMap[property.addedBy]}</span>
            </button>
          )}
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
        <div className="relative flex-shrink-0 w-full sm:w-48 h-40 sm:h-32 rounded-lg overflow-hidden bg-gray-100 group">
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
                className="absolute start-1 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-white/90 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextCardImage(property.id, images.length) }}
                className="absolute end-1 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-white/90 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronRight size={14} />
              </button>
              <span className="absolute bottom-1 start-1/2 -translate-x-1/2 text-xs bg-black/60 text-white px-2 py-0.5 rounded-full">
                {currentIndex + 1}/{images.length}
              </span>
            </>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            {property.type !== 'Building' && (
              <span className={`px-2 py-0.5 text-xs font-medium rounded ${property.status === 'Sale' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                }`}>
                {property.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
              </span>
            )}
            <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600 rounded">{t(`property.${property.type?.toLowerCase()}`)}</span>
            {/* RENTED / SOLD badge for list view */}
            {property.listingStatus === 'rented' && (
              <span className="px-2 py-0.5 text-xs font-bold rounded bg-blue-700 text-white">🏠 RENTED</span>
            )}
            {property.listingStatus === 'archived' && (
              <span className="px-2 py-0.5 text-xs font-bold rounded bg-red-600 text-white">🏷️ SOLD</span>
            )}
          </div>

          <h3 className="font-semibold text-gray-900 mb-1 line-clamp-1">{property.title}</h3>

          <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mb-2">
            {property.type !== 'Building' && property.bedrooms > 0 && <span className="flex items-center gap-1"><Bed size={14} /> {property.bedrooms} bed</span>}
            {property.type !== 'Building' && property.bathrooms > 0 && <span className="flex items-center gap-1"><Bath size={14} /> {property.bathrooms} bath</span>}
            {property.area > 0 && <span className="flex items-center gap-1"><Square size={14} /> {property.area}m²</span>}
            {property.yearBuilt && <span className="flex items-center gap-1"><Calendar size={14} /> {property.yearBuilt}</span>}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-xl font-bold text-gray-900">
                {property.type !== 'Building' ? (
                  <>
                    ${property.price.toLocaleString()}
                    {property.status === 'Rent' && <span className="text-sm font-normal text-gray-500">/mo</span>}
                  </>
                ) : (
                  <>${property.price.toLocaleString()}</>
                )}
              </span>

              <div className="flex items-center gap-3 ps-4 border-is border-gray-200">
                <div className="flex flex-col">
                  <span className="text-xs text-gray-500 uppercase font-semibold">{t('property.owner')}</span>
                  <span className="text-sm font-bold text-gray-900">{property.ownerName}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs text-gray-500 uppercase font-semibold">{t('property.phone')}</span>
                  <span className="text-sm font-bold text-primary">{property.ownerPhone}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={(e) => { e.stopPropagation(); if (user?.role !== 'super_admin') toggleFavorite(property.id, user?.id) }}
                className={`p-2 rounded-lg transition-colors ${favorited ? 'text-red-500 bg-red-50' : 'text-gray-400 hover:text-red-500 hover:bg-red-50'}`}
              >
                <Heart size={16} className={favorited ? 'fill-current' : ''} />
              </button>
              <button onClick={() => handleViewOnMap(property)} className="p-2 text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-colors">
                <Eye size={16} />
              </button>
              {property.addedBy === user?.id && user?.role !== 'super_admin' && !can('view_only') && (
                <>
                  {can('edit_listings') && (
                    <button onClick={() => handleEditClick(property)} className="p-2 text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors" title={t('actions.edit')}>
                      <Edit size={16} />
                    </button>
                  )}
                  {can('create_contracts') && (
                    <button onClick={(e) => { e.stopPropagation(); handleSaleClick(property) }} className={`p-2 text-gray-500 rounded-lg transition-colors ${property.status === 'Rent' ? 'hover:text-blue-600 hover:bg-blue-50' : 'hover:text-emerald-600 hover:bg-emerald-50'}`}>
                      {property.status === 'Rent' ? <Home size={16} /> : <ShoppingBag size={16} />}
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

  const activeFiltersCount = [filters.type, filters.status, filters.priceRange].filter(f => f !== 'all').length

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-3">
          {/* Super Admin Breadcrumb */}
          {user?.role === 'super_admin' && (
            <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
              <span className="text-primary font-medium">{t('listings.globalView')}</span>
              <span>Â·</span>
              <button
                onClick={() => router.push('/super-admin/admins')}
                className="text-primary hover:underline flex items-center gap-1"
              >
                <Users size={14} />
                Admin Management
              </button>
            </div>
          )}

          {/* Title Row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{t('listings.title')}</h1>
              <p className="text-sm text-gray-500">
                {filteredProperties.length === 1
                  ? t('listings.singlePropertyCount')
                  : t('listings.countSummary', { count: filteredProperties.length })}
                {filteredProperties.length !== properties.length && ` ${t('pagination.of')} ${properties.length}`}
              </p>
            </div>

            <div className="flex items-center gap-2">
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
                  className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white text-primary shadow-sm ring-1 ring-gray-200' : 'text-gray-400 hover:text-gray-600'}`}
                  title="List View"
                >
                  <List size={18} />
                </button>
              </div>

              {/* Add Button - Visible on larger sm and up */}
              {user?.role === 'admin' && (
                <button
                  onClick={() => router.push('/map')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-white text-[11px] font-black uppercase tracking-widest rounded-xl hover:bg-primary-600 transition-all shadow-lg shadow-primary/20 active:scale-95 whitespace-nowrap"
                >
                  <Plus size={18} />
                  <span>{t('actions.addProperty')}</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 pt-5 border-t border-gray-100">
            <div className="flex flex-col md:flex-row gap-3">
              {/* Search */}
              <div className="relative flex-1 group">
                <Search size={18} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" />
                <input
                  type="text"
                  placeholder={t('listings.searchPlaceholder')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full ps-11 pe-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none transition-all font-medium text-sm placeholder:text-gray-400"
                />
              </div>

              {/* Filter Toggle */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center justify-center gap-2.5 px-6 py-3 rounded-2xl border transition-all font-black text-[11px] uppercase tracking-widest shadow-sm ${showFilters || activeFiltersCount > 0
                  ? 'bg-primary text-white border-primary shadow-primary/20'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
              >
                <SlidersHorizontal size={18} className={showFilters ? 'animate-spin-once' : ''} />
                <span>{t('listings.filters')}</span>
                {activeFiltersCount > 0 && (
                  <span className={`w-5 h-5 flex items-center justify-center text-[10px] rounded-full ring-2 ring-white/20 ${showFilters ? 'bg-white text-primary' : 'bg-primary text-white'}`}>
                    {activeFiltersCount}
                  </span>
                )}
              </button>
            </div>

            {/* Filter Options Panel */}
            {showFilters && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-5 p-5 bg-gray-50/50 rounded-2xl border border-gray-100 animate-in slide-in-from-top-2 duration-300">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ps-1">{t('listings.typeFilter')}</label>
                  <select
                    value={filters.type}
                    onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none text-sm font-bold shadow-sm"
                  >
                    <option value="all">{t('listings.allTypes')}</option>
                    <option value="House">{t('property.house')}</option>
                    <option value="Villa">{t('property.villa')}</option>
                    <option value="Building">{t('property.building')}</option>
                    <option value="Land">{t('property.land')}</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ps-1">{t('listings.statusFilter')}</label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none text-sm font-bold shadow-sm"
                  >
                    <option value="all">{t('listings.allStatus')}</option>
                    <option value="Sale">{t('property.forSale')}</option>
                    <option value="Rent">{t('property.forRent')}</option>
                    <option value="Rented">{t('listings.rented') || 'Rented'}</option>
                    <option value="Sold">{t('listings.sold') || 'Sold'}</option>
                  </select>
                </div>

                <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ps-1">{t('listings.priceFilter')}</label>
                  <select
                    value={filters.priceRange}
                    onChange={(e) => setFilters({ ...filters, priceRange: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none text-sm font-bold shadow-sm"
                  >
                    <option value="all">{t('listings.allPrices')}</option>
                    <option value="under-100k">{t('listings.under100k')}</option>
                    <option value="100k-300k">{t('listings.100k300k')}</option>
                    <option value="300k-500k">{t('listings.300k500k')}</option>
                    <option value="over-500k">{t('listings.over500k')}</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-4">
        {filteredProperties.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
            <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl border border-gray-100">
              <Building className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2 tracking-tight uppercase">
              {properties.length === 0 ? t('listings.noProperties') : t('pagination.noResults') || 'No listings match those criteria'}
            </h3>
            <p className="text-sm text-gray-500 mb-6 max-w-md mx-auto">
              {properties.length === 0
                ? t('dashboard.noProperties')
                : t('dashboard.tryAgain') || 'Try adjusting your search terms or clearing some filters to expand your search results.'
              }
            </p>
            {properties.length === 0 && user?.role === 'admin' && (
              <button
                onClick={() => router.push('/map')}
                className="inline-flex items-center gap-3 px-8 py-3.5 bg-primary text-white text-xs font-black uppercase tracking-widest rounded-2xl hover:bg-primary-600 transition-all shadow-xl shadow-primary/20 active:scale-95"
              >
                <Plus size={20} />
                {t('actions.addProperty')}
              </button>
            )}
          </div>
        ) : (
          <div className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6 sm:gap-8'
              : 'flex flex-col gap-6 max-w-5xl mx-auto'
          }>
            {paginatedProperties.map(property => (
              viewMode === 'grid' ? (
                <div key={property.id} className="animate-in fade-in slide-in-from-bottom-3 duration-500 h-full">
                  <PropertyCard property={property} />
                </div>
              ) : (
                <div key={property.id} className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                   <PropertyListItem property={property} />
                </div>
              )
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalItems > 0 && (
          <div className="sticky bottom-0 bg-white/90 backdrop-blur-sm border-t border-gray-100 mt-6 -mx-4 px-4 sm:-mx-6 sm:px-6">
            <Pagination
              currentPage={currentPage}
              totalItems={totalItems}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {showEditModal && editProperty && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">{t('actions.edit')} {t('property.title')}</h2>
              <button onClick={closeEditModal} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
                <X size={20} className="text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleEditSave} className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.title')} *</label>
                  <input type="text" required className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.title} onChange={(e) => setEditProperty({ ...editProperty, title: e.target.value })} />
                </div>

                {editProperty.type?.toLowerCase() !== 'building' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('property.price')} {editProperty.type?.toLowerCase() !== 'land' ? '($) *' : '*'}
                    </label>
                    <input type="number" required className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.price} onChange={(e) => setEditProperty({ ...editProperty, price: e.target.value })} />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.area')} *</label>
                  <input type="number" required className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.area} onChange={(e) => setEditProperty({ ...editProperty, area: e.target.value })} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.city')}</label>
                  <input type="text" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.city || ''} onChange={(e) => setEditProperty({ ...editProperty, city: e.target.value })} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.type')}</label>
                  <select className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white" value={editProperty.type || 'House'} onChange={(e) => setEditProperty({ ...editProperty, type: e.target.value })}>
                    <option value="House">{t('property.house')}</option>
                    <option value="Villa">{t('property.villa')}</option>
                    <option value="Building">{t('property.building')}</option>
                    <option value="Land">{t('property.land')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.status')}</label>
                  <select className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white" value={editProperty.status || 'Sale'} onChange={(e) => setEditProperty({ ...editProperty, status: e.target.value })}>
                    <option value="Sale">{t('property.forSale')}</option>
                    <option value="Rent">{t('property.forRent')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.owner')} *</label>
                  <input type="text" required className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.ownerName || ''} onChange={(e) => setEditProperty({ ...editProperty, ownerName: e.target.value })} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.phone')} *</label>
                  <input type="tel" required className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.ownerPhone || ''} onChange={(e) => setEditProperty({ ...editProperty, ownerPhone: e.target.value })} />
                </div>

                {editProperty.type !== 'Building' && editProperty.type !== 'Land' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.bedrooms')}</label>
                      <input type="number" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.bedrooms || 0} onChange={(e) => setEditProperty({ ...editProperty, bedrooms: e.target.value })} />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.bathrooms')}</label>
                      <input type="number" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.bathrooms || 0} onChange={(e) => setEditProperty({ ...editProperty, bathrooms: e.target.value })} />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.rooms')}</label>
                      <input type="number" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.rooms || 0} onChange={(e) => setEditProperty({ ...editProperty, rooms: e.target.value })} />
                    </div>
                  </>
                )}

                {editProperty.type !== 'Land' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.floors')}</label>
                    <input type="number" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.floors || 0} onChange={(e) => setEditProperty({ ...editProperty, floors: e.target.value })} />
                  </div>
                )}

                {editProperty.type !== 'Land' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.yearBuilt')}</label>
                    <input type="number" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.yearBuilt || ''} onChange={(e) => setEditProperty({ ...editProperty, yearBuilt: e.target.value })} />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Facing</label>
                  <select className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white" value={editProperty.facing || 'North'} onChange={(e) => setEditProperty({ ...editProperty, facing: e.target.value })}>
                    <option>North</option>
                    <option>South</option>
                    <option>East</option>
                    <option>West</option>
                    <option>Northeast</option>
                    <option>Northwest</option>
                    <option>Southeast</option>
                    <option>Southwest</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Area Number</label>
                  <input type="text" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.areaNumber || ''} onChange={(e) => setEditProperty({ ...editProperty, areaNumber: e.target.value })} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
                  <input type="number" step="0.0001" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.lat || ''} onChange={(e) => setEditProperty({ ...editProperty, lat: parseFloat(e.target.value) })} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
                  <input type="number" step="0.0001" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.lng || ''} onChange={(e) => setEditProperty({ ...editProperty, lng: parseFloat(e.target.value) })} />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea rows={3} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none" value={editProperty.description || ''} onChange={(e) => setEditProperty({ ...editProperty, description: e.target.value })} />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Images</label>
                  <input ref={editFileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleEditImageSelect} />
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => editFileInputRef.current?.click()} className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                      Add Images
                    </button>
                    <span className="text-sm text-gray-500">{editImages.length}/10 images</span>
                  </div>
                  {editImageError && <p className="text-red-500 text-sm mt-2">{editImageError}</p>}
                  {editImages.length > 0 && (
                    <div className="mt-3 grid grid-cols-4 gap-2">
                      {editImages.map((img) => (
                        <div key={img.url} className="relative group aspect-square rounded-lg overflow-hidden bg-gray-100">
                          <img src={img.url} alt="" className="w-full h-full object-cover" />
                          <button type="button" onClick={() => removeEditImage(img.url)} className="absolute top-1 end-1 w-6 h-6 flex items-center justify-center bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
                <button type="button" onClick={closeEditModal} className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button type="submit" className="flex-1 px-4 py-2.5 bg-primary text-white rounded-lg hover:bg-primary-700 transition-colors font-medium">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Gallery Modal */}
      {galleryView && (() => {
        let images = []
        if (galleryView.images) {
          images = galleryView.images
        } else {
          const property = properties.find(p => p.id === galleryView.propertyId)
          images = property?.images || [property?.image]
        }

        if (!images || images.length === 0 || !images[0]) return null
        const currentImage = images[galleryView.imageIndex]

        return (
          <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[99999] p-4 animate-in fade-in" onClick={closeGallery}>
            <button
              onClick={closeGallery}
              className="absolute top-6 right-6 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-50"
            >
              <X size={24} />
            </button>

            <div className="relative w-full h-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
              {images.length > 1 && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); handlePreviousImage() }}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-14 h-14 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-50"
                  >
                    <ChevronLeft size={32} />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleNextImage() }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-14 h-14 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-50"
                  >
                    <ChevronRight size={32} />
                  </button>
                </>
              )}

              <img
                src={currentImage}
                alt="Gallery"
                className="max-h-[90vh] max-w-full object-contain shadow-2xl rounded-sm"
              />

              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-5 py-2.5 bg-black/60 backdrop-blur-md text-white/90 text-sm font-bold rounded-full border border-white/10">
                {galleryView.imageIndex + 1} / {images.length}
              </div>
            </div>
          </div>
        )
      })()}

      {/* Apartments Modal */}
      {showApartmentsModal && selectedBuilding && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4" onClick={() => setShowApartmentsModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b px-5 py-3 flex items-center justify-between z-10 shrink-0">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Building size={20} className="text-blue-600" />
                {selectedBuilding.title}
                <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-0.5 rounded-lg">
                  {apartmentCount !== null ? apartmentCount : selectedBuilding.activeApartmentCount} units
                </span>
              </h2>
              <button
                onClick={() => setShowApartmentsModal(false)}
                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 overflow-y-auto scrollbar-hide">
              <ApartmentsModalContent building={selectedBuilding} onCountUpdate={setApartmentCount} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
