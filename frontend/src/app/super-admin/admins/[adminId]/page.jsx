'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import { useAuthStore } from '../../../../lib/auth'
import { useAdminStore, usePropertyStore, useLanguageStore, useContractStore } from '../../../../lib/data'
import {
  Layers,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  MapPin,
  Bed,
  Bath,
  Square,
  Map,
  User,
  ShoppingBag,
  TrendingUp,
  Phone,
  Clock,
  ChevronDown,
  ChevronUp,
  Building,
  ArrowLeft,
  Edit2,
  Archive,
  Heart,
  FileText,
  X,
  Layout,
  Shield,
  Globe,
  Building2,
  Eye,
  DollarSign,
  ArrowRight,
  Calendar,
  List,
  Trash2,
  Upload,
  Image as ImageIcon
} from 'lucide-react'
import { apiClient } from '../../../../lib/api'
import Pagination from '../../../../components/Pagination'

// Dynamically import map components to avoid SSR issues
const MapContainer = dynamic(
  () => import('react-leaflet').then(mod => mod.MapContainer),
  { ssr: false }
)
const TileLayer = dynamic(
  () => import('react-leaflet').then(mod => mod.TileLayer),
  { ssr: false }
)
const Marker = dynamic(
  () => import('react-leaflet').then(mod => mod.Marker),
  { ssr: false }
)
const Popup = dynamic(
  () => import('react-leaflet').then(mod => mod.Popup),
  { ssr: false }
)

