'use client'

import { useEffect, useState } from 'react'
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
  Globe
} from 'lucide-react'

export default function ListingsPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const { t } = useLanguageStore()
  const { getProperties, deleteProperty, toggleFavorite, isFavorite, archiveProperty } = usePropertyStore()
  const { getAdminById } = useAdminStore()
  const [properties, setProperties] = useState([])
  const [filteredProperties, setFilteredProperties] = useState([])
  const [viewMode, setViewMode] = useState('grid') // 'grid' or 'list'
  const [searchTerm, setSearchTerm] = useState('')
  const [zoomedImage, setZoomedImage] = useState(null)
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
      <div className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden group relative">
        {/* Property Image Carousel */}
        <div className="relative h-48 overflow-hidden">
          <img
            src={currentImage}
            alt={property.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
            onClick={() => setZoomedImage(currentImage)}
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
            onClick={() => setZoomedImage(currentImage)}
            className="absolute top-4 right-16 p-2 bg-black/50 hover:bg-black/70 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity touch-manipulation z-10"
          >
            <Maximize size={14} />
          </button>
          
          {/* Favorite Heart Button */}
          <button
            onClick={(e) => {
              e.stopPropagation()
              toggleFavorite(property.id, user?.id)
            }}
            className={`absolute top-4 right-4 p-2 rounded-full shadow-md transition-all duration-300 touch-manipulation z-10 ${
              isFavorite(property.id, user?.id)
                ? 'bg-red-500 text-white scale-110'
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
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-lg font-bold text-text group-hover:text-primary transition-colors flex-1">
            {property.title}
          </h3>
          {user?.role === 'super_admin' && adminMap[property.addedBy] && (
            <button
              onClick={() => router.push(`/super-admin/admins?admin=${property.addedBy}`)}
              className="ml-2 px-2 py-1 text-xs bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors flex items-center space-x-1"
              title={`Managed by ${adminMap[property.addedBy]}`}
            >
              <Users size={12} />
              <span>{adminMap[property.addedBy]}</span>
            </button>
          )}
        </div>

        <div className="flex items-center space-x-2 text-sm text-gray-600 mb-4">
          <MapPin size={14} />
          <span>Lat: {property.lat.toFixed(4)}, Lng: {property.lng.toFixed(4)}</span>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <DollarSign size={18} className="text-primary" />
            <div className="flex flex-col">
              <span className="text-xl font-bold text-primary">
                ${property.price.toLocaleString()}
                {property.status === 'Rent' && <span className="text-sm">/month</span>}
              </span>
            </div>
          </div>
          <span className="text-gray-600">{property.area}m²</span>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="text-center p-2 bg-gray-50 rounded-xl">
            <p className="text-xs text-gray-500">Rooms</p>
            <p className="font-semibold text-text">{property.rooms}</p>
          </div>
          <div className="text-center p-2 bg-gray-50 rounded-xl">
            <p className="text-xs text-gray-500">Bedrooms</p>
            <p className="font-semibold text-text">{property.bedrooms}</p>
          </div>
          <div className="text-center p-2 bg-gray-50 rounded-xl">
            <p className="text-xs text-gray-500">Bathrooms</p>
            <p className="font-semibold text-text">{property.bathrooms}</p>
          </div>
        </div>

        <div className="border-t pt-4">
          <div className="flex items-center space-x-2 mb-2">
            <Phone size={14} className="text-gray-500" />
            <span className="text-sm font-medium text-text">{property.ownerName}</span>
          </div>
          <p className="text-sm text-gray-600 mb-3">{property.ownerPhone}</p>

          <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
            <span>Built: {property.yearBuilt}</span>
            <span>Floors: {property.floors}</span>
            <span>{property.facing} facing</span>
          </div>

          <div className="flex space-x-2">
            <button
              onClick={() => handleViewOnMap(property)}
              className="flex-1 flex items-center justify-center space-x-2 py-2 px-3 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors"
            >
              <Eye size={14} />
              <span>View on Map</span>
            </button>
            {(user?.role === 'super_admin' || property.addedBy === user?.id) && (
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
              onClick={() => setZoomedImage(currentImage)}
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
              onClick={() => setZoomedImage(currentImage)}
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
                  toggleFavorite(property.id, user?.id)
                }}
                className={`p-2 rounded-xl transition-all duration-300 touch-manipulation ${
                  isFavorite(property.id, user?.id)
                    ? 'bg-red-50 text-red-500 scale-110'
                    : 'text-gray-400 hover:text-red-500 hover:bg-red-50 hover:scale-110'
                }`}
              >
                <Heart size={16} className={isFavorite(property.id, user?.id) ? 'fill-current' : ''} />
              </button>
              <button
                onClick={() => handleViewOnMap(property)}
                className="flex-1 sm:flex-none flex items-center justify-center space-x-1 py-2 px-3 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors touch-manipulation"
              >
                <Eye size={14} />
                <span>View</span>
              </button>
              {(user?.role === 'super_admin' || property.addedBy === user?.id) && (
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
                    className="p-2 text-gray-500 hover:text-accent hover:bg-red-50 rounded-xl transition-colors touch-manipulation"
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
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div>
            <h1 className="text-2xl font-bold text-text mb-2">{t('listings.title')}</h1>
            <p className="text-gray-600">
              {user?.role === 'super_admin' 
                ? `All properties (${filteredProperties.length} of ${properties.length})`
                : `Your properties (${filteredProperties.length} of ${properties.length})`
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

            {/* Add Property Button */}
            <button
              onClick={() => router.push('/map')}
              className="flex items-center space-x-2 px-4 py-2 bg-accent text-white rounded-xl hover:bg-accent-600 transition-colors"
            >
              <Plus size={16} />
              <span>Add Property</span>
            </button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mt-6 space-y-4">
          <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search properties, owners, or types..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Filter Toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center space-x-2 px-4 py-2 border rounded-xl transition-colors ${
                showFilters ? 'bg-primary text-white' : 'border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Filter size={16} />
              <span>Filters</span>
            </button>
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-xl">
              <div>
                <label className="block text-sm font-medium text-text mb-1">Type</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
                  value={filters.type}
                  onChange={(e) => setFilters({...filters, type: e.target.value})}
                >
                  <option value="all">All Types</option>
                  <option value="House">House</option>
                  <option value="Villa">Villa</option>
                  <option value="Building">Building</option>
                  <option value="Land">Land</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">Status</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
                  value={filters.status}
                  onChange={(e) => setFilters({...filters, status: e.target.value})}
                >
                  <option value="all">All Status</option>
                  <option value="Sale">For Sale</option>
                  <option value="Rent">For Rent</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">Price Range</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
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

      {/* Image Zoom Modal */}
      {zoomedImage && (
        <div 
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-[9999] p-4"
          onClick={() => setZoomedImage(null)}
        >
          <button
            onClick={() => setZoomedImage(null)}
            className="absolute top-4 right-4 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors touch-manipulation"
          >
            <X size={24} />
          </button>
          <img
            src={zoomedImage}
            alt="Property"
            className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white/70 text-sm">
            Tap outside or X to close
          </div>
        </div>
      )}
    </div>
  )
}
