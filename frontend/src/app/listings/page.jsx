'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '../../lib/auth'
import { usePropertyStore, useLanguageStore, useAdminStore } from '../../lib/data'
import { 
  Building, 
  MapPin, 
  DollarSign, 
  Home, 
  Calendar, 
  Phone,
  Search,
  Filter,
  Grid,
  List,
  Eye,
  Edit,
  Trash2,
  Plus,
  X,
  Maximize,
  ChevronLeft,
  ChevronRight,
  Heart,
  Check,
  CheckCircle,
  Users,
  ChevronRight as ChevronRightIcon,
  Globe,

} from 'lucide-react'

export default function ListingsPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const { t } = useLanguageStore()
  const { getProperties, deleteProperty, toggleFavorite, isFavorite, archiveProperty, updateProperty } = usePropertyStore()
  const { getAdminById } = useAdminStore()
  const [properties, setProperties] = useState([])
  const [filteredProperties, setFilteredProperties] = useState([])
  const [viewMode, setViewMode] = useState('grid') // 'grid' or 'list'
  const [searchTerm, setSearchTerm] = useState('')
  const [zoomedImage, setZoomedImage] = useState(null)
  const [galleryView, setGalleryView] = useState(null) // {propertyId, imageIndex}

  const [cardImageIndices, setCardImageIndices] = useState({})
  const [showArchiveModal, setShowArchiveModal] = useState(false)
  const [archivePropertyId, setArchivePropertyId] = useState(null)
  const [archiveData, setArchiveData] = useState({
    ownerName: '',
    ownerPhone: '',
    soldPrice: ''
  })
  const [filters, setFilters] = useState({
    type: 'all',
    status: 'all',
    priceRange: 'all'
  })
  const [showFilters, setShowFilters] = useState(false)
  const [adminMap, setAdminMap] = useState({}) // Cache for admin id -> name mapping
  const [showEditModal, setShowEditModal] = useState(false)
  const [editProperty, setEditProperty] = useState(null)
  const [editImages, setEditImages] = useState([])
  const [editImageError, setEditImageError] = useState('')
  const editFileInputRef = useRef(null)

  useEffect(() => {
    if (user) {
      const userProperties = getProperties(user)
      setProperties(userProperties)
      setFilteredProperties(userProperties)
      
      // Build admin name map for Super Admin
      if (user.role === 'super_admin') {
        const adminMapping = {}
        userProperties.forEach(prop => {
          if (prop.addedBy && !adminMapping[prop.addedBy]) {
            const admin = getAdminById(prop.addedBy)
            if (admin) {
              adminMapping[prop.addedBy] = admin.name
            }
          }
        })
        setAdminMap(adminMapping)
      }
    }
  }, [user, getProperties, getAdminById])

  // Refresh properties when returning from map page
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && user) {
        const userProperties = getProperties(user)
        setProperties(userProperties)
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [user, getProperties])

  useEffect(() => {
    let filtered = properties

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(property =>
        property.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.type.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Type filter
    if (filters.type !== 'all') {
      filtered = filtered.filter(property => property.type === filters.type)
    }

    // Status filter
    if (filters.status !== 'all') {
      filtered = filtered.filter(property => property.status === filters.status)
    }

    // Price range filter
    if (filters.priceRange !== 'all') {
      filtered = filtered.filter(property => {
        switch (filters.priceRange) {
          case 'under-100k':
            return property.price < 100000
          case '100k-300k':
            return property.price >= 100000 && property.price <= 300000
          case '300k-500k':
            return property.price >= 300000 && property.price <= 500000
          case 'over-500k':
            return property.price > 500000
          default:
            return true
        }
      })
    }

    setFilteredProperties(filtered)
  }, [properties, searchTerm, filters])

  const handleViewOnMap = (property) => {
    router.push(`/map?propertyId=${property.id}&adminId=${property.addedBy}`)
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

  const handleEditClick = (property) => {
    // Super admin cannot edit
    if (user?.role === 'super_admin') return
    // Only owners can edit
    if (property.addedBy !== user?.id) {
      alert('You are not allowed to edit this listing')
      return
    }

    setEditProperty({ ...property })
    setEditImages(property.images ? [...property.images] : [])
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
        setEditImages(prev => [...prev, event.target.result])
      }
      reader.readAsDataURL(file)
    })

    if (editFileInputRef.current) editFileInputRef.current.value = ''
  }

  const removeEditImage = (url) => {
    setEditImages(prev => prev.filter(i => i !== url))
  }

  const closeEditModal = () => {
    setShowEditModal(false)
    setEditProperty(null)
    setEditImages([])
    setEditImageError('')
  }

  const handleEditSave = (e) => {
    e.preventDefault()
    if (!editProperty) return

    // Basic validation
    if (!editProperty.title || !editProperty.price || !editProperty.area || !editProperty.ownerName || !editProperty.ownerPhone) {
      alert('Please fill required fields')
      return
    }

    const updates = {
      title: editProperty.title,
      price: parseFloat(editProperty.price),
      area: parseFloat(editProperty.area),
      city: editProperty.city,
      ownerName: editProperty.ownerName,
      ownerPhone: editProperty.ownerPhone,
      images: editImages,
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

    // Update in store
    updateProperty(editProperty.id, updates)

    // Refresh local list
    setProperties(getProperties(user))
    setFilteredProperties(getProperties(user))
    closeEditModal()
  }

  const handleDeleteProperty = (propertyId) => {
    if (window.confirm('Are you sure you want to delete this property?')) {
      deleteProperty(propertyId)
      setProperties(getProperties(user))
    }
  }

  // Image carousel navigation functions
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

  // Archive handlers
  const handleArchiveClick = (propertyId) => {
    const property = properties.find(p => p.id === propertyId)
    if (property) {
      setArchivePropertyId(propertyId)
      setArchiveData({
        ownerName: property.ownerName || '',
        ownerPhone: property.ownerPhone || '',
        soldPrice: ''
      })
      setShowArchiveModal(true)
    }
  }

  const handleArchiveSubmit = () => {
    if (archivePropertyId && archiveData.ownerName && archiveData.ownerPhone && archiveData.soldPrice) {
      archiveProperty(
        archivePropertyId,
        archiveData.ownerName,
        archiveData.ownerPhone,
        archiveData.soldPrice
      )
      setShowArchiveModal(false)
      setArchivePropertyId(null)
      setArchiveData({ ownerName: '', ownerPhone: '', soldPrice: '' })
      setProperties(getProperties(user))
    }
  }

  const closeArchiveModal = () => {
    setShowArchiveModal(false)
    setArchivePropertyId(null)
    setArchiveData({ ownerName: '', ownerPhone: '', soldPrice: '' })
  }

  const PropertyCard = ({ property }) => {
    const images = property.images || [property.image]
    const currentIndex = getCardImageIndex(property.id)
    const currentImage = images[currentIndex]

    return (
      <div className="bg-white rounded-lg shadow-md border-l-4 border-accent hover:shadow-lg transition-all duration-300 overflow-hidden group relative hover:-translate-y-1">
        {/* Property Image Carousel */}
        <div className="relative h-48 overflow-hidden bg-surface">
          <img
            src={currentImage}
            alt={property.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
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
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors touch-manipulation z-10"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  nextCardImage(property.id, images.length)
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
            onClick={() => handleOpenImageGallery(property.id, currentIndex)}
            className="absolute top-4 right-16 p-2 bg-black/50 hover:bg-black/70 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity touch-manipulation z-10"
          >
            <Maximize size={14} />
          </button>
          
          {/* Favorite Heart Button */}
          <button
            onClick={(e) => {
              e.stopPropagation()
              // Super Admins are read-only and cannot add favorites
              if (user?.role === 'super_admin') return
              toggleFavorite(property.id, user?.id)
            }}
            title={user?.role === 'super_admin' ? 'Read-only' : 'Toggle favorite'}
            className={`absolute top-4 right-4 p-2 rounded-full shadow-md transition-all duration-300 touch-manipulation z-10 ${
              isFavorite(property.id, user?.id) && user?.role !== 'super_admin'
                ? 'bg-red-500 text-white scale-110'
                : user?.role === 'super_admin'
                  ? 'bg-white text-gray-300 opacity-70 cursor-not-allowed'
                  : 'bg-white text-gray-400 hover:text-red-500 hover:scale-110'
            }`}
          >
            <Heart size={16} className={isFavorite(property.id, user?.id) ? 'fill-current' : ''} />
          </button>
          
          <div className="absolute top-4 left-4 z-10">
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              property.status === 'Sale'
                ? 'bg-green-500 text-white'
                : 'bg-blue-500 text-white'
            }`}>
              For {property.status}
            </span>
          </div>
          <div className="absolute bottom-4 left-4 z-10">
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-white text-text shadow-md">
              {property.type}
            </span>
          </div>
        </div>

      {/* Property Details */}
      <div className="p-6">
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-lg font-bold text-primary group-hover:text-accent transition-colors flex-1">
            {property.title}
          </h3>
          {user?.role === 'super_admin' && adminMap[property.addedBy] && (
            <button
              onClick={() => router.push(`/super-admin/admins?admin=${property.addedBy}`)}
              className="ml-2 px-2 py-1 text-xs bg-primary-50 text-primary rounded-lg hover:bg-primary-100 transition-colors flex items-center space-x-1 font-semibold"
              title={`Managed by ${adminMap[property.addedBy]}`}
            >
              <Users size={12} />
              <span>{adminMap[property.addedBy]}</span>
            </button>
          )}
        </div>

        <div className="flex items-center space-x-2 text-sm text-text-light mb-4">
          <MapPin size={14} />
          <span>{property.lat.toFixed(4)}, {property.lng.toFixed(4)}</span>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <DollarSign size={18} className="text-accent" />
            <div className="flex flex-col">
              <span className="text-2xl font-bold text-primary">
                ${property.price.toLocaleString()}
              </span>
              {property.status === 'Rent' && <span className="text-xs text-text-light">/month</span>}
            </div>
          </div>
          <span className="text-text-light font-semibold">{property.area}m²</span>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="text-center p-2.5 bg-surface rounded-lg border border-primary-100">
            <p className="text-xs text-text-light font-semibold">Rooms</p>
            <p className="font-bold text-primary text-lg">{property.rooms}</p>
          </div>
          <div className="text-center p-2.5 bg-surface rounded-lg border border-primary-100">
            <p className="text-xs text-text-light font-semibold">Bedrooms</p>
            <p className="font-bold text-primary text-lg">{property.bedrooms}</p>
          </div>
          <div className="text-center p-2.5 bg-surface rounded-lg border border-primary-100">
            <p className="text-xs text-text-light font-semibold">Bathrooms</p>
            <p className="font-bold text-primary text-lg">{property.bathrooms}</p>
          </div>
        </div>

        <div className="border-t border-primary-100 pt-4">
          <div className="flex items-center space-x-2 mb-2">
            <Phone size={14} className="text-accent" />
            <span className="text-sm font-semibold text-primary">{property.ownerName}</span>
          </div>
          <p className="text-sm text-text-light mb-3">{property.ownerPhone}</p>

          <div className="flex items-center justify-between text-xs text-text-light mb-4 pb-4 border-b border-primary-100">
            <span>Built: {property.yearBuilt}</span>
            <span>Floors: {property.floors}</span>
            <span className="font-semibold">{property.facing}</span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => handleViewOnMap(property)}
              className="flex-1 flex items-center justify-center space-x-2 py-2.5 px-3 bg-primary text-white rounded-lg hover:bg-primary-700 transition-all duration-300 font-semibold hover:shadow-md"
            >
              <Eye size={14} />
              <span>Map</span>
            </button>
            {user?.role !== 'super_admin' && property.addedBy === user?.id && (
              <button
                onClick={() => handleEditClick(property)}
                className="flex-1 flex items-center justify-center space-x-2 py-2.5 px-3 bg-accent text-primary rounded-lg hover:bg-accent-600 transition-all duration-300 font-semibold hover:shadow-md"
              >
                <Edit size={14} />
                <span>Edit</span>
              </button>
            )}
            {property.addedBy === user?.id && (
              <>
                <button
                  onClick={() => handleArchiveClick(property.id)}
                  className="p-2 bg-purple-600 text-white hover:bg-purple-700 rounded-xl transition-colors touch-manipulation"
                  title="Move to Archive"
                >
                  <Building size={14} />
                </button>
                <button
                  onClick={() => handleDeleteProperty(property.id)}
                  className="p-2 text-gray-500 hover:text-accent hover:bg-red-50 rounded-xl transition-colors"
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

  const PropertyListItem = ({ property }) => {
    const images = property.images || [property.image]
    const currentIndex = getCardImageIndex(property.id)
    const currentImage = images[currentIndex]

    return (
      <div className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 p-4 sm:p-6 relative">
        <div className="flex flex-col sm:flex-row sm:items-start space-y-4 sm:space-y-0 sm:space-x-4">
          {/* Property Image Carousel */}
          <div className="relative group flex-shrink-0">
            <img
              src={currentImage}
              alt={property.title}
              className="w-full sm:w-32 h-40 sm:h-32 rounded-xl object-cover cursor-pointer"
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
                  className="absolute left-1 top-1/2 -translate-y-1/2 p-1 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors touch-manipulation"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    nextCardImage(property.id, images.length)
                  }}
                  className="absolute right-1 top-1/2 -translate-y-1/2 p-1 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors touch-manipulation"
                >
                  <ChevronRight size={14} />
                </button>
                
                {/* Image Counter */}
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-black/60 text-white text-xs rounded-full">
                  {currentIndex + 1}/{images.length}
                </div>
              </>
            )}
            
            <button
              onClick={() => handleOpenImageGallery(property.id, currentIndex)}
              className="absolute top-2 right-2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity touch-manipulation"
            >
              <Maximize size={12} />
            </button>
          </div>

          {/* Property Details */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-2 space-y-2 sm:space-y-0">
              <h3 className="text-base sm:text-lg font-bold text-text truncate sm:mr-4">{property.title}</h3>
              <div className="flex items-center space-x-2 flex-shrink-0">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  property.status === 'Sale'
                    ? 'bg-green-500 text-white'
                    : 'bg-blue-500 text-white'
                }`}>
                  {property.status}
                </span>
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                  {property.type}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600 mb-2">
              <div className="flex items-center space-x-1">
                <MapPin size={12} />
                <span>{property.area}m²</span>
              </div>
              <div className="flex items-center space-x-1">
                <Home size={12} />
                <span>{property.rooms} rooms</span>
              </div>
              <div className="flex items-center space-x-1">
                <Calendar size={12} />
                <span>{property.yearBuilt}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <DollarSign size={16} className="text-primary" />
              <div className="flex flex-col">
                <span className="text-lg sm:text-xl font-bold text-primary">
                  ${property.price.toLocaleString()}
                  {property.status === 'Rent' && <span className="text-sm">/mo</span>}
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {/* Favorite Heart Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  // Super Admins are read-only and cannot add favorites
                  if (user?.role === 'super_admin') return
                  toggleFavorite(property.id, user?.id)
                }}
                title={user?.role === 'super_admin' ? 'Read-only' : 'Toggle favorite'}
                className={`p-2 rounded-xl transition-all duration-300 touch-manipulation ${
                  isFavorite(property.id, user?.id) && user?.role !== 'super_admin'
                    ? 'bg-red-50 text-red-500 scale-110'
                    : user?.role === 'super_admin'
                      ? 'text-gray-300 opacity-70 cursor-not-allowed'
                      : 'text-gray-400 hover:text-red-500 hover:bg-red-50 hover:scale-110'
                }`}
              >
                <Heart size={16} className={isFavorite(property.id, user?.id) && user?.role !== 'super_admin' ? 'fill-current' : ''} />
              </button>
              <button
                onClick={() => handleViewOnMap(property)}
                className="flex-1 sm:flex-none flex items-center justify-center space-x-1 py-2 px-3 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors touch-manipulation"
              >
                <Eye size={14} />
                <span>View</span>
              </button>
              {property.addedBy === user?.id && (
                <>
                  <button
                    onClick={() => handleArchiveClick(property.id)}
                    className="p-2 bg-purple-600 text-white hover:bg-purple-700 rounded-xl transition-colors touch-manipulation"
                    title="Move to Archive"
                  >
                    <Building size={14} />
                  </button>
                  <button
                    onClick={() => handleDeleteProperty(property.id)}
                    className="p-2 text-gray-500 hover:text-accent hover:bg-red-50 rounded-xl transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb / View Mode Indicator */}
      {user?.role === 'super_admin' && (
        <div className="flex items-center space-x-2 text-sm text-gray-600 px-2">
          <Globe size={14} className="text-blue-600" />
          <span className="font-medium text-blue-600">Global View</span>
          <span className="text-gray-400">(All Admin Listings)</span>
          <ChevronRightIcon size={14} className="text-gray-400" />
          <button
            onClick={() => router.push('/super-admin/admins')}
            className="text-blue-600 hover:text-blue-700 font-medium flex items-center space-x-1"
          >
            <Users size={14} />
            <span>Admin Management</span>
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-primary-800 via-primary-700 to-primary-900 rounded-lg shadow-lg p-8 text-white">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div>
            <h1 className="text-4xl font-bold font-heading">{t('listings.title')}</h1>
            <p className="text-primary-100 mt-2 text-lg">
              {user?.role === 'super_admin' 
                ? `All properties (${filteredProperties.length} of ${properties.length})`
                : `Your properties (${filteredProperties.length} of ${properties.length})`
              }
            </p>
          </div>
          <div className="flex items-center space-x-3">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-white/20 rounded-lg p-1 backdrop-blur-sm border border-white/30">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md transition-all ${
                  viewMode === 'grid' ? 'bg-white text-primary shadow-md' : 'text-white/70 hover:text-white'
                }`}
              >
                <Grid size={16} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md transition-all ${
                  viewMode === 'list' ? 'bg-white text-primary shadow-md' : 'text-white/70 hover:text-white'
                }`}
              >
                <List size={16} />
              </button>
            </div>

            {/* Add Property Button - Admins Only */}
            {user?.role === 'admin' && (
              <button
                onClick={() => router.push('/map')}
                className="flex items-center space-x-2 px-5 py-2.5 bg-accent text-primary rounded-lg hover:bg-accent-600 transition-all duration-300 font-semibold shadow-md hover:shadow-lg"
              >
                <Plus size={16} />
                <span>Add Property</span>
              </button>
            )}
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mt-6 space-y-4">
          <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-primary-200" size={16} />
              <input
                type="text"
                placeholder="Search properties, owners, or types..."
                className="w-full pl-10 pr-4 py-2.5 border border-white/30 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white/10 text-white placeholder-white/60 backdrop-blur-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Filter Toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center space-x-2 px-5 py-2.5 rounded-lg transition-all duration-300 font-semibold ${
                showFilters ? 'bg-white text-primary shadow-md' : 'bg-white/20 text-white hover:bg-white/30 border border-white/30 backdrop-blur-sm'
              }`}
            >
              <Filter size={16} />
              <span>Filters</span>
            </button>
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-white/20 rounded-lg backdrop-blur-sm border border-white/30">
              <div>
                <label className="block text-sm font-semibold text-white mb-2">Type</label>
                <select
                  className="w-full px-3 py-2.5 border border-white/30 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white/10 text-white backdrop-blur-sm"
                  value={filters.type}
                  onChange={(e) => setFilters({...filters, type: e.target.value})}
                >
                  <option value="all" >All Types</option>
                  <option value="House">House</option>
                  <option value="Villa">Villa</option>
                  <option value="Building">Building</option>
                  <option value="Land">Land</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-white mb-2">Status</label>
                <select
                  className="w-full px-3 py-2.5 border border-white/30 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white/10 text-white backdrop-blur-sm"
                  value={filters.status}
                  onChange={(e) => setFilters({...filters, status: e.target.value})}
                >
                  <option value="all">All Status</option>
                  <option value="Sale">For Sale</option>
                  <option value="Rent">For Rent</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-white mb-2">Price Range</label>
                <select
                  className="w-full px-3 py-2.5 border border-white/30 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white/10 text-white backdrop-blur-sm"
                  value={filters.priceRange}
                  onChange={(e) => setFilters({...filters, priceRange: e.target.value})}
                >
                  <option value="all">All Prices</option>
                  <option value="under-100k">Under $100K</option>
                  <option value="100k-300k">$100K - $300K</option>
                  <option value="300k-500k">$300K - $500K</option>
                  <option value="over-500k">Over $500K</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Properties */}
      {filteredProperties.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-8 sm:p-12 text-center">
          <Building className="mx-auto h-12 sm:h-16 w-12 sm:w-16 text-gray-400 mb-4" />
          <h3 className="text-lg sm:text-xl font-semibold text-text mb-2">
            {properties.length === 0 ? 'No properties yet' : 'No properties found'}
          </h3>
          <p className="text-gray-600 mb-6 text-sm sm:text-base">
            {properties.length === 0 
              ? 'Start by adding your first property on the map.'
              : 'Try adjusting your search or filter criteria.'
            }
          </p>
          <button
            onClick={() => router.push('/map')}
            className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors touch-manipulation"
          >
            <Plus className="inline w-4 h-4 mr-2" />
            Add Property
          </button>
        </div>
      ) : (
        <div className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6'
            : 'space-y-4'
        }>
          {filteredProperties.map(property => (
            viewMode === 'grid' ? (
              <PropertyCard key={property.id} property={property} />
            ) : (
              <PropertyListItem key={property.id} property={property} />
            )
          ))}
        </div>
      )}

      {/* Archive Property Modal */}
      {showArchiveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-2xl max-w-md w-full mx-4 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-text">Move to Archive</h2>
                <button
                  onClick={closeArchiveModal}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              
              <p className="text-gray-600 mb-4">
                Enter the new owner information for this sold property:
              </p>
              
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-text mb-2">
                    New Owner Name *
                  </label>
                  <input
                    type="text"
                    value={archiveData.ownerName}
                    onChange={(e) => setArchiveData({ ...archiveData, ownerName: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent touch-manipulation"
                    placeholder="Owner name"
                    autoFocus
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-text mb-2">
                    New Owner Phone *
                  </label>
                  <input
                    type="tel"
                    value={archiveData.ownerPhone}
                    onChange={(e) => setArchiveData({ ...archiveData, ownerPhone: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent touch-manipulation"
                    placeholder="+964 750 000 0000"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-text mb-2">
                    Final Sold Price ($) *
                  </label>
                  <input
                    type="number"
                    value={archiveData.soldPrice}
                    onChange={(e) => setArchiveData({ ...archiveData, soldPrice: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent touch-manipulation"
                    placeholder="250000"
                  />
                </div>
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={closeArchiveModal}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors touch-manipulation"
                >
                  Cancel
                </button>
                <button
                  onClick={handleArchiveSubmit}
                  disabled={!archiveData.ownerName || !archiveData.ownerPhone || !archiveData.soldPrice}
                  className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2 touch-manipulation"
                >
                  <Building size={16} />
                  <span>Archive</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Listing Modal */}
      {showEditModal && editProperty && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-2 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[95vh] overflow-y-auto">
            <div className="p-4 sm:p-6">
              <div className="flex items-center justify-between mb-4 sm:mb-6">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-text">Edit Listing</h2>
                  <p className="text-sm text-gray-500 mt-1">Update property details</p>
                </div>
                <button onClick={closeEditModal} className="p-2 hover:bg-gray-100 rounded-xl">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleEditSave} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-text mb-1">Title *</label>
                    <input type="text" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.title} onChange={(e) => setEditProperty({...editProperty, title: e.target.value})} />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">Price *</label>
                    <input type="number" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.price} onChange={(e) => setEditProperty({...editProperty, price: e.target.value})} />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">Area (m²) *</label>
                    <input type="number" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.area} onChange={(e) => setEditProperty({...editProperty, area: e.target.value})} />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">City</label>
                    <input type="text" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.city || ''} onChange={(e) => setEditProperty({...editProperty, city: e.target.value})} />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-text mb-1">Owner Name *</label>
                    <input type="text" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.ownerName || ''} onChange={(e) => setEditProperty({...editProperty, ownerName: e.target.value})} placeholder="Ahmad Hassan" />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-text mb-1">Owner Phone *</label>
                    <input type="tel" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.ownerPhone || ''} onChange={(e) => setEditProperty({...editProperty, ownerPhone: e.target.value})} placeholder="+964 750 123 4567" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">Type</label>
                    <select className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.type || 'House'} onChange={(e) => setEditProperty({...editProperty, type: e.target.value})}>
                      <option>House</option>
                      <option>Villa</option>
                      <option>Building</option>
                      <option>Land</option>
                      <option>Apartment</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">Status</label>
                    <select className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.status || 'Sale'} onChange={(e) => setEditProperty({...editProperty, status: e.target.value})}>
                      <option value="Sale">For Sale</option>
                      <option value="Rent">For Rent</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">Rooms</label>
                    <input type="number" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.rooms || 0} onChange={(e) => setEditProperty({...editProperty, rooms: e.target.value})} />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">Bedrooms</label>
                    <input type="number" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.bedrooms || 0} onChange={(e) => setEditProperty({...editProperty, bedrooms: e.target.value})} />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">Bathrooms</label>
                    <input type="number" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.bathrooms || 0} onChange={(e) => setEditProperty({...editProperty, bathrooms: e.target.value})} />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">Floors</label>
                    <input type="number" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.floors || 0} onChange={(e) => setEditProperty({...editProperty, floors: e.target.value})} />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">Year Built</label>
                    <input type="number" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.yearBuilt || ''} onChange={(e) => setEditProperty({...editProperty, yearBuilt: e.target.value})} />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">Facing</label>
                    <select className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.facing || 'North'} onChange={(e) => setEditProperty({...editProperty, facing: e.target.value})}>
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
                    <label className="block text-sm font-medium text-text mb-1">Area Number</label>
                    <input type="text" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.areaNumber || ''} onChange={(e) => setEditProperty({...editProperty, areaNumber: e.target.value})} />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">Latitude</label>
                    <input type="number" step="0.0001" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.lat || ''} onChange={(e) => setEditProperty({...editProperty, lat: parseFloat(e.target.value)})} />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">Longitude</label>
                    <input type="number" step="0.0001" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.lng || ''} onChange={(e) => setEditProperty({...editProperty, lng: parseFloat(e.target.value)})} />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-text mb-1">Description</label>
                    <textarea className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary" value={editProperty.description || ''} onChange={(e) => setEditProperty({...editProperty, description: e.target.value})} />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-text mb-2">Images (1-25)</label>
                    <input ref={editFileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleEditImageSelect} />
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => editFileInputRef.current?.click()} className="px-4 py-2 bg-primary text-white rounded-lg">Add Images</button>
                      <span className="text-sm text-gray-500">{editImages.length}/25 images selected</span>
                    </div>
                    {editImageError && <p className="text-red-500 text-sm mt-2">{editImageError}</p>}
                    {editImages.length > 0 && (
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        {editImages.map((img) => (
                          <div key={img} className="relative group aspect-square">
                            <img src={img} alt="img" className="w-full h-full object-cover rounded-lg" />
                            <button type="button" onClick={() => removeEditImage(img)} className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"> <X size={12} /> </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button type="button" onClick={closeEditModal} className="px-4 py-2 border rounded-xl">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-primary text-white rounded-xl">Save</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Image Gallery Modal */}
      {galleryView && (() => {
        const property = properties.find(p => p.id === galleryView.propertyId)
        const images = property?.images || [property?.image]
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