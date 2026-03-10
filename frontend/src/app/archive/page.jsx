'use client'

import { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '../../lib/auth'
import { usePropertyStore, useLanguageStore } from '../../lib/data'
import Pagination from '../../components/Pagination'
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
  Square,
  Building2,
  Home,
  CheckCircle2
} from 'lucide-react'

export default function SalesArchivePage() {
  const router = useRouter()
  const { user, can } = useAuthStore()
  const { t } = useLanguageStore()
  const { getArchivedProperties, restoreProperty, fetchArchivedProperties } = usePropertyStore()

  // ... state ...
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
  const [currentPage, setCurrentPage] = useState(1)
  const [typeFilter, setTypeFilter] = useState('all') // 'all', 'sold', 'rent'
  const itemsPerPage = 12

  // Stats
  const [stats, setStats] = useState({
    totalSales: 0,
    totalRevenue: 0,
    avgSalePrice: 0
  })

  const [showApartmentsModal, setShowApartmentsModal] = useState(false)
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [apartmentCount, setApartmentCount] = useState(null)

  useEffect(() => {
    if (user) {
      // Fetch only archived+rented listings directly from backend
      fetchArchivedProperties().then((data) => {
        const archived = (data || []).map(p => ({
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
      })
    }
  }, [user, fetchArchivedProperties])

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

    if (typeFilter === 'sold') {
      filtered = filtered.filter(item => item.propertyData?.listingStatus !== 'rented')
    } else if (typeFilter === 'rent') {
      filtered = filtered.filter(item => item.propertyData?.listingStatus === 'rented')
    }

    setCurrentPage(1)
    setFilteredProperties(filtered)
  }, [searchTerm, typeFilter, archivedProperties])

  // Group properties by building for better archive organization
  const groupedData = useMemo(() => {
    const buildings = {}
    const standalones = []

    filteredProperties.forEach(item => {
      const parent = item.propertyData.parentListing
      if (parent) {
        const pid = parent.id
        if (!buildings[pid]) {
          buildings[pid] = {
            id: pid,
            title: parent.title,
            city: parent.city,
            address: parent.fullAddress,
            items: []
          }
        }
        buildings[pid].items.push(item)
      } else {
        standalones.push(item)
      }
    })

    return {
      buildings: Object.values(buildings),
      standalones
    }
  }, [filteredProperties])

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

  const handleRestoreSubmit = async () => {
    if (user?.role === 'super_admin') return

    if (restorePropertyId && restoreData.price && restoreData.ownerName && restoreData.ownerPhone) {
      await restoreProperty(
        restorePropertyId,
        restoreData.price,
        restoreData.ownerName,
        restoreData.ownerPhone
      )
      setShowRestoreModal(false)
      setRestorePropertyId(null)
      setRestoreData({ price: '', ownerName: '', ownerPhone: '' })
      // Re-fetch archived from backend
      const data = await fetchArchivedProperties()
      const archived = (data || []).map(p => ({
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

  const ApartmentsModalContent = ({ building, onCountUpdate }) => {
    const { fetchApartmentsPaginated } = usePropertyStore()
    const [apartments, setApartments] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
      const load = async () => {
        try {
          const res = await fetchApartmentsPaginated(building.id, 1, 1000) // Load all for the modal
          setApartments(res.data)
          if (onCountUpdate) onCountUpdate(res.total || res.data.length)
        } catch (err) {
          console.error(err)
        } finally {
          setLoading(false)
        }
      }
      load()
    }, [building.id])

    if (loading) return (
      <div className="p-12 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-gray-500">Loading apartments...</p>
      </div>
    )

    if (apartments.length === 0) return (
      <div className="p-12 text-center text-gray-500">
        No apartments found for this building.
      </div>
    )

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {apartments.map((apt) => {
          const isArchived = apt.listingStatus === 'archived' || apt.listingStatus === 'rented'
          return (
            <div key={apt.id} className={`bg-white border rounded-xl p-4 hover:shadow-md transition-shadow ${isArchived ? 'border-red-200 bg-red-50/30' : 'border-gray-200'}`}>
              {/* Apartment Header */}
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-lg text-gray-900">{apt.title}</h3>
                <div className="flex gap-1">
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${apt.status === 'Sale' ? 'bg-orange-100 text-orange-700' :
                    apt.status === 'Rent' ? 'bg-blue-100 text-blue-700' :
                      'bg-green-100 text-green-700'
                    }`}>
                    {apt.status}
                  </span>
                  {isArchived && (
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${apt.listingStatus === 'rented' ? 'bg-indigo-100 text-indigo-700' : 'bg-red-100 text-red-700'}`}>
                      {apt.listingStatus === 'rented' ? 'Rented' : 'Sold'}
                    </span>
                  )}
                </div>
              </div>

              {/* Apartment Details */}
              <div className="space-y-2 mb-3">
                {apt.price > 0 && <p className="text-lg font-bold text-gray-900">${apt.price.toLocaleString()}</p>}
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  {apt.bedrooms > 0 && <span className="flex items-center gap-1"><Bed size={14} /> {apt.bedrooms}</span>}
                  {apt.bathrooms > 0 && <span className="flex items-center gap-1"><Bath size={14} /> {apt.bathrooms}</span>}
                  {apt.area > 0 && <span className="flex items-center gap-1"><Square size={14} /> {apt.area}m²</span>}
                </div>
              </div>

              {/* Action Buttons */}
              {user?.role !== 'super_admin' && apt.addedBy === user?.id && isArchived && (
                <div className="border-t pt-3 mt-3 flex gap-2">
                  <button
                    onClick={() => {
                      setShowApartmentsModal(false)
                      handleRestoreClick(apt.id)
                    }}
                    className="flex-1 flex items-center justify-center gap-2 py-1.5 px-3 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg transition-colors text-xs font-bold uppercase tracking-wider"
                  >
                    <RotateCcw size={14} />
                    {t('archive.restore')}
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    )
  }

  // Property Card Component
  const PropertyCard = ({ item }) => {
    const propData = item.propertyData
    const images = propData.images || [propData.image]
    const currentIndex = getCardImageIndex(propData.id)
    const currentImage = images[currentIndex]
    const ownerHistory = item.ownerHistory || []
    // Latest sale from history, or fallback to listing's current owner data
    const latestSale = ownerHistory.length > 0
      ? ownerHistory[ownerHistory.length - 1]
      : (propData.ownerName && propData.ownerPhone ? {
        ownerName: propData.ownerName,
        ownerPhone: propData.ownerPhone,
        soldPrice: propData.price,
        soldDate: propData.updatedAt || propData.dateAdded
      } : null)
    const isExpanded = expandedProperty === propData.id
    const hasMutipleSales = ownerHistory.length > 1

    const isRent = propData.listingStatus === 'rented'

    return (
      <div className={`bg-white rounded-2xl shadow-sm flex flex-col hover:shadow-lg transition-all duration-300 overflow-hidden group h-full ${isRent ? 'border-2 border-blue-300 shadow-blue-100' : 'border border-transparent'
        }`}>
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

          {/* Sold / Rent Badge */}
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            {propData.listingStatus === 'rented' ? (
              <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-blue-500 to-blue-700 text-white flex items-center gap-1.5 shadow-lg">
                🏠 کرێ
              </span>
            ) : (
              <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-emerald-600 to-emerald-700 text-white flex items-center gap-1.5 shadow-lg">
                <ShoppingBag size={12} />
                فروتن
              </span>
            )}
            {hasMutipleSales && (
              <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-orange-600 to-orange-700 text-white flex items-center gap-1.5 shadow-lg">
                <Clock size={12} />
                {ownerHistory.length} Times
              </span>
            )}
          </div>

          <button
            onClick={() => handleOpenImageGallery(propData.id, currentIndex)}
            className="absolute top-3 right-3 p-2 bg-black/50 hover:bg-black/70 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all"
          >
            <Maximize size={14} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col flex-1">
          {/* Title & Type */}
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-lg font-bold text-gray-900 line-clamp-1 flex-1">{propData.title}</h3>
            <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded ml-2">{t(`property.${propData.type?.toLowerCase()}`)}</span>
          </div>

          {/* Apartment Parent Building Info */}
          {propData.parentListing && (
            <div className="mb-2 px-2 py-1 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-xs font-medium text-blue-700 flex items-center gap-1">
                <Building size={12} />
                <span>Apartment in: {propData.parentListing.title}</span>
              </p>
            </div>
          )}

          {/* Location */}
          <div className="flex items-center text-sm text-gray-500 mb-3">
            <MapPin size={14} className="mr-1" />
            <span>{propData.city || 'Location N/A'}</span>
          </div>

          {/* Quick Stats */}
          <div className="flex items-center gap-3 text-sm text-gray-600 mb-4 pb-4 border-b border-gray-100">
            {propData.type !== 'Building' && <span className="flex items-center gap-1"><Bed size={14} className="text-gray-400" /> {propData.bedrooms}</span>}
            {propData.type !== 'Building' && <span className="flex items-center gap-1"><Bath size={14} className="text-gray-400" /> {propData.bathrooms}</span>}
            {propData.area > 0 && <span className="flex items-center gap-1"><Square size={14} className="text-gray-400" /> {propData.area}m²</span>}
          </div>

          {/* Sale / Rent Info */}
          {latestSale && propData.type !== 'Building' && (
            <div className={`rounded-xl p-4 mb-4 border ${isRent
              ? 'bg-gradient-to-r from-blue-50 to-sky-50 border-blue-100'
              : 'bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-100'
              }`}>
              <div className="flex justify-between items-center mb-2">
                <span className={`text-xs font-medium flex items-center gap-1 ${isRent ? 'text-blue-700' : 'text-emerald-700'
                  }`}>
                  <TrendingUp size={12} />
                  {isRent
                    ? 'Monthly Rent'
                    : hasMutipleSales ? t('archive.latestSale') || 'Latest Sale' : t('archive.salePrice')}
                </span>
                <div className="flex items-center gap-2">
                  {hasMutipleSales && (
                    <span className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded-full">
                      {ownerHistory.length} SALES
                    </span>
                  )}
                  <span className="text-xs text-gray-500">{formatDate(latestSale.soldDate)}</span>
                </div>
              </div>
              <p className="text-2xl font-bold text-emerald-700">${parseFloat(latestSale.soldPrice).toLocaleString()}</p>
              <div className="mt-3 pt-3 border-t border-emerald-100 space-y-1">
                <p className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                  <User size={13} className="text-emerald-600" />
                  <span>{latestSale.ownerName}</span>
                </p>
                <p className="text-sm text-gray-600 flex items-center gap-1.5">
                  <Phone size={12} className="text-emerald-600" />
                  {latestSale.ownerPhone}
                </p>
              </div>
            </div>
          )}

          <div className="mt-auto space-y-3">
            {/* Owner History Toggle - Only show when sold multiple times */}
            {ownerHistory.length > 1 && (
              <button
                onClick={() => setExpandedProperty(propData.id)}
                className="w-full flex items-center justify-between py-2 px-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors text-sm"
              >
                <span className="font-medium text-gray-700 flex items-center gap-2">
                  <Clock size={14} />
                  {t('archive.saleHistory')} ({ownerHistory.length} sales)
                </span>
                <Maximize size={14} className="text-gray-400" />
              </button>
            )}

            {/* Actions */}
            <div className="flex gap-2">
              {propData.addedBy === user?.id && user?.role !== 'super_admin' && can('restore_listings') && (
                <button
                  onClick={() => handleRestoreClick(propData.id)}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors font-medium text-sm"
                >
                  <RotateCcw size={16} />
                  {t('archive.restore')}
                </button>
              )}
              {/* Dashboard button if it's a building OR if it's an apartment (to see the building dashboard) */}
              {(propData.type === 'Building' || propData.parentListing) && (
                <button
                  onClick={() => {
                    const buildingToView = propData.type === 'Building'
                      ? propData
                      : { id: propData.parentListing.id, title: propData.parentListing.title, type: 'Building' }
                    setSelectedBuilding(buildingToView)
                    setApartmentCount(buildingToView.apartment_listings_count || null)
                    setShowApartmentsModal(true)
                  }}
                  className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-colors border border-blue-100"
                  title="View Building Dashboard"
                >
                  <Building size={18} />
                </button>
              )}
            </div>
          </div>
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
    // Latest sale from history, or fallback to listing's current owner data
    const latestSale = ownerHistory.length > 0
      ? ownerHistory[ownerHistory.length - 1]
      : (propData.ownerName && propData.ownerPhone ? {
        ownerName: propData.ownerName,
        ownerPhone: propData.ownerPhone,
        soldPrice: propData.price,
        soldDate: propData.updatedAt || propData.dateAdded
      } : null)
    const hasMutipleSales = ownerHistory.length > 1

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
          {propData.type !== 'Building' && (
            propData.listingStatus === 'rented' ? (
              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-600 text-white">
                🏠 کرێ
              </span>
            ) : (
              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white">
                فروتن
              </span>
            )
          )}
          {hasMutipleSales && (
            <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-600 text-white">
              {ownerHistory.length}x
            </span>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-gray-900 truncate">{propData.title}</h3>
              <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                <MapPin size={12} /> {propData.city}
              </p>
              {/* Apartment Parent Building Info */}
              {propData.parentListing && (
                <p className="text-xs text-blue-600 flex items-center gap-1 mt-1">
                  <Building size={11} />
                  <span>Apartment in: {propData.parentListing.title}</span>
                </p>
              )}
            </div>
            {latestSale && propData.type !== 'Building' && (
              <div className="text-right ml-3">
                <p className="text-lg font-bold text-emerald-600">${parseFloat(latestSale.soldPrice).toLocaleString()}</p>
                <p className="text-xs text-gray-400">{formatDate(latestSale.soldDate)}</p>
              </div>
            )}
          </div>

          {latestSale && propData.type !== 'Building' && (
            <div className="flex items-center gap-4 mt-2.5 text-sm">
              <span className="flex items-center gap-1.5 font-medium text-gray-800">
                <User size={13} className="text-emerald-600" /> {latestSale.ownerName}
              </span>
              <span className="flex items-center gap-1.5 text-gray-600">
                <Phone size={12} className="text-emerald-600" /> {latestSale.ownerPhone}
              </span>
              {hasMutipleSales && (
                <button
                  onClick={() => setExpandedProperty(propData.id)}
                  className="ml-auto text-xs px-2 py-1 bg-emerald-100 text-emerald-700 rounded-md hover:bg-emerald-200 transition-colors font-medium"
                >
                  View {ownerHistory.length} Sales
                </button>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        {propData.addedBy === user?.id && user?.role !== 'super_admin' && can('restore_listings') && (
          <button
            onClick={() => handleRestoreClick(propData.id)}
            className="self-center px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors text-sm font-medium flex items-center gap-1.5"
          >
            <RotateCcw size={14} />
            {t('actions.restore') || 'Restore'}
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-6">
          {/* Title */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5 text-white" />
                </div>
                {t('archive.title')}
              </h1>
              <p className="text-gray-500 mt-1">
                {filteredProperties.length === 1
                  ? t('archive.singleSoldCount')
                  : t('archive.soldCount', { count: filteredProperties.length })}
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

          {/* Search + Type Filter Row */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder={t('archive.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors"
              />
            </div>
            {/* Sold / Rent filter */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl flex-shrink-0">
              {[
                { value: 'all', label: 'All', cls: 'bg-white text-gray-700' },
                { value: 'sold', label: '🏷️ Sold', cls: 'bg-emerald-500 text-white' },
                { value: 'rent', label: '🏠 Rent', cls: 'bg-blue-500 text-white' },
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

      {/* Content */}
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-6">
        {filteredProperties.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-emerald-100 rounded-full">
              <ShoppingBag className="w-8 h-8 text-emerald-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">{t('archive.noSales')}</h3>
            <p className="text-gray-500">
              {t('archive.noSalesDesc')}
            </p>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Buildings Groups */}
            {groupedData.buildings.length > 0 && (
              <div className="space-y-12">
                {groupedData.buildings.map(group => (
                  <div key={group.id} className="bg-gray-50/40 rounded-[32px] p-6 sm:p-8 border border-gray-100 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none text-blue-600">
                      <Building2 size={120} />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4 relative z-10">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-blue-100">
                          <Building2 size={28} />
                        </div>
                        <div>
                          <h2 className="text-2xl font-black text-gray-900 tracking-tight">{group.title}</h2>
                          <p className="text-sm text-gray-500 font-medium flex items-center gap-1.5 mt-0.5">
                            <MapPin size={14} className="text-blue-500/70" /> {group.address || group.city}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="px-5 py-2.5 bg-white rounded-2xl border border-gray-100 text-sm font-bold text-blue-600 shadow-sm flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></div>
                          {group.items.length} {group.items.length === 1 ? 'Apartment' : 'Apartments'} Archived
                        </div>
                        <button
                          onClick={() => {
                            setSelectedBuilding({ id: group.id, title: group.title, type: 'Building' })
                            setApartmentCount(group.items.length)
                            setShowApartmentsModal(true)
                          }}
                          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-sm font-bold shadow-lg shadow-blue-200 transition-all flex items-center gap-2 group"
                        >
                          <Maximize size={16} className="group-hover:scale-110 transition-transform" />
                          Dashboard
                        </button>
                      </div>
                    </div>

                    <div className={viewMode === 'grid'
                      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                      : "space-y-4"}>
                      {group.items.map(item => (
                        viewMode === 'grid'
                          ? <PropertyCard key={item.propertyId} item={item} />
                          : <PropertyListItem key={item.propertyId} item={item} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Other Listings Section */}
            {groupedData.standalones.length > 0 && (
              <div className="space-y-8 pt-4">
                {groupedData.buildings.length > 0 && (
                  <div className="flex items-center gap-4 px-2">
                    <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                      <Home size={20} />
                    </div>
                    <span className="text-lg font-bold text-gray-800 tracking-tight">{t('archive.otherListings') || 'Other Archived Listings'}</span>
                    <div className="h-px bg-gradient-to-r from-gray-200 to-transparent flex-1"></div>
                  </div>
                )}

                <div className={viewMode === 'grid'
                  ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                  : "space-y-4"}>
                  {(() => {
                    const indexOfLastItem = currentPage * itemsPerPage
                    const indexOfFirstItem = indexOfLastItem - itemsPerPage
                    const paginatedStandalones = groupedData.standalones.slice(indexOfFirstItem, indexOfLastItem)
                    return paginatedStandalones.map(item => (
                      viewMode === 'grid'
                        ? <PropertyCard key={item.propertyId} item={item} />
                        : <PropertyListItem key={item.propertyId} item={item} />
                    ))
                  })()}
                </div>

                {/* Pagination for standalones */}
                {groupedData.standalones.length > itemsPerPage && (
                  <Pagination
                    currentPage={currentPage}
                    totalItems={groupedData.standalones.length}
                    itemsPerPage={itemsPerPage}
                    onPageChange={setCurrentPage}
                  />
                )}
              </div>
            )}
          </div>
        )
        }
      </div>

      {/* Sale History Modal */}
      {expandedProperty && (() => {
        const archived = archivedProperties.find(a => a.propertyId === expandedProperty)
        if (!archived) return null
        const propData = archived.propertyData
        const ownerHistory = archived.ownerHistory || []

        return (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl max-h-[85vh] flex flex-col">
              <div className="flex items-center justify-between mb-4 flex-shrink-0">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" />
                  {t('archive.saleHistory')}
                </h2>
                <button onClick={() => setExpandedProperty(null)} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
                  <X size={20} className="text-gray-500" />
                </button>
              </div>

              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 mb-4 flex-shrink-0">
                <h3 className="font-bold text-gray-900 line-clamp-1">{propData.title}</h3>
                <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                  <MapPin size={12} /> {propData.city}
                </p>
                {ownerHistory.length > 1 && (
                  <div className="mt-2 pt-2 border-t border-gray-200 flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-600">Total Sales</span>
                    <span className="px-2 py-0.5 bg-emerald-600 text-white text-xs font-bold rounded-full">
                      {ownerHistory.length}
                    </span>
                  </div>
                )}
              </div>

              <div className="overflow-y-auto space-y-3 pr-2 flex-1 pb-2">
                {ownerHistory.slice().reverse().map((owner, idx) => (
                  <div key={idx} className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative overflow-hidden group">
                    {idx === 0 && (
                      <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500" />
                    )}
                    <div className={idx === 0 ? "pl-2" : ""}>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1 block">
                        {idx === 0 ? t('archive.currentOwner') : t('archive.previousOwner')}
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
                <button onClick={() => setExpandedProperty(null)} className="w-full py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors">
                  {t('archive.closeHistory')}
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* Restore Modal */}
      {showRestoreModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-primary" />
                {t('archive.restore')}
              </h2>
              <button onClick={closeRestoreModal} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
                <X size={20} className="text-gray-500" />
              </button>
            </div>

            <p className="text-gray-600 mb-4 text-sm">
              {t('archive.restoreDesc')}
            </p>

            <div className="space-y-3 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.price')} ($) *</label>
                <input
                  type="number"
                  value={restoreData.price}
                  onChange={(e) => setRestoreData({ ...restoreData, price: e.target.value })}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  placeholder="250000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.owner')} *</label>
                <input
                  type="text"
                  value={restoreData.ownerName}
                  onChange={(e) => setRestoreData({ ...restoreData, ownerName: e.target.value })}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  placeholder="Owner name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.phone')} *</label>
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
                {t('actions.cancel')}
              </button>
              <button
                onClick={handleRestoreSubmit}
                disabled={!restoreData.price || !restoreData.ownerName || !restoreData.ownerPhone}
                className="flex-1 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 font-medium"
              >
                <RotateCcw size={16} />
                {t('actions.restore') || 'Restore'}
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
      {/* Apartments Modal */}
      {showApartmentsModal && selectedBuilding && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[2000] p-4" onClick={() => setShowApartmentsModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between z-10">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Building2 size={24} className="text-blue-600" />
                {selectedBuilding.title} - Apartments ({apartmentCount !== null ? apartmentCount : 'Loading...'})
              </h2>
              <button onClick={() => setShowApartmentsModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              <ApartmentsModalContent building={selectedBuilding} onCountUpdate={setApartmentCount} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