export default function AdminProfilePage() {
  const router = useRouter()
  const params = useParams()
  const adminId = parseInt(params.adminId)

  const { user } = useAuthStore()
  const { getAdminById, fetchAdmins, updateAdminPermissions, updateAdmin } = useAdminStore()
  const { getProperties, getArchivedProperties, getArchiveHistory, isFavorite, getFavoriteProperties, fetchProperties, fetchArchivedProperties } = usePropertyStore()
  const { fetchContracts } = useContractStore()
  const { t } = useLanguageStore()

  const [admin, setAdmin] = useState(null)
  const [activeTab, setActiveTab] = useState('listings')
  const [listings, setListings] = useState([])
  const [archived, setArchived] = useState([])
  const [favorites, setFavorites] = useState([])
  const [adminContracts, setAdminContracts] = useState([])
  const [mapMarkers, setMapMarkers] = useState([])

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 9
  const [expandedArchive, setExpandedArchive] = useState(null)
  const [loading, setLoading] = useState(true)
  const [dataReady, setDataReady] = useState(false)
  const [viewMode, setViewMode] = useState('grid')
  const [isClient, setIsClient] = useState(false)
  const [selectedPropertyId, setSelectedPropertyId] = useState(null)
  const [galleryView, setGalleryView] = useState(null)
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [showEditPermissions, setShowEditPermissions] = useState(false)
  const [editPermissions, setEditPermissions] = useState(null)
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    office_name: '',
    phone_1: '',
    phone_2: '',
    manager_name: '',
    address: '',
    office_logo: ''
  })
  const [editLogoPreview, setEditLogoPreview] = useState('')
  const [isUploadingEditLogo, setIsUploadingEditLogo] = useState(false)
  const [permissionsSaving, setPermissionsSaving] = useState(false)
  const mapRef = useRef(null)
  const markersRef = useRef({})
  const popupRefs = useRef({})

  // Handler to zoom to a property on the internal map tab
  const handleZoomToProperty = (propertyId, property) => {
    if (!property) {
      console.warn(`Property ${propertyId} not found`)
      return
    }

    setSelectedPropertyId(propertyId)
    setActiveTab('map')

    // Delay to ensure tab switch and map render
    setTimeout(() => {
      try {
        if (mapRef.current) {
          // Zoom to property location with smooth animation (1.5 seconds)
          mapRef.current.flyTo([property.lat, property.lng], 17, {
            duration: 1.5,
            animate: true
          })

          // Attempt to open popup after flyTo animation completes + extra buffer
          // flyTo takes 1.5 seconds, add 500ms buffer for marker to be fully rendered
          if (markersRef.current[propertyId]) {
            setTimeout(() => {
              try {
                if (markersRef.current[propertyId] && typeof markersRef.current[propertyId].openPopup === 'function') {
                  markersRef.current[propertyId].openPopup()
                }
              } catch (e) {
                console.warn('Could not open popup:', e)
              }
            }, 2000)
          }
        }
      } catch (error) {
        console.warn('Error zooming to property:', error)
        // Fallback: try setView instead of flyTo
        if (mapRef.current && mapRef.current.setView) {
          mapRef.current.setView([property.lat, property.lng], 17)
        }
      }
    }, 300)
  }

  const handleOpenImageGallery = (propertyId, imageIndex = 0) => {
    setGalleryView({ propertyId, imageIndex })
  }

  const handlePreviousImage = () => {
    if (!galleryView) return
    const property = [...listings, ...archived.map(a => a.propertyData)].find(p => p.id === galleryView.propertyId)
    if (!property) return
    const images = property.images || [property.image]
    const newIndex = (galleryView.imageIndex - 1 + images.length) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const handleNextImage = () => {
    if (!galleryView) return
    const property = [...listings, ...archived.map(a => a.propertyData)].find(p => p.id === galleryView.propertyId)
    if (!property) return
    const images = property.images || [property.image]
    const newIndex = (galleryView.imageIndex + 1) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const closeGallery = () => {
    setGalleryView(null)
  }

  const handleEditPermissions = () => {
    setEditPermissions(JSON.parse(JSON.stringify(admin.permissions || {
      pages: { dashboard: true, listings: true, map: true, contracts: true, archive: true, clients: true, favorites: true },
      actions: { create_listings: true, edit_listings: true, delete_listings: false, create_contracts: true, edit_contracts: true, delete_contracts: true, restore_listings: true, view_only: false },
      systemLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true },
      contractLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true }
    })))
    setEditForm({
      name: admin.name || '',
      email: admin.email || '',
      office_name: admin.office_name || '',
      phone_1: admin.phone_1 || '',
      phone_2: admin.phone_2 || '',
      manager_name: admin.manager_name || '',
      address: admin.address || '',
      office_logo: admin.office_logo || ''
    })
    setEditLogoPreview(admin.office_logo || '')
    setShowEditPermissions(true)
  }

  const toggleEditPermission = (category, key) => {
    setEditPermissions(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: !prev[category][key]
      }
    }))
  }

  const handleSavePermissions = async () => {
    setPermissionsSaving(true)
    try {
      await updateAdmin(admin.id, {
        ...editForm,
        permissions: editPermissions
      })
      await fetchAdmins() // Refresh the store
      const updatedAdmin = getAdminById(adminId)
      if (updatedAdmin) setAdmin(updatedAdmin)
      setShowEditPermissions(false)
      alert('Admin account updated successfully')
    } catch (err) {
      console.error('Failed to update admin:', err)
      alert('Failed to update admin account. Please try again.')
    } finally {
      setPermissionsSaving(false)
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '-'
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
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

  useEffect(() => {
    setIsClient(true)

    // Handle tab switching from URL params
    const tab = new URLSearchParams(window.location.search).get('tab')
    if (tab) {
      setActiveTab(tab)
    }
  }, [])

  // Reset page when tab changes
  useEffect(() => {
    setCurrentPage(1)
  }, [activeTab])

  // Fetch all data on mount to ensure stores are populated
  useEffect(() => {
    if (user && user.role === 'super_admin') {
      Promise.all([
        fetchAdmins(),
        fetchProperties(),
        fetchArchivedProperties(),
        fetchContracts()
      ]).then(() => setDataReady(true))
    }
  }, [user, fetchAdmins, fetchProperties, fetchArchivedProperties, fetchContracts])

  useEffect(() => {
    // Check if super admin
    if (!user) {
      router.push('/login')
      return
    }

    if (user.role !== 'super_admin') {
      router.push('/dashboard')
      return
    }

    if (!dataReady) return

    const adminData = getAdminById(adminId)
    if (!adminData) {
      router.push('/super-admin/admins')
      return
    }

    setAdmin(adminData)

    const state = usePropertyStore.getState()
    const allSystemProperties = state.properties || []
    const allArchivedProperties = state.archivedProperties || []

    // Convert archived properties to the same format as getArchivedProperties
    const allSystemArchived = allArchivedProperties.map(p => ({
      propertyId: p.id,
      propertyData: p,
      ownerHistory: (p.salesHistory || []).map(sale => ({
        ownerName: sale.owner_name,
        ownerPhone: sale.owner_phone,
        soldPrice: sale.sold_price,
        soldDate: sale.sold_date
      })),
      restored: false
    }))

    // 1. Strictly isolate properties added by this specific admin
    //    Exclude archived/rented items and child apartments (they are nested inside buildings)
    const adminProperties = allSystemProperties.filter(p =>
      String(p.addedBy) === String(adminData.id) &&
      p.listingStatus !== 'archived' &&
      p.listingStatus !== 'rented' &&
      !p.parent_listing_id
    )
    setListings(adminProperties)

    // 2. Strictly isolate archived properties for this specific admin
    const archivedProps = allSystemArchived.filter(item =>
      String(item.propertyData.addedBy) === String(adminData.id) && !item.restored
    )
    setArchived(archivedProps)

    // 3. Map markers only for properties this admin added
    const markers = adminProperties.map(p => ({
      id: p.id,
      title: p.title,
      lat: p.lat,
      lng: p.lng,
      city: p.city,
      price: p.price,
      type: p.type,
      status: p.status,
      area: p.area,
      beds: p.bedrooms,
      baths: p.bathrooms,
      ownerName: p.ownerName,
      ownerPhone: p.ownerPhone
    }))
    setMapMarkers(markers)

    // 4. Favorites (An admin can favorite ANY property in the system, so check against allSystemProperties + archived)
    const allPropertiesIncludingArchived = [...allSystemProperties, ...allArchivedProperties]
    const favsList = getFavoriteProperties(adminData.id, allPropertiesIncludingArchived)
    setFavorites(favsList)

    // 5. Contracts isolated to this specific admin
    const globalContracts = useContractStore.getState().contracts || []
    const isolatedContracts = globalContracts.filter(c => String(c.createdBy) === String(adminData.id))
    setAdminContracts(isolatedContracts)

    setLoading(false)
  }, [user, adminId, getAdminById, getProperties, getArchivedProperties, getFavoriteProperties, router, dataReady])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!admin) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <AlertCircle size={48} className="mx-auto text-gray-400 mb-4" />
        <h3 className="text-xl font-semibold text-text mb-2">Admin Not Found</h3>
        <p className="text-gray-600">The admin profile could not be loaded.</p>
      </div>
    )
  }

  const PropertyCard = ({ property }) => {
    const images = property.images || [property.image]
    const currentIndex = getCardImageIndex(property.id)
    const currentImage = images[currentIndex]
    // Super Admins don't have their own favorites in the user context, but let's just make it uncolored.
    const favorited = false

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
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1 z-10">
                {images.slice(0, 5).map((_, idx) => (
                  <span key={idx} className={`w-1.5 h-1.5 rounded-full transition-colors ${idx === currentIndex ? 'bg-white' : 'bg-white/50'}`} />
                ))}
                {images.length > 5 && <span className="text-white text-xs ml-1">+{images.length - 5}</span>}
              </div>
            </>
          )}

          {/* Top Actions */}
          <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
            <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${property.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'
              }`}>
              {property.status === 'Sale' ? 'For Sale' : 'For Rent'}
            </span>
          </div>

          {/* Expand Button */}
          <button
            onClick={() => handleOpenImageGallery(property.id, currentIndex)}
            className="absolute bottom-3 right-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity z-10"
          >
            <Maximize2 size={14} className="text-gray-700" />
          </button>
        </div>

        {/* Content Section */}
        <div className="p-4 flex flex-col min-h-[170px]">
          {/* Price & Type */}
          <div className="flex items-baseline justify-between mb-2">
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-bold text-gray-900">${property.price?.toLocaleString()}</span>
              {property.status === 'Rent' && <span className="text-sm text-gray-500">/mo</span>}
            </div>
            <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{property.type}</span>
          </div>

          {/* Title */}
          <h3 className="font-semibold text-gray-900 mb-2 line-clamp-1">{property.title}</h3>

          {/* Location */}
          <div className="flex items-center text-sm text-gray-500 mb-3">
            <MapPin size={14} className="mr-1 flex-shrink-0" />
            <span className="truncate">{property.city || `${property.lat?.toFixed(4)}, ${property.lng?.toFixed(4)}`}</span>
          </div>

          {/* Quick Stats */}
          <div className="flex items-center gap-4 text-sm text-gray-600 mb-4 pb-4 border-b border-gray-100 mt-auto">
            <div className="flex items-center gap-1">
              <Bed size={14} className="text-gray-400" />
              <span>{property.bedrooms}</span>
            </div>
            <div className="flex items-center gap-1">
              <Bath size={14} className="text-gray-400" />
              <span>{property.bathrooms}</span>
            </div>
            <div className="flex items-center gap-1">
              <Square size={14} className="text-gray-400" />
              <span>{property.area}m²</span>
            </div>
          </div>

          {/* Owner & Actions */}
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{property.ownerName}</p>
              <p className="text-xs text-gray-500">{property.ownerPhone}</p>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => handleZoomToProperty(property.id, property)}
                className="p-2 text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-colors"
                title="View on Map Tab"
              >
                <Map size={18} />
              </button>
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
      <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-4 flex flex-col sm:flex-row gap-4">
        {/* Image Section */}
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
                className="absolute left-1 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-white/90 rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextCardImage(property.id, images.length) }}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-white/90 rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
              >
                <ChevronRight size={14} />
              </button>
              <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-xs bg-black/60 text-white px-2 py-0.5 rounded-full z-10">
                {currentIndex + 1}/{images.length}
              </span>
            </>
          )}
        </div>

        {/* Content Section */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex justify-between items-start mb-1">
            <h3 className="font-bold text-gray-900 truncate">{property.title}</h3>
            <span className="text-xl font-bold text-gray-900">${property.price?.toLocaleString()}</span>
          </div>

          <div className="flex items-center text-sm text-gray-500 mb-2">
            <MapPin size={14} className="mr-1 flex-shrink-0" />
            <span className="truncate">{property.city}</span>
          </div>

          <div className="flex items-center gap-4 text-sm text-gray-600 mb-3 pb-3 border-b border-gray-100">
            <div className="flex items-center gap-1">
              <Bed size={14} className="text-gray-400" />
              <span>{property.bedrooms}</span>
            </div>
            <div className="flex items-center gap-1">
              <Bath size={14} className="text-gray-400" />
              <span>{property.bathrooms}</span>
            </div>
            <div className="flex items-center gap-1">
              <Square size={14} className="text-gray-400" />
              <span>{property.area}m²</span>
            </div>
          </div>

          <div className="flex items-center justify-between mt-auto">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                <User size={14} className="text-gray-400" />
              </div>
              <div className="text-xs">
                <p className="font-medium text-gray-900">{property.ownerName}</p>
                <p className="text-gray-500">{property.ownerPhone}</p>
              </div>
            </div>

            <button
              onClick={() => handleZoomToProperty(property.id, property)}
              className="p-2 text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Map size={18} />
            </button>
          </div>
        </div>
      </div>
    )
  }

  const ArchivedPropertyCard = ({ item }) => {
    const propData = item.propertyData
    const images = propData.images || [propData.image]
    const currentIndex = getCardImageIndex(propData.id)
    const currentImage = images[currentIndex]
    const ownerHistory = item.ownerHistory || []
    const latestSale = ownerHistory[ownerHistory.length - 1]
    const isExpanded = expandedArchive === propData.id

    return (
      <div className="bg-white rounded-2xl shadow-sm flex flex-col hover:shadow-lg transition-all duration-300 overflow-hidden group h-full">
        {/* Image */}
        <div className="relative h-48 flex-shrink-0 overflow-hidden bg-gray-100">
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
            <Maximize2 size={14} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col flex-1">
          {/* Title & Type */}
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-lg font-bold text-gray-900 line-clamp-1 flex-1">{propData.title}</h3>
            <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded ml-2">{propData.type}</span>
          </div>

          {/* Location */}
          <div className="flex items-center text-sm text-gray-500 mb-4">
            <MapPin size={14} className="mr-1" />
            <span className="truncate">{propData.city}</span>
          </div>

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

          <div className="mt-auto space-y-3">
            {/* Owner History Toggle */}
            {ownerHistory.length > 1 && (
              <button
                onClick={() => setExpandedArchive(isExpanded ? null : propData.id)}
                className="w-full flex items-center justify-between py-2 px-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors text-sm"
              >
                <span className="font-medium text-gray-700 flex items-center gap-2">
                  <Clock size={14} />
                  Sale History ({ownerHistory.length})
                </span>
                {isExpanded ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
              </button>
            )}

            {/* History List */}
            {isExpanded && (
              <div className="space-y-3 pt-2 animate-in fade-in slide-in-from-top-2 duration-300">
                {ownerHistory.slice(0, -1).reverse().map((record, idx) => (
                  <div key={idx} className="relative pl-4 border-l-2 border-gray-100 flex flex-col gap-1">
                    <div className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full bg-gray-300" />
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-gray-900 font-mono">${parseFloat(record.soldPrice).toLocaleString()}</span>
                      <span className="text-[10px] text-gray-400 uppercase font-medium">{formatDate(record.soldDate)}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-gray-500">
                      <span className="truncate max-w-[120px]">{record.ownerName}</span>
                      <span className="font-mono">{record.ownerPhone}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb / View Mode Indicator */}
      <div className="flex items-center space-x-2 text-sm text-gray-600 px-2">
        <span className="font-medium text-orange-600">Single Admin View</span>
        <span className="text-gray-400">(Monitoring Mode)</span>
        <span className="text-gray-400 ml-auto">
          {admin?.name}
        </span>
      </div>

      {/* Header with Back Button */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <button
          onClick={() => router.push('/super-admin/admins')}
          className="flex items-center space-x-2 text-primary hover:text-primary-600 mb-4"
        >
          <ArrowLeft size={18} />
          <span>Back to Admins List</span>
        </button>

        <div className="flex items-start justify-between">
          <div className="flex gap-6">
            {admin.office_logo ? (
              <div className="w-24 h-24 rounded-2xl overflow-hidden border border-gray-100 flex-shrink-0 bg-gray-50 flex items-center justify-center">
                <img src={admin.office_logo} alt="Office Logo" className="max-w-full max-h-full object-contain" />
              </div>
            ) : (
              <div className="w-24 h-24 rounded-2xl bg-gray-100 flex items-center justify-center flex-shrink-0">
                <Building size={40} className="text-gray-300" />
              </div>
            )}
            <div>
              <h1 className="text-3xl font-bold text-text mb-1">{admin.name}</h1>
              <p className="text-gray-600 mb-3">{admin.email}</p>

              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {admin.office_name && (
                  <p className="flex items-center space-x-2 text-primary font-semibold">
                    <Building size={16} />
                    <span>{admin.office_name}</span>
                  </p>
                )}
                {admin.phone_1 && (
                  <p className="flex items-center space-x-2 text-gray-600 text-sm">
                    <Phone size={14} />
                    <span>{admin.phone_1}</span>
                  </p>
                )}
                {admin.manager_name && (
                  <p className="flex items-center space-x-2 text-gray-600 text-sm">
                    <User size={14} />
                    <span>{admin.manager_name}</span>
                  </p>
                )}
              </div>

              {admin.address && (
                <p className="flex items-center space-x-2 text-gray-500 text-sm mt-3">
                  <MapPin size={14} />
                  <span>{admin.address}</span>
                </p>
              )}

              <p className="text-xs text-gray-400 mt-3">
                Joined {new Date(admin.dateJoined).toLocaleDateString()}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-3 items-end">
            <span className={`px-4 py-2 rounded-full text-sm font-semibold ${admin.status === 'active'
              ? 'bg-green-100 text-green-700'
              : 'bg-gray-100 text-gray-600'
              }`}>
              {admin.status === 'active' ? 'Active' : 'Inactive'}
            </span>
            {admin.role !== 'super_admin' && (
              <button
                onClick={handleEditPermissions}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition-colors"
              >
                <Edit2 size={16} />
                Edit Account & Permissions
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
          <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-xl mx-auto mb-3">
            <Building size={24} className="text-blue-600" />
          </div>
          <p className="text-gray-600 text-sm mb-2">Active Listings</p>
          <p className="text-3xl font-bold text-blue-600">{listings.length}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
          <div className="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-xl mx-auto mb-3">
            <Archive size={24} className="text-purple-600" />
          </div>
          <p className="text-gray-600 text-sm mb-2">Archived</p>
          <p className="text-3xl font-bold text-purple-600">{archived.length}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
          <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-xl mx-auto mb-3">
            <Heart size={24} className="text-red-600" />
          </div>
          <p className="text-gray-600 text-sm mb-2">Favorites</p>
          <p className="text-3xl font-bold text-red-600">{favorites.length}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
          <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-xl mx-auto mb-3">
            <Map size={24} className="text-green-600" />
          </div>
          <p className="text-gray-600 text-sm mb-2">Map Markers</p>
          <p className="text-3xl font-bold text-green-600">{mapMarkers.length}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
          <div className="flex items-center justify-center w-12 h-12 bg-indigo-100 rounded-xl mx-auto mb-3">
            <FileText size={24} className="text-indigo-600" />
          </div>
          <p className="text-gray-600 text-sm mb-2">Contracts Issued</p>
          <p className="text-3xl font-bold text-indigo-600">{adminContracts.length}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-lg">
        {/* Tab Headers */}
        <div className="flex border-b overflow-x-auto">
          {[
            { id: 'listings', label: 'Listings', icon: Building },
            { id: 'favorites', label: 'Favorites', icon: Heart },
            { id: 'archived', label: 'Archived', icon: Archive },
            { id: 'map', label: 'Map Markers', icon: Map },
            { id: 'contracts', label: 'Contracts', icon: FileText }
          ].map(tab => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-6 py-4 border-b-2 transition-colors whitespace-nowrap ${activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
              >
                <Icon size={18} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* Listings Tab */}
          {activeTab === 'listings' && (
            <div className="space-y-6">
              {listings.length === 0 ? (
                <div className="text-center py-12">
                  <Building size={48} className="mx-auto text-gray-400 mb-3" />
                  <p className="text-gray-600">No active listings</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-sm text-gray-600">
                      Showing {listings.length} active listing{listings.length !== 1 ? 's' : ''}
                    </p>
                    <div className="flex items-center bg-gray-100 rounded-xl p-1">
                      <button
                        onClick={() => setViewMode('grid')}
                        className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-white shadow-sm text-primary' : 'text-gray-500'
                          }`}
                      >
                        <Grid size={16} />
                      </button>
                      <button
                        onClick={() => setViewMode('list')}
                        className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-primary' : 'text-gray-500'
                          }`}
                      >
                        <List size={16} />
                      </button>
                    </div>
                  </div>


                  {viewMode === 'grid' ? (
                    <div className="grid grid-cols-2 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
                      {listings.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map(property => (
                        <PropertyCard key={property.id} property={property} />
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {listings.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map(property => (
                        <PropertyListItem key={property.id} property={property} />
                      ))}
                    </div>
                  )}

                  {/* Bottom Pagination */}
                  <div className="mt-8">
                    <Pagination
                      currentPage={currentPage}
                      totalItems={listings.length}
                      itemsPerPage={itemsPerPage}
                      onPageChange={setCurrentPage}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Favorites Tab */}
          {activeTab === 'favorites' && (
            <div className="space-y-6">
              {favorites.length === 0 ? (
                <div className="text-center py-12">
                  <Heart size={48} className="mx-auto text-gray-400 mb-3" />
                  <p className="text-gray-600">No favorite listings</p>
                </div>
              ) : (
                <>
                  <p className="text-sm text-gray-600 mb-4">
                    {favorites.length} favorite listing{favorites.length !== 1 ? 's' : ''}
                  </p>


                  <div className="grid grid-cols-2 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
                    {favorites.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map(property => (
                      <PropertyCard key={property.id} property={property} />
                    ))}
                  </div>

                  {/* Bottom Pagination */}
                  <div className="mt-8">
                    <Pagination
                      currentPage={currentPage}
                      totalItems={favorites.length}
                      itemsPerPage={itemsPerPage}
                      onPageChange={setCurrentPage}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Contracts Tab */}
          {activeTab === 'contracts' && (
            <div className="space-y-6">
              {adminContracts.length === 0 ? (
                <div className="text-center py-12">
                  <FileText size={48} className="mx-auto text-gray-400 mb-3" />
                  <p className="text-gray-600">No contracts created</p>
                </div>
              ) : (
                <>
                  <p className="text-sm text-gray-600 mb-4">
                    {adminContracts.length} contract{adminContracts.length !== 1 ? 's' : ''} issued
                  </p>


                  <div className="grid grid-cols-2 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
                    {adminContracts.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map(contract => (
                      <div key={contract.id}
                        className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
                        {/* Card Header */}
                        <div className={`bg-gradient-to-r ${contract.status === 'hidden' ? 'from-gray-400 to-gray-600' : 'from-blue-500 to-indigo-600'} px-4 py-3 text-white flex items-center justify-between`}>
                          <div className="flex items-center gap-2">
                            <span className="font-bold">#{contract.contractNumber || contract.id}</span>
                            {contract.status === 'hidden' && (
                              <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-black uppercase tracking-tighter animate-pulse">
                                🚫 Hidden
                              </span>
                            )}
                          </div>
                          <span className="text-xs bg-white/20 px-2 py-1 rounded-full">
                            {new Date(contract.contractDate).toLocaleDateString()}
                          </span>
                        </div>

                        {/* Card Body */}
                        <div className="p-4 space-y-3">
                          {/* Seller */}
                          <div className="flex items-center gap-3">
                            <div
                              className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                              {(contract.sellerName || 'U')[0].toUpperCase()}
                            </div>
                            <div>
                              <div className="text-xs text-gray-500">Seller (فروشیار)</div>
                              <div className="font-semibold text-gray-900">{contract.sellerName || '-'}</div>
                            </div>
                          </div>

                          {/* Info Grid */}
                          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                            <div>
                              <div className="text-xs text-gray-500 flex items-center gap-1">
                                <Phone className="w-3 h-3" /> Phone
                              </div>
                              <div className="text-sm font-medium text-gray-700 font-mono">{contract.sellerPhone || '-'}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-gray-500 flex items-center gap-1">
                                <DollarSign className="w-3 h-3" /> Price
                              </div>
                              <div className="text-sm font-bold text-emerald-600">${parseFloat(contract.salePrice || 0).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          {/* Property */}
                          {(contract.propertyTitle || contract.propertyType) && (
                            <div className="bg-gray-50 rounded-lg px-3 py-2">
                              <div className="text-xs text-gray-500 flex items-center gap-1">
                                <Building2 className="w-3 h-3" /> Property
                              </div>
                              <div className="text-sm text-gray-700">{contract.propertyTitle || contract.propertyType}</div>
                            </div>
                          )}

                          {/* Step Status Badges for Cards */}
                          <div className="flex gap-2 pt-1">
                            {contract.financeContract || contract.type === 'financial_receipt' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-[10px] font-bold border border-emerald-200">
                                <span>✅</span> Completed
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-[10px] font-bold border border-amber-200">
                                <span>⚠️</span> Step 2 Pending
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Card Actions */}
                        <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
                          <button onClick={() => router.push(`/super-admin/admins/${adminId}/contracts/${contract.id}`)}
                            className="px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1"
                          >
                            <Eye className="w-4 h-4" /> View Full Contract
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Bottom Pagination */}
                  <div className="mt-8">
                    <Pagination
                      currentPage={currentPage}
                      totalItems={adminContracts.length}
                      itemsPerPage={itemsPerPage}
                      onPageChange={setCurrentPage}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Archived Tab */}
          {activeTab === 'archived' && (
            <div className="space-y-6">
              {archived.length === 0 ? (
                <div className="text-center py-12">
                  <Archive size={48} className="mx-auto text-gray-400 mb-3" />
                  <p className="text-gray-600">No archived listings</p>
                </div>
              ) : (
                <>
                  <p className="text-sm text-gray-600 mb-4">
                    {archived.length} archived listing{archived.length !== 1 ? 's' : ''}
                  </p>


                  <div className="grid grid-cols-2 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
                    {archived.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map(item => (
                      <ArchivedPropertyCard key={item.propertyId} item={item} />
                    ))}
                  </div>

                  {/* Bottom Pagination */}
                  <div className="mt-8">
                    <Pagination
                      currentPage={currentPage}
                      totalItems={archived.length}
                      itemsPerPage={itemsPerPage}
                      onPageChange={setCurrentPage}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Map Markers Tab */}
          {activeTab === 'map' && (
            <div className="space-y-6">
              {/* Back to Listings Button */}
              <button
                onClick={() => setActiveTab('listings')}
                className="flex items-center space-x-2 text-primary hover:text-primary-600 font-medium"
              >
                <ArrowLeft size={16} />
                <span>Back to Listings</span>
              </button>

              {mapMarkers.length === 0 ? (
                <div className="text-center py-12">
                  <Map size={48} className="mx-auto text-gray-400 mb-3" />
                  <p className="text-gray-600">No map markers</p>
                </div>
              ) : (
                <>
                  <p className="text-sm text-gray-600 mb-4">
                    {mapMarkers.length} location{mapMarkers.length !== 1 ? 's' : ''} on map
                  </p>

                  {/* Interactive Map */}
                  {isClient && (
                    <div
                      className="bg-gray-100 rounded-2xl overflow-hidden shadow-lg"
                      style={{ height: '500px' }}
                    >
                      <MapContainer
                        center={mapMarkers.length > 0 ? [mapMarkers[0].lat, mapMarkers[0].lng] : [36.8676, 43.0059]}
                        zoom={13}
                        className="h-full w-full"
                        zoomControl={true}
                        ref={mapRef}
                      >
                        <TileLayer
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        {mapMarkers.map(marker => {
                          let L
                          if (typeof window !== 'undefined') {
                            L = require('leaflet')
                          }

                          const isSelected = selectedPropertyId === marker.id

                          const highlightStyle = isSelected
                            ? 'transform: scale(1.15) translateY(-5px); filter: drop-shadow(0 0 10px rgba(59, 130, 246, 0.9));'
                            : 'filter: drop-shadow(0 3px 5px rgba(0, 0, 0, 0.3));'

                          const getMarkerColor = (status, isHighlighted) => {
                            if (isHighlighted) return '#3B82F6' // Bright Blue for active/highlighted
                            const s = (status || '').toLowerCase()
                            if (s.includes('sold') || s.includes('rented')) return '#B91C1C' // Dark Red for Sold
                            if (s.includes('pending') || s.includes('hold') || s.includes('offer')) return '#D97706' // Dark Orange for Pending
                            return '#1A2A4C' // Dark Navy Blue (System Primary) for Available / Sale / Rent
                          }

                          const getIconPath = (type) => {
                            const t = (type || '').toLowerCase()
                            if (t.includes('house') || t.includes('villa') || t.includes('home')) {
                              return '<path d="M24 16L18 11.5L12 16V23H16V19H20V23H24V16Z" fill="white" />'
                            }
                            if (t.includes('building') || t.includes('office') || t.includes('commercial')) {
                              return '<path d="M12 10V24H24V10H12ZM14 13H16V15H14V13ZM14 17H16V19H14V17ZM18 13H20V15H18V13ZM18 17H20V19H18V17Z" fill="white" />'
                            }
                            if (t.includes('apartment') || t.includes('flat')) {
                              return '<path d="M14 8V24H22V8H14ZM16 11H20V13H16V11ZM16 15H20V17H16V15ZM16 19H20V21H16V19Z" fill="white" />'
                            }
                            if (t.includes('land') || t.includes('lot') || t.includes('farm')) {
                              return '<path d="M18 10L13 16H16L14 21H22L20 16H23L18 10ZM17 21V24H19V21H17Z" fill="white" />'
                            }
                            return '<circle cx="18" cy="16" r="4" fill="white" />'
                          }

                          const baseColor = getMarkerColor(marker.status, isSelected)
                          const iconPath = getIconPath(marker.type)

                          const customMarkerHtml = `
                            <div style="transition: all 0.3s ease; transform-origin: bottom center; ${highlightStyle}">
                              <svg width="36" height="42" viewBox="0 0 36 42" fill="none" xmlns="http://www.w3.org/2000/svg" class="hover:scale-110 transition-transform cursor-pointer origin-bottom">
                                <defs>
                                  <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                                    <feDropShadow dx="0" dy="4" stdDeviation="3" flood-opacity="0.3"/>
                                  </filter>
                                </defs>
                                <path d="M18 0C8.06 0 0 8.06 0 18C0 30.5 16.5 41 17.2 41.5C17.43 41.67 17.72 41.77 18 41.77C18.28 41.77 18.57 41.67 18.8 41.5C19.5 41 36 30.5 36 18C36 8.06 27.94 0 18 0Z" 
                                      fill="${baseColor}" stroke="white" stroke-width="2.5" filter="${isSelected ? '' : 'url(#shadow)'}"/>
                                ${iconPath}
                              </svg>
                            </div>
                          `

                          const markerIcon = L?.divIcon({
                            className: 'bg-transparent border-0',
                            html: customMarkerHtml,
                            iconSize: [36, 42],
                            iconAnchor: [18, 42],
                            popupAnchor: [0, -42]
                          })

                          return (
                            <Marker
                              key={marker.id}
                              position={[marker.lat, marker.lng]}
                              icon={markerIcon}
                              eventHandlers={{
                                add: (event) => {
                                  markersRef.current[marker.id] = event.target
                                }
                              }}
                            >
                              <Popup className="custom-popup">
                                <div className="w-80 p-3">
                                  <h4 className="font-bold text-base text-text mb-2">{marker.title}</h4>

                                  {/* Owner Information */}
                                  <div className="mb-3 pb-3 border-b border-gray-200">
                                    <p className="text-xs text-gray-500 font-semibold mb-1">OWNER</p>
                                    <p className="text-sm font-semibold text-text">{marker.ownerName || 'N/A'}</p>
                                    <p className="text-sm text-gray-600 flex items-center space-x-1">
                                      <Phone size={12} />
                                      <span>{marker.ownerPhone || 'N/A'}</span>
                                    </p>
                                  </div>

                                  <div className="space-y-2 text-sm">
                                    <div className="flex items-center space-x-2">
                                      <span className="text-xs font-semibold px-2 py-1 rounded-full bg-blue-100 text-blue-700">
                                        {marker.type}
                                      </span>
                                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${marker.status === 'Sale'
                                        ? 'bg-green-100 text-green-700'
                                        : 'bg-blue-100 text-blue-700'
                                        }`}>
                                        {marker.status || 'N/A'}
                                      </span>
                                    </div>
                                    <div className="flex items-center space-x-2 text-gray-600">
                                      <MapPin size={14} />
                                      <span>{marker.city}</span>
                                    </div>
                                    <div className="flex items-center space-x-2 text-gray-600">
                                      <DollarSign size={14} />
                                      <span className="font-semibold text-primary">
                                        ${marker.price.toLocaleString()}
                                      </span>
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      <p>Area: {marker.area}m²</p>
                                      <p>Bedrooms: {marker.beds}, Bathrooms: {marker.baths}</p>
                                    </div>
                                    <div className="text-xs text-gray-500 font-mono bg-gray-100 p-2 rounded mt-2">
                                      Lat: {marker.lat.toFixed(4)}<br />
                                      Lng: {marker.lng.toFixed(4)}
                                    </div>
                                  </div>
                                </div>
                              </Popup>
                            </Marker>
                          )
                        })}
                      </MapContainer>
                    </div>
                  )}

                  {/* Marker List Below Map */}
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                    <h4 className="font-bold text-text mb-3">All Markers ({mapMarkers.length})</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-48 overflow-y-auto">
                      {mapMarkers.map(marker => (
                        <button
                          key={marker.id}
                          onClick={() => handleZoomToProperty(marker.id, listings.find(l => l.id === marker.id))}
                          className={`p-3 rounded-lg border-2 transition-all text-left hover:shadow-md ${selectedPropertyId === marker.id
                            ? 'border-primary bg-blue-50'
                            : 'border-gray-200 bg-white hover:bg-gray-50'
                            }`}
                        >
                          <div className="flex items-start justify-between mb-2">
                            <h5 className="font-semibold text-text text-sm truncate flex-1">{marker.title}</h5>
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 flex-shrink-0 ml-1">
                              {marker.type}
                            </span>
                          </div>

                          {/* Owner Info */}
                          <div className="mb-2 pb-2 border-b border-gray-200">
                            <p className="text-xs font-semibold text-gray-500">Owner</p>
                            <p className="text-xs font-semibold text-text">{marker.ownerName}</p>
                            <p className="text-xs text-gray-600 flex items-center space-x-1">
                              <Phone size={10} />
                              <span>{marker.ownerPhone}</span>
                            </p>
                          </div>

                          <div className="space-y-1 text-xs text-gray-600">
                            <div className="flex items-center space-x-1">
                              <MapPin size={12} />
                              <span>{marker.city}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <DollarSign size={12} />
                              <span className="font-semibold text-primary">
                                ${marker.price.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      {/* Owner History Modal */}
      {expandedArchive && (() => {
        const archivedItem = archived.find(a => a.propertyId === expandedArchive)
        if (!archivedItem) return null
        const propData = archivedItem.propertyData
        const ownerHistory = archivedItem.ownerHistory || []

        return (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[80] p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl max-h-[85vh] flex flex-col">
              <div className="flex items-center justify-between mb-4 flex-shrink-0">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" />
                  Sale History
                </h2>
                <button onClick={() => setExpandedArchive(null)} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
                  <X size={20} className="text-gray-500" />
                </button>
              </div>

              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 mb-4 flex-shrink-0">
                <h3 className="font-bold text-gray-900 line-clamp-1">{propData.title}</h3>
                <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                  <MapPin size={12} /> {propData.city}
                </p>
              </div>

              <div className="overflow-y-auto space-y-3 pr-2 flex-1 pb-2">
                {ownerHistory.slice().reverse().map((owner, idx) => (
                  <div key={idx} className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative overflow-hidden group">
                    {idx === 0 && (
                      <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500" />
                    )}
                    <div className={idx === 0 ? "pl-2" : ""}>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1 block">
                        {idx === 0 ? 'Current Owner' : 'Previous Owner'}
                      </span>
                      <span className="font-bold text-gray-900 block text-base">{owner.ownerName}</span>
                      <span className="text-sm text-gray-600 flex items-center gap-1.5 mt-1 font-medium">
                        <Phone size={12} className="text-primary" /> {owner.ownerPhone}
                      </span>
                    </div>
                    <div className="text-left sm:text-right mt-2 sm:mt-0 bg-gray-50/50 p-2 sm:p-0 rounded-lg sm:bg-transparent">
                      <p className="text-emerald-700 font-extrabold text-lg">${parseFloat(owner.soldPrice).toLocaleString()}</p>
                      <p className="text-xs text-gray-500 font-medium flex items-center sm:justify-end gap-1.5 mt-1">
                        <Calendar size={12} /> {formatDate(owner.soldDate)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-gray-100 mt-2 flex-shrink-0">
                <button onClick={() => setExpandedArchive(null)} className="w-full py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors">
                  Close History
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* Image Gallery Modal */}
      {galleryView && (() => {
        const property = [...listings, ...archived.map(a => a.propertyData)].find(p => p.id === galleryView.propertyId)
        const images = property?.images || [property?.image]
        const currentImage = images[galleryView.imageIndex]

        return (
          <div className="fixed inset-0 bg-black/95 flex items-center justify-center z-[99]" onClick={closeGallery}>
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

      {/* Edit Permissions Modal */}
      {showEditPermissions && editPermissions && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-6 z-10">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Editing: {admin.name}</h3>
                  <h2 className="text-xl font-bold text-gray-900">Edit Admin Account</h2>
                </div>
                <button
                  onClick={() => setShowEditPermissions(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
                  disabled={permissionsSaving}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-8 space-y-10">
              {/* Identity Section */}
              <div>
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-6 pb-2 border-b border-gray-100">1. Identity & Credentials</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">Full Name</label>
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none font-medium"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">Email Address</label>
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none font-medium"
                    />
                  </div>
                </div>
              </div>

              {/* Office Details Section */}
              <div>
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-6 pb-2 border-b border-gray-100">2. Office Information</h3>
                <div className="grid grid-cols-2 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
                  <div className="space-y-1 md:col-span-2 lg:col-span-1">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">ناڤێ نڤیسینگەهێ (Office Name)</label>
                    <input
                      type="text"
                      value={editForm.office_name}
                      onChange={(e) => setEditForm({ ...editForm, office_name: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none font-medium text-right"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">تەلەفۆن 1</label>
                    <input
                      type="text"
                      value={editForm.phone_1}
                      onChange={(e) => setEditForm({ ...editForm, phone_1: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none font-medium"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">تەلەفۆن 2</label>
                    <input
                      type="text"
                      value={editForm.phone_2}
                      onChange={(e) => setEditForm({ ...editForm, phone_2: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none font-medium"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">رێڤەبەر / نوێنەر</label>
                    <input
                      type="text"
                      value={editForm.manager_name}
                      onChange={(e) => setEditForm({ ...editForm, manager_name: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none font-medium text-right"
                    />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">ناڤونیشان (Address)</label>
                    <input
                      type="text"
                      value={editForm.address}
                      onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none font-medium text-right"
                    />
                  </div>

                  {/* Logo Edit */}
                  <div className="md:col-span-3 space-y-4">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1 block">Office Logo</label>
                    <div className="flex items-center gap-6 p-6 bg-gray-50 border border-dashed border-gray-300 rounded-2xl">
                      <div className="w-24 h-24 bg-white border border-gray-200 rounded-2xl flex items-center justify-center overflow-hidden flex-shrink-0 relative group shadow-sm">
                        {editLogoPreview ? (
                          <img src={editLogoPreview} alt="Logo" className="w-full h-full object-contain p-2" />
                        ) : (
                          <ImageIcon size={32} className="text-gray-300" />
                        )}
                        {editLogoPreview && (
                          <button
                            type="button"
                            onClick={() => { setEditLogoPreview(''); setEditForm({ ...editForm, office_logo: '' }) }}
                            className="absolute inset-0 bg-red-500/80 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                          >
                            <Trash2 size={20} />
                          </button>
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-800 mb-1">Company Branding</h4>
                        <p className="text-xs text-gray-500 mb-4">Upload a high-quality logo for contracts and reports.</p>
                        <label className="inline-flex items-center gap-2 px-6 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 cursor-pointer hover:bg-gray-100 transition-all shadow-sm">
                          <Upload size={16} />
                          {isUploadingEditLogo ? 'Uploading...' : 'Change Logo'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files[0]
                              if (!file) return
                              setIsUploadingEditLogo(true)
                              try {
                                const url = await apiClient.uploadImage(file)
                                setEditLogoPreview(url)
                                setEditForm({ ...editForm, office_logo: url })
                              } catch (err) {
                                alert('Upload failed: ' + err.message)
                              } finally {
                                setIsUploadingEditLogo(false)
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-6 pb-2 border-b border-gray-100">3. Access Control & Permissions</h3>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Page Access */}
                  <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                    <div className="flex items-center gap-2 mb-4 text-primary">
                      <Layout size={18} className="font-bold" />
                      <h4 className="font-bold">Page Access</h4>
                    </div>
                    <div className="space-y-3">
                      {Object.keys(editPermissions.pages).map(page => (
                        <label key={page} className="flex items-center group cursor-pointer">
                          <div className="relative">
                            <input
                              type="checkbox"
                              className="sr-only"
                              checked={editPermissions.pages[page]}
                              onChange={() => toggleEditPermission('pages', page)}
                            />
                            <div className={`w-10 h-5 rounded-full transition-colors ${editPermissions.pages[page] ? 'bg-primary' : 'bg-gray-300'}`} />
                            <div className={`absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${editPermissions.pages[page] ? 'translate-x-5' : 'translate-x-0'}`} />
                          </div>
                          <span className="ml-3 text-sm font-medium text-gray-700 capitalize group-hover:text-primary transition-colors">{page}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                    <div className="flex items-center gap-2 mb-4 text-emerald-600">
                      <Shield size={18} />
                      <h4 className="font-bold">Action Permissions</h4>
                    </div>
                    <div className="space-y-3">
                      {Object.keys(editPermissions.actions).map(action => (
                        <label key={action} className="flex items-center group cursor-pointer">
                          <div className="relative">
                            <input
                              type="checkbox"
                              className="sr-only"
                              checked={editPermissions.actions[action]}
                              onChange={() => toggleEditPermission('actions', action)}
                            />
                            <div className={`w-10 h-5 rounded-full transition-colors ${editPermissions.actions[action] ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                            <div className={`absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${editPermissions.actions[action] ? 'translate-x-5' : 'translate-x-0'}`} />
                          </div>
                          <span className="ml-3 text-sm font-medium text-gray-700 group-hover:text-emerald-600 transition-colors">
                            {action.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* System Language Settings */}
                  <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-3 mb-1 text-purple-600">
                      <div className="p-2 bg-purple-50 rounded-lg">
                        <Globe size={20} />
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900">System Interface</h4>
                        <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Dashboard languages</p>
                      </div>
                    </div>

                    <div className="mt-6">
                      <label className="block text-xs font-bold text-gray-400 mb-3 uppercase tracking-widest">Allowed Languages</label>
                      <div className="grid grid-cols-2 gap-3">
                        {Object.keys(editPermissions.systemLanguages).map(lang => (
                          <label key={lang} className="flex items-center p-3 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-purple-50 hover:border-purple-100 cursor-pointer transition-all group">
                            <div className="relative">
                              <input
                                type="checkbox"
                                className="sr-only"
                                checked={editPermissions.systemLanguages[lang]}
                                onChange={() => toggleEditPermission('systemLanguages', lang)}
                              />
                              <div className={`w-10 h-5 rounded-full transition-colors ${editPermissions.systemLanguages[lang] ? 'bg-purple-500' : 'bg-gray-300'}`} />
                              <div className={`absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${editPermissions.systemLanguages[lang] ? 'translate-x-5' : 'translate-x-0'}`} />
                            </div>
                            <span className="ml-3 text-sm font-bold text-gray-600 group-hover:text-purple-700 capitalize">{lang}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Contract Language Settings */}
                  <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm lg:col-span-2">
                    <div className="flex items-center gap-3 mb-1 text-emerald-600">
                      <div className="p-2 bg-emerald-50 rounded-lg">
                        <FileText size={20} />
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900">Contract Papers</h4>
                        <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Contract print languages</p>
                      </div>
                    </div>

                    <div className="mt-6">
                      <label className="block text-xs font-bold text-gray-400 mb-3 uppercase tracking-widest">Allowed Languages</label>
                      <div className="grid grid-cols-2 gap-3">
                        {Object.keys(editPermissions.contractLanguages).map(lang => (
                          <label key={lang} className="flex items-center p-3 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-emerald-50 hover:border-emerald-100 cursor-pointer transition-all group">
                            <div className="relative">
                              <input
                                type="checkbox"
                                className="sr-only"
                                checked={editPermissions.contractLanguages[lang]}
                                onChange={() => toggleEditPermission('contractLanguages', lang)}
                              />
                              <div className={`w-10 h-5 rounded-full transition-colors ${editPermissions.contractLanguages[lang] ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                              <div className={`absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${editPermissions.contractLanguages[lang] ? 'translate-x-5' : 'translate-x-0'}`} />
                            </div>
                            <span className="ml-3 text-sm font-bold text-gray-600 group-hover:text-emerald-700 capitalize">{lang}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-6 mt-6 border-t border-gray-200">
                  <button
                    onClick={() => setShowEditPermissions(false)}
                    className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
                    disabled={permissionsSaving}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSavePermissions}
                    disabled={permissionsSaving}
                    className="px-8 py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/30 hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:translate-y-0"
                  >
                    {permissionsSaving ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Saving...
                      </div>
                    ) : (
                      'Save Changes'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
