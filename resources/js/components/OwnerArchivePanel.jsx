import { useEffect, useState, useMemo, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiClient } from '../lib/api'
import { usePropertyStore, normalizeProperty } from '../lib/data'
import { useAuthStore } from '../lib/auth'
import InfiniteScrollSentinel from './InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'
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
  Maximize2,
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
  CheckCircle2,
  Layers,
  Heart,
  Archive,
  Users
} from 'lucide-react'
import OwnerSelectionModal from './OwnerSelectionModal'
import { getTypeColor, hexToRgba } from '../utils/listingTypeColors'

/**
 * Embeddable panel showing archived (sold/rented) listings for a specific owner.
 *
 * Props:
 *   ownerId   – owner ID to filter archived listings by
 *   ownerName – display name of the owner
 *   user      – authenticated user object
 *   t         – translation function
 */
export default function OwnerArchivePanel({ ownerId, ownerName, user, t, projectId }) {
  const navigate = useNavigate()
  const { can } = useAuthStore()
  const { restoreProperty, fetchApartmentsPaginated, toggleFavorite, isFavorite } = usePropertyStore()

  // Re-fetch when any listing is archived or restored anywhere in the app.
  const refreshListings = usePropertyStore(state => state.refreshListings)

  // ─── Local state ──────────────────────────────────────────
  const [archivedProperties, setArchivedProperties] = useState([])
  const [filteredProperties, setFilteredProperties] = useState([])
  const [totalArchived, setTotalArchived] = useState(0)
  const [isLoading, setIsLoading] = useState(false)

  const [viewMode, setViewMode] = useState('grid')
  const [searchTerm, setSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [infinitePage, setInfinitePage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [isFetching, setIsFetching] = useState(false)
  const itemsPerPage = 12
  const filtersRef = useRef({ searchTerm: '', typeFilter: 'all' })

  const [galleryView, setGalleryView] = useState(null)
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [expandedProperty, setExpandedProperty] = useState(null)

  const [showRestoreModal, setShowRestoreModal] = useState(false)
  const [restorePropertyId, setRestorePropertyId] = useState(null)
  const [restoreData, setRestoreData] = useState({ price: '', selectedOwner: null, isRentalRestore: false })
  const [isRestoring, setIsRestoring] = useState(false)
  const [restoreError, setRestoreError] = useState('')
  const [showOwnerSelectionModal, setShowOwnerSelectionModal] = useState(false)

  const [showApartmentsModal, setShowApartmentsModal] = useState(false)
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [apartmentCount, setApartmentCount] = useState(null)

  // ─── Data fetching ────────────────────────────────────────
  const fetchData = useCallback(async (pageNum = 1) => {
    if (!user || !ownerId) return
    if (pageNum === 1) setIsLoading(true)
    else setIsFetching(true)
    try {
      const listingStatus = typeFilter === 'all'
        ? 'archived,rented'
        : (typeFilter === 'sold' ? 'archived' : 'rented')

      const body = await apiClient.get('/listings', {
        params: {
          owner_id: ownerId,
          listing_status: listingStatus,
          ...(projectId ? { project_id: projectId } : {}),
          page: pageNum,
          per_page: itemsPerPage,
          search: searchTerm,
          sort_by: 'created_at',
          sort_order: 'desc'
        }
      })

      const normalizedData = (body.data || []).map(normalizeProperty)
      const total = body.total || normalizedData.length

      const mapped = normalizedData.map(p => ({
        propertyId: p.id,
        propertyData: p,
        ownerHistory: (p.salesHistory || []).map(sale => ({
          ownerName: sale.owner_name || sale.ownerName,
          ownerPhone: sale.owner_phone || sale.ownerPhone,
          soldPrice: sale.sold_price || sale.soldPrice,
          soldDate: sale.sold_date || sale.soldDate,
          contractNumber: sale.contract_number || sale.contractNumber || null,
          transactionType: sale.transaction_type || sale.transactionType || 'sale',
        })),
        restored: false
      }))

      if (pageNum === 1) {
        setArchivedProperties(mapped)
        setFilteredProperties(mapped)
      } else {
        setArchivedProperties(prev => [...prev, ...mapped])
        setFilteredProperties(prev => [...prev, ...mapped])
      }
      setTotalArchived(total)
      setHasMore(pageNum * itemsPerPage < total)
    } catch (err) {
      console.error('Failed to fetch owner archived properties:', err)
    } finally {
      setIsLoading(false)
      setIsFetching(false)
    }
  }, [user, ownerId, searchTerm, typeFilter])

  // Reset on filter changes
  useEffect(() => {
    filtersRef.current = { searchTerm, typeFilter }
    setInfinitePage(1)
    setHasMore(true)
    fetchData(1)
  }, [fetchData, refreshListings])

  const fetchMore = useCallback(() => {
    setInfinitePage(prev => {
      const next = prev + 1
      fetchData(next)
      return next
    })
  }, [fetchData])

  const { sentinelRef } = useInfiniteScroll({ fetchMore, hasMore, isLoading: isFetching })

  // ─── Grouping logic ───────────────────────────────────────
  const groupedData = useMemo(() => {
    const buildings = {}
    const standalones = []
    const buildingIdsWithApartments = new Set()

    filteredProperties.forEach(item => {
      const parent = item.propertyData.parentListing
      if (parent) {
        const pid = parent.id
        buildingIdsWithApartments.add(pid)
        if (!buildings[pid]) {
          buildings[pid] = {
            id: pid,
            title: parent.title,
            city: parent.city,
            address: parent.fullAddress || parent.city,
            images: parent.images || [],
            image: parent.image || null,
            ownerName: parent.ownerName || t('property.ownerNA'),
            ownerPhone: parent.ownerPhone || t('property.phoneNA'),
            salesHistory: parent.salesHistory || [],
            area: parent.area || 0,
            archivedApartmentCount: parent.archivedApartmentCount || 0,
            activeApartmentCount: parent.activeApartmentCount || 0,
            type: 'Building',
            items: []
          }
        }
        buildings[pid].items.push(item)
      }
    })

    filteredProperties.forEach(item => {
      const parent = item.propertyData.parentListing
      if (!parent) {
        if (item.propertyData.type === 'Building' && buildingIdsWithApartments.has(item.propertyData.id)) {
          return
        }
        standalones.push(item)
      }
    })

    const all = [
      ...Object.values(buildings).map(b => ({ ...b, isGroup: true })),
      ...standalones.map(s => ({ ...s, isStandalone: true }))
    ]

    return all.sort((a, b) => {
      const getLatestDate = (item) => {
        if (item.isGroup) {
          return Math.max(...item.items.map(i => new Date(i.propertyData.updatedAt || i.propertyData.createdAt || 0).getTime()))
        }
        return new Date(item.propertyData.updatedAt || item.propertyData.createdAt || 0).getTime()
      }
      return getLatestDate(b) - getLatestDate(a)
    })
  }, [filteredProperties])

  // ─── Image carousel helpers ───────────────────────────────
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

  // ─── Restore handlers ─────────────────────────────────────
  const handleRestoreClick = (propertyId) => {
    const archived = archivedProperties.find(a => a.propertyId === propertyId)
      || (selectedBuilding?.items?.find(i => i.propertyId === propertyId))

    const propData = archived?.propertyData || archived
    const ownerHistory = archived?.ownerHistory || []
    const isRent = propData?.listingStatus === 'rented'

    let preSelectedOwner = null

    if (isRent) {
      // 🏠 FOR RENT LISTINGS: Show the LANDLORD (listing owner), not the tenant
      // The landlord doesn't change - they still own the property
      // Only the tenant/renter changes
      preSelectedOwner = {
        id: propData?.owner_id,
        name: propData?.owner?.name || propData?.ownerName || propData?.owner_name || '',
        phone: propData?.owner?.phone || propData?.owner?.default_phone || propData?.ownerPhone || propData?.owner_phone || ''
      }
    } else {
      // 🏘️ FOR SALE LISTINGS: Show the BUYER from sales history (new owner)
      // Sales history contains the REAL buyer name
      // Use the most recent transaction record
      const latestTransaction = ownerHistory && ownerHistory.length > 0
        ? ownerHistory[ownerHistory.length - 1]
        : null
      
      if (latestTransaction) {
        // ✅ Use buyer name from sales history
        preSelectedOwner = {
          id: null, // Will be set by user if they search
          name: latestTransaction.ownerName || '',
          phone: latestTransaction.ownerPhone || ''
        }
      } else {
        // Fallback to owner data if no sales history
        preSelectedOwner = {
          id: propData?.owner_id,
          name: propData?.owner?.name || propData?.ownerName || propData?.owner_name || '',
          phone: propData?.owner?.phone || propData?.owner?.default_phone || propData?.ownerPhone || propData?.owner_phone || ''
        }
      }
    }

    setRestorePropertyId(propertyId)
    setRestoreData({
      price: '',
      selectedOwner: preSelectedOwner,
      isRentalRestore: isRent
    })
    setShowRestoreModal(true)
  }

  const handleRestoreSubmit = async () => {
    if (!restorePropertyId || !restoreData.price || !restoreData.selectedOwner) return

    setIsRestoring(true)
    setRestoreError('')
    try {
      const owner = restoreData.selectedOwner
      const isRentalRestore = restoreData.isRentalRestore
      
      // For rentals: don't change owner name/phone (landlord stays the same)
      // For sales: update to new owner name/phone
      if (isRentalRestore) {
        // Rental restore: Keep landlord info, no owner change
        await apiClient.put(`/listings/${restorePropertyId}`, {
          listing_status: 'available',
          price: parseFloat(restoreData.price)
        })
      } else {
        // Sale restore: Update owner info
        await restoreProperty(
          restorePropertyId,
          restoreData.price,
          owner.name,
          owner.default_phone || owner.phone,
          owner.id
        )
      }
      
      setShowRestoreModal(false)
      setRestorePropertyId(null)
      setRestoreData({ price: '', selectedOwner: null, isRentalRestore: false })

      // Instantly remove restored item from building modal if open
      if (selectedBuilding && selectedBuilding.items) {
        const newItems = selectedBuilding.items.filter(i => i.propertyId !== restorePropertyId)
        if (newItems.length === 0) {
          setShowApartmentsModal(false)
          setSelectedBuilding(null)
        } else {
          setSelectedBuilding(prev => ({ ...prev, items: newItems }))
        }
      }

      // Optimistically remove restored item from the archive list
      setArchivedProperties(prev => prev.filter(p => p.propertyId !== restorePropertyId))
      setFilteredProperties(prev => prev.filter(p => p.propertyId !== restorePropertyId))
      setTotalArchived(prev => Math.max(0, prev - 1))

      usePropertyStore.getState().triggerListingsRefresh()
    } catch (e) {
      console.error('Restore failed:', e)
      setRestoreError(e?.message || t('errors.failedRestoreProperty') || 'Failed to restore property. Please try again.')
    } finally {
      setIsRestoring(false)
    }
  }

  const closeRestoreModal = () => {
    setShowRestoreModal(false)
    setRestorePropertyId(null)
    setRestoreData({ price: '', selectedOwner: null, isRentalRestore: false })
  }

  // ─── Gallery handlers ─────────────────────────────────────
  const handleOpenImageGallery = (propertyId, imageIndex = 0) => {
    const property = archivedProperties.find(item => item.propertyId === propertyId)
      || (selectedBuilding?.items?.find(i => i.propertyId === propertyId))
      || { propertyData: filteredProperties.find(p => p.propertyData?.id === propertyId)?.propertyData }

    const propData = property?.propertyData || property
    const images = propData?.images || [propData?.image]
    setGalleryView({ images, imageIndex, propertyId })
  }

  const handlePreviousImage = () => {
    if (!galleryView) return
    let images = galleryView.images || []
    if (!images.length) {
      const property = archivedProperties.find(item => item.propertyId === galleryView.propertyId)
      const propData = property?.propertyData || property
      if (!propData) return
      images = propData.images || [propData.image]
    }
    if (images.length === 0) return
    const newIndex = (galleryView.imageIndex - 1 + images.length) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const handleNextImage = () => {
    if (!galleryView) return
    let images = galleryView.images || []
    if (!images.length) {
      const property = archivedProperties.find(item => item.propertyId === galleryView.propertyId)
      const propData = property?.propertyData || property
      if (!propData) return
      images = propData.images || [propData.image]
    }
    if (images.length === 0) return
    const newIndex = (galleryView.imageIndex + 1) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const closeGallery = () => setGalleryView(null)

  // ─── Map handler ──────────────────────────────────────────
  const handleViewOnMap = (property) => {
    const lat = property.lat
    const lng = property.lng
    if (lat && lng) {
      navigate(`/map?lat=${lat}&lng=${lng}&zoom=16`)
    }
  }

  // ─── Helpers ──────────────────────────────────────────────
  const formatDate = (dateStr) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  // ─── Apartments Modal Content ─────────────────────────────
  const ApartmentsModalContent = ({ building, onCountUpdate }) => {
    const [apartments, setApartments] = useState([])
    const [loading, setLoading] = useState(true)
    const [expandedApt, setExpandedApt] = useState(null)

    useEffect(() => {
      const load = async () => {
        try {
          const res = await fetchApartmentsPaginated(building.id, 1, -1, false, false, true)
          setApartments(res.data)
          if (onCountUpdate) onCountUpdate(res.total || res.data.length)
        } catch (err) {
          console.error('Failed to fetch archived apartments:', err)
        } finally {
          setLoading(false)
        }
      }
      load()
    }, [building.id, onCountUpdate])

    if (loading) return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
      </div>
    )

    if (apartments.length === 0) return (
      <div className="p-12 text-center text-gray-500">
        {t('archive.noArchivedApartments')}
      </div>
    )

    return (
      <>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {apartments.map((apt) => {
            const isArchived = apt.listingStatus === 'archived' || apt.listingStatus === 'rented'
            const isAptRent = apt.listingStatus === 'rented'
            const history = apt.salesHistory || []
            const latestRecord = history.length > 0 ? history[history.length - 1] : null
            return (
              <div key={apt.id} className={`bg-white border rounded-xl p-3 hover:shadow-lg transition-all duration-200 flex flex-col h-full ${isAptRent ? 'border-blue-100 bg-blue-50/20' : isArchived ? 'border-red-100 bg-red-50/20' : 'border-gray-100 hover:border-primary/20'}`}>
                {/* Apartment Images */}
                {apt.images && apt.images.length > 0 && (
                  <div className="relative mb-2.5 rounded-lg overflow-hidden bg-gray-50 aspect-[4/3]">
                    <img
                      src={apt.images[0]}
                      alt={apt.title}
                      className="w-full h-full object-cover cursor-zoom-in hover:opacity-90 transition-opacity"
                      onClick={() => setGalleryView({ images: apt.images, imageIndex: 0 })}
                    />
                    {apt.images.length > 1 && (
                      <div className="absolute top-1.5 right-1.5 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                        +{apt.images.length - 1}
                      </div>
                    )}
                    {isArchived && (
                      <div className="absolute top-1.5 left-1.5">
                        <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full shadow ${isAptRent ? 'bg-blue-600 text-white' : 'bg-rose-600 text-white'}`}>
                          {isAptRent ? t('status.rented').toUpperCase() : t('status.sold').toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Apartment Header */}
                <div className="flex items-start justify-between mb-2 gap-2">
                  <h3 className="text-sm font-bold text-gray-900 leading-snug break-words flex-1">{apt.title}</h3>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${apt.status === 'Sale' ? 'bg-orange-500 text-white' :
                      apt.status === 'Rent' ? 'bg-blue-600 text-white' :
                        'bg-emerald-500 text-white'
                      }`}>
                      {apt.status === 'Sale' ? t('property.forSale') : apt.status === 'Rent' ? t('property.forRent') : apt.status}
                    </span>
                  </div>
                </div>

                {/* Apartment Stats */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 mb-2.5 bg-gray-50/60 p-2.5 rounded-lg border border-gray-100/50 text-xs">
                  {apt.price > 0 && (
                    <div className="col-span-2">
                      <p className="text-base font-bold text-slate-900">${apt.price.toLocaleString()}</p>
                    </div>
                  )}
                  {apt.area > 0 && <p className="font-semibold text-gray-600">{apt.area}m²</p>}
                  {apt.floors > 0 && <p className="font-semibold text-gray-600">{t('property.floor')} {apt.floors}</p>}
                  <div className="col-span-2 pt-1 mt-0.5 border-t border-gray-100 flex items-center gap-2.5">
                    {apt.bedrooms > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Bed size={12} /> {apt.bedrooms}</span>}
                    {apt.bathrooms > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Bath size={12} /> {apt.bathrooms}</span>}
                    {apt.rooms > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Building size={12} /> {apt.rooms}</span>}
                  </div>
                </div>

                <div className="mt-auto">
                  {/* Sales History Card */}
                  {latestRecord ? (
                    <div
                      onClick={() => history.length > 0 && setExpandedApt(apt.id)}
                      className={`rounded-lg border overflow-hidden cursor-pointer transition-shadow hover:shadow-md mb-2 ${isAptRent ? 'border-blue-200' : 'border-rose-200'}`}
                    >
                      <div className={`px-2 py-1 flex items-center justify-between ${isAptRent ? 'bg-blue-600' : 'bg-rose-600'}`}>
                        <span className="text-[9px] font-bold text-white uppercase tracking-wider flex items-center gap-1">
                          <FileText size={9} /> {(latestRecord.transaction_type || latestRecord.transactionType) === 'rent' ? t('archive.rentalRecord') : t('archive.saleRecord')}
                        </span>
                        <span className="text-[9px] text-white/80 font-medium flex items-center gap-1">
                          {formatDate(latestRecord.sold_date || latestRecord.soldDate)}
                          {history.length > 1 && (
                            <span className="bg-white/20 px-1 py-0.5 rounded text-[8px]">{history.length}</span>
                          )}
                        </span>
                      </div>
                      <div className={`p-2 space-y-1.5 ${isAptRent ? 'bg-blue-50/50' : 'bg-rose-50/50'}`}>
                        <div className="flex items-center justify-between">
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] text-gray-500 font-medium">{isAptRent ? t('archive.tenant') : t('archive.buyer')}</p>
                            <p className="text-[12px] font-bold text-gray-900 truncate">{latestRecord.owner_name || latestRecord.ownerName}</p>
                          </div>
                          <div className="text-right flex-shrink-0 ml-2">
                            <p className="text-[10px] text-gray-500 font-medium">{t('property.price')}</p>
                            <p className={`text-[12px] font-bold ${isAptRent ? 'text-blue-700' : 'text-rose-700'}`}>${parseFloat(latestRecord.sold_price || latestRecord.soldPrice || 0).toLocaleString()}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1 text-[11px] text-gray-600">
                            <Phone size={10} className="text-gray-400" />
                            <span className="font-medium">{latestRecord.owner_phone || latestRecord.ownerPhone}</span>
                          </div>
                          {(latestRecord.contract_number || latestRecord.contractNumber) ? (
                            <span className={`text-[9px] font-bold ${isAptRent ? 'text-blue-600' : 'text-rose-600'} bg-white px-1.5 py-0.5 rounded border ${isAptRent ? 'border-blue-200' : 'border-rose-200'}`}>
                              #{latestRecord.contract_number || latestRecord.contractNumber}
                            </span>
                          ) : (
                            <span className={`text-[9px] font-semibold ${isAptRent ? 'text-blue-500' : 'text-rose-500'}`}>
                              {history.length > 1 ? t('archive.viewRecords', { count: history.length }) : t('actions.viewDetails') + ' →'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (apt.ownerName && (
                    <div className="pt-2 mb-2.5 border-t border-gray-100">
                      <p className="text-xs font-bold text-gray-900">{apt.ownerName}</p>
                      {apt.ownerPhone && <p className="text-[11px] font-medium text-primary/80">{apt.ownerPhone}</p>}
                    </div>
                  ))}

                  {/* Restore Button */}
                  {user?.role !== 'super_admin' && apt.addedBy === user?.id && isArchived && (
                    <button
                      onClick={() => { setShowApartmentsModal(false); handleRestoreClick(apt.id) }}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-500 text-white hover:bg-emerald-600 rounded-lg transition-colors text-[10px] font-bold uppercase tracking-wider"
                    >
                      <RotateCcw size={14} />
                      {t('archive.restore')}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Department Sales History Modal */}
        {expandedApt && (() => {
          const apt = apartments.find(a => a.id === expandedApt)
          if (!apt) return null
          const history = (apt.salesHistory || []).map(s => ({
            ownerName: s.owner_name || s.ownerName,
            ownerPhone: s.owner_phone || s.ownerPhone,
            soldPrice: s.sold_price || s.soldPrice,
            soldDate: s.sold_date || s.soldDate,
            contractNumber: s.contract_number || s.contractNumber || null,
            transactionType: s.transaction_type || s.transactionType || 'sale',
          }))
          if (history.length === 0) return null

          return (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[999999] p-4" onClick={() => setExpandedApt(null)}>
              <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
                <div className={`px-5 py-4 flex items-center justify-between rounded-t-2xl ${apt.listingStatus === 'rented' ? 'bg-blue-600' : 'bg-rose-600'}`}>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-white truncate">{apt.title}</h2>
                    <p className="text-[11px] text-white/70 flex items-center gap-1 mt-0.5">
                      <Building size={11} /> {building.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="bg-white/20 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                      {history.length} {t('archive.records')}
                    </span>
                    <button onClick={() => setExpandedApt(null)} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors">
                      <X size={18} className="text-white" />
                    </button>
                  </div>
                </div>

                <div className="overflow-y-auto max-h-[280px] p-4 space-y-3">
                  {history.slice().reverse().map((record, idx) => {
                    const isCurrent = idx === 0
                    const isRecordRent = record.transactionType === 'rent'
                    return (
                      <div key={idx} className={`rounded-xl border overflow-hidden transition-all ${isCurrent ? (isRecordRent ? 'border-blue-200 shadow-sm' : 'border-rose-200 shadow-sm') : 'border-gray-200'}`}>
                        <div className={`px-3 py-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider ${isCurrent ? (isRecordRent ? 'bg-blue-50 text-blue-700' : 'bg-rose-50 text-rose-700') : 'bg-gray-50 text-gray-500'}`}>
                          <span className="flex items-center gap-1.5">
                            {isCurrent && <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isRecordRent ? 'bg-blue-500' : 'bg-rose-500'}`} />}
                            {isRecordRent ? (isCurrent ? t('archive.currentTenant') : `${t('archive.previousTenant')} #${history.length - idx}`) : (isCurrent ? t('archive.currentOwner') : `${t('archive.previousOwner')} #${history.length - idx}`)}
                          </span>
                          <span className="flex items-center gap-1 text-gray-400 font-medium normal-case">
                            <Calendar size={10} /> {formatDate(record.soldDate)}
                          </span>
                        </div>
                        <div className="px-3 py-2.5 bg-white">
                          <div className="flex items-center justify-between">
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold text-gray-900 truncate">{record.ownerName}</p>
                              <p className="text-[12px] text-gray-500 flex items-center gap-1 mt-0.5">
                                <Phone size={11} className="text-gray-400" /> {record.ownerPhone}
                              </p>
                            </div>
                            <div className="text-right flex-shrink-0 ml-3">
                              <p className="text-[10px] text-gray-400 font-medium">{isRecordRent ? t('archive.rentPrice') : t('archive.salePrice')}</p>
                              <p className={`text-base font-extrabold ${isCurrent ? (isRecordRent ? 'text-blue-700' : 'text-rose-700') : 'text-gray-700'}`}>
                                ${parseFloat(record.soldPrice).toLocaleString()}
                              </p>
                            </div>
                          </div>
                          {(record.contractNumber || record.transactionType) && (
                            <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-100">
                              <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${isRecordRent ? 'bg-blue-100 text-blue-700' : 'bg-rose-100 text-rose-700'}`}>
                                {isRecordRent ? t('archive.filterRent') : t('archive.filterSold')}
                              </span>
                              {record.contractNumber && (
                                <span className="text-[10px] font-bold text-gray-600 flex items-center gap-1">
                                  <FileText size={10} className="text-gray-400" /> {t('contracts.contract')} #{record.contractNumber}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="p-4 border-t border-gray-100 flex-shrink-0">
                  <button onClick={() => setExpandedApt(null)} className="w-full py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors text-sm">
                    {t('archive.closeHistory')}
                  </button>
                </div>
              </div>
            </div>
          )
        })()}
      </>
    )
  }

  // ─── Property Card (inline, archive-specific) ─────────────
  const ArchivePropertyCard = ({ item }) => {
    const propData = item.propertyData

    let images = []
    const rawImages = propData.images || propData.image_urls
    if (Array.isArray(rawImages)) {
      images = rawImages
    } else if (typeof rawImages === 'string') {
      try { images = JSON.parse(rawImages) } catch (e) { images = [] }
    }
    if (images.length === 0 && (propData.image || propData.main_image)) {
      images = [propData.image || propData.main_image]
    }
    if (images.length === 0) images = ['/placeholder-property.jpg']

    const currentIndex = getCardImageIndex(propData.id)
    const currentImage = images[currentIndex]
    const favorited = isFavorite(propData.id, user?.id) && user?.role !== 'super_admin'

    const ownerHistory = item.ownerHistory || []
    const latestSale = ownerHistory.length > 0
      ? ownerHistory[ownerHistory.length - 1]
      : ((propData.ownerName || propData.owner_name) && (propData.ownerPhone || propData.owner_phone) ? {
        ownerName: propData.ownerName || propData.owner_name,
        ownerPhone: propData.ownerPhone || propData.owner_phone,
        soldPrice: propData.price,
        soldDate: propData.updatedAt || propData.dateAdded || propData.created_at
      } : null)

    const isRent = propData.listingStatus === 'rented'
    const typeColor = getTypeColor(propData.type)

    // ── Perspective logic ─────────────────────────────────────────────────────────
    // Determine if the viewer (ownerId) is the PRIMARY owner (buyer/tenant: owner_id)
    // or the SECONDARY party (seller/landlord: seller_owner_id).
    //
    //  SALE archived:  owner_id = BUYER,     seller_owner_id = SELLER
    //  RENT archived:  owner_id = LANDLORD,  seller_owner_id = TENANT
    //
    // The "Record" box shows the OPPOSITE party so both sides see useful info.
    const viewerIsPrimaryOwner = ownerId && String(propData.owner_id ?? '') === String(ownerId)

    let recordLabel, recordName, recordPhone
    if (isRent) {
      if (viewerIsPrimaryOwner) {
        // Viewer = LANDLORD → show TENANT
        recordLabel = t('archive.tenant') || 'Tenant'
        recordName  = latestSale?.ownerName
        recordPhone = latestSale?.ownerPhone
      } else {
        // Viewer = TENANT → show LANDLORD
        recordLabel = t('archive.landlord') || 'Landlord'
        recordName  = propData.ownerName
        recordPhone = propData.ownerPhone
      }
    } else {
      if (viewerIsPrimaryOwner) {
        // Viewer = BUYER → show SELLER
        recordLabel = t('archive.seller') || 'Seller'
        recordName  = propData.sellerOwner?.name || t('archive.originalSeller') || 'Original Seller'
        recordPhone = propData.sellerOwner?.phone || ''
      } else {
        // Viewer = SELLER → show BUYER
        recordLabel = t('archive.buyer') || 'Buyer'
        recordName  = latestSale?.ownerName
        recordPhone = latestSale?.ownerPhone
      }
    }

    return (
      <div className={`rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 group flex flex-col h-full border-2 ${isRent ? 'bg-blue-50/30 border-blue-300/60' : 'bg-rose-50/30 border-rose-300/60'}`}>
        {/* Image Section */}
        <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
          <img
            src={currentImage}
            alt={propData.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
            onClick={() => images.length > 0 && setGalleryView({ images, imageIndex: currentIndex, propertyId: propData.id })}
          />

          {images.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prevCardImage(propData.id, images.length) }}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronLeft size={18} className="text-gray-700" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextCardImage(propData.id, images.length) }}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronRight size={18} className="text-gray-700" />
              </button>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1">
                {images.slice(0, 5).map((_, idx) => (
                  <span key={idx} className={`w-1.5 h-1.5 rounded-full transition-colors ${idx === currentIndex ? 'bg-white' : 'bg-white/50'}`} />
                ))}
              </div>
            </>
          )}

          {/* Status Badge */}
          <div className="absolute top-3 left-3">
            {isRent ? (
              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-blue-600 text-white shadow-md">
                {t('status.rented').toUpperCase()}
              </span>
            ) : (
              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-rose-600 text-white shadow-md">
                {t('status.sold').toUpperCase()}
              </span>
            )}
          </div>

          <button
            onClick={() => images.length > 0 && setGalleryView({ images, imageIndex: currentIndex, propertyId: propData.id })}
            className="absolute bottom-3 right-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Maximize2 size={14} className="text-gray-700" />
          </button>
        </div>

        {/* Content Section */}
        <div className={`p-2 flex flex-col flex-1 ${isRent ? 'bg-blue-50/20' : 'bg-rose-50/20'}`}>
          <div className="flex items-baseline justify-between mb-0.5 flex-wrap gap-1">
            <div className="flex items-baseline gap-1">
              <span className="text-[15px] 2xl:text-lg font-bold text-gray-900 leading-tight">
                ${(latestSale ? parseFloat(latestSale.soldPrice) : (propData.price || 0)).toLocaleString()}
              </span>
            </div>
            <span className="text-[8px] 2xl:text-[10px] font-semibold px-1 py-0.5 rounded border uppercase tracking-tight whitespace-nowrap" style={{ color: typeColor, backgroundColor: hexToRgba(typeColor, 0.08), borderColor: hexToRgba(typeColor, 0.25) }}>
              {t(`property.${propData.type?.toLowerCase()}`)}
            </span>
          </div>

          <h3 className="text-[12px] 2xl:text-sm font-bold text-gray-900 mb-0.5 line-clamp-1 leading-tight">{propData.title}</h3>

          {propData.parentListing && (
            <div className="mb-1 px-1.5 py-0.5 bg-blue-50/50 border border-blue-100 rounded text-[9px] text-blue-600 flex items-center gap-1">
              <Building size={9} />
              <span>{t('property.building')}: {propData.parentListing.title}</span>
            </div>
          )}

          <div className="flex items-center text-[10px] 2xl:text-[12px] text-gray-500 mb-1 truncate">
            <MapPin className="mr-0.5 flex-shrink-0 text-gray-400 w-2.5 h-2.5 2xl:w-3.5 2xl:h-3.5" />
            <span className="truncate">{propData.city || t('property.locationNA')}</span>
          </div>

          {user?.role === 'super_admin' && (
            <div className="mb-2 px-1.5 py-1 bg-blue-50/50 rounded-lg border border-blue-100/50 flex items-center gap-1.5">
              <Users size={12} className="text-blue-500" />
              <span className="text-[10px] 2xl:text-xs font-black text-blue-700 uppercase tracking-tight truncate">
                {propData.added_by_name || t('archive.systemAdded') || 'SYSTEM'}
              </span>
            </div>
          )}

          <div className="flex items-center gap-1.5 text-[10px] 2xl:text-[12px] text-gray-600 mb-1 pb-1 border-b border-gray-50">
            {propData.type !== 'Building' && propData.bedrooms > 0 && (
              <div className="flex items-center gap-0.5">
                <Bed className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
                <span>{propData.bedrooms}</span>
              </div>
            )}
            {propData.type !== 'Building' && propData.bathrooms > 0 && (
              <div className="flex items-center gap-0.5 ps-1 border-is border-gray-100">
                <Bath className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
                <span>{propData.bathrooms}</span>
              </div>
            )}
            {propData.area > 0 && (
              <div className="flex items-center gap-0.5 pl-1 border-l border-gray-100 ml-1">
                <Square className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
                <span>{propData.area}m²</span>
              </div>
            )}
          </div>

          {/* Sale History */}
          {latestSale && (
            <div
              onClick={() => setExpandedProperty(propData.id)}
              className={`mb-2 rounded-lg border overflow-hidden cursor-pointer transition-shadow hover:shadow-md ${isRent ? 'border-blue-200' : 'border-rose-200'}`}
            >
              <div className={`px-2 py-1 flex items-center justify-between ${isRent ? 'bg-blue-600' : 'bg-rose-600'}`}>
                <span className="text-[9px] font-bold text-white uppercase tracking-wider flex items-center gap-1">
                  <FileText size={9} /> {isRent ? t('archive.rentalRecord') : t('archive.saleRecord')}
                </span>
                <span className="text-[9px] text-white/80 font-medium flex items-center gap-1">
                  {formatDate(latestSale.soldDate)}
                  {ownerHistory.length > 1 && (
                    <span className="bg-white/20 px-1 py-0.5 rounded text-[8px]">{ownerHistory.length}</span>
                  )}
                </span>
              </div>
              <div className={`p-2 space-y-1.5 ${isRent ? 'bg-blue-50/50' : 'bg-rose-50/50'}`}>
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] text-gray-500 font-medium">{recordLabel}</p>
                    <p className="text-[12px] 2xl:text-[13px] font-bold text-gray-900 truncate">{recordName}</p>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    <p className="text-[10px] text-gray-500 font-medium">{t('property.price')}</p>
                    <p className={`text-[12px] 2xl:text-[13px] font-bold ${isRent ? 'text-blue-700' : 'text-rose-700'}`}>${parseFloat(latestSale.soldPrice || 0).toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[11px] text-gray-600">
                    <Phone size={10} className="text-gray-400" />
                    <span className="font-medium">{recordPhone}</span>
                  </div>
                  {latestSale.contractNumber && (
                    <span className={`text-[9px] font-bold ${isRent ? 'text-blue-600' : 'text-rose-600'} bg-white px-1.5 py-0.5 rounded border ${isRent ? 'border-blue-200' : 'border-rose-200'}`}>#{latestSale.contractNumber}</span>
                  )}
                </div>
                <div className="flex items-center justify-end">
                  <span className={`text-[9px] font-semibold ${isRent ? 'text-blue-500' : 'text-rose-500'}`}>{t('actions.viewDetails')} →</span>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between gap-1 mt-auto">
            <div className="flex items-center gap-0.5 ml-auto">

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
                  className="relative p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  title={t('tooltips.viewBuildingDashboard')}
                >
                  <Building size={15} />
                  {(propData.apartment_listings_count > 0 || propData.type === 'Building') && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-blue-600 text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                      {propData.apartment_listings_count || (propData.items ? propData.items.length : 0)}
                    </span>
                  )}
                </button>
              )}
              {propData.addedBy === user?.id && user?.role !== 'super_admin' && can('restore_listings') && (
                <button
                  onClick={(e) => { e.stopPropagation(); handleRestoreClick(propData.id) }}
                  className="p-1.5 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                  title={t('archive.restore')}
                >
                  <RotateCcw size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ─── Building Archive Group Card ──────────────────────────
  const BuildingArchiveGroupCard = ({ group }) => {
    const images = group.images || []
    const currentIndex = getCardImageIndex(group.id)
    const currentImage = (images && images.length > 0) ? images[currentIndex] : '/placeholder-building.jpg'
    const favorited = isFavorite(group.id, user?.id) && user?.role !== 'super_admin'

    const ownerHistory = group.salesHistory || []
    const latestSale = ownerHistory.length > 0 ? ownerHistory[0] : null

    return (
      <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 group flex flex-col h-full">
        <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
          <img
            src={currentImage}
            alt={group.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
            onClick={() => images.length > 0 && setGalleryView({ images, imageIndex: currentIndex, propertyId: group.id })}
          />

          {images.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prevCardImage(group.id, images.length) }}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronLeft size={18} className="text-gray-700" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextCardImage(group.id, images.length) }}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronRight size={18} className="text-gray-700" />
              </button>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1">
                {images.slice(0, 5).map((_, idx) => (
                  <span key={idx} className={`w-1.5 h-1.5 rounded-full transition-colors ${idx === currentIndex ? 'bg-white' : 'bg-white/50'}`} />
                ))}
                {images.length > 5 && <span className="text-white text-xs ml-1">+{images.length - 5}</span>}
              </div>
            </>
          )}

          <div className="absolute top-3 left-3 right-3 flex justify-between items-start">
            <div className="flex flex-col gap-1">
              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-red-600 text-white flex items-center gap-1 shadow">
                🏷️ {t('archive.archived')}
              </span>
            </div>
          </div>

          <button
            onClick={() => images.length > 0 && setGalleryView({ images, imageIndex: currentIndex, propertyId: group.id })}
            className="absolute bottom-3 right-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Maximize2 size={14} className="text-gray-700" />
          </button>
        </div>

        <div className="p-2 sm:p-3 flex flex-col flex-1 bg-white">
          <div className="flex items-baseline justify-between mb-1.5 flex-wrap gap-1">
            <span className="text-[9px] 2xl:text-[11px] font-semibold px-1.5 py-0.5 rounded border uppercase tracking-tight whitespace-nowrap" style={{ color: getTypeColor('Building'), backgroundColor: hexToRgba(getTypeColor('Building'), 0.08), borderColor: hexToRgba(getTypeColor('Building'), 0.25) }}>{t('property.building') || 'BUILDING'}</span>
          </div>

          <h3 className="text-[13px] 2xl:text-base font-bold text-gray-900 mb-1 line-clamp-1 leading-tight">{group.title}</h3>

          <div className="flex items-center text-[11px] 2xl:text-[13px] text-gray-500 mb-2 truncate">
            <MapPin className="mr-1 flex-shrink-0 text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
            <span className="truncate">{group.address || group.city}</span>
          </div>

          {user?.role === 'super_admin' && (
            <div className="mb-2 px-2 py-1.5 bg-blue-50/50 rounded-lg border border-blue-100/50 flex items-center gap-2">
              <Users size={14} className="text-blue-500" />
              <span className="text-[11px] 2xl:text-xs font-black text-blue-700 uppercase tracking-tight truncate">
                {group.items?.[0]?.propertyData?.added_by_name || t('archive.systemAdded') || 'SYSTEM'}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2 text-[11px] 2xl:text-[13px] text-gray-600 mb-2.5 pb-2 border-b border-gray-50">
            {group.area > 0 && (
              <div className="flex items-center gap-0.5 ml-0">
                <Square className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
                <span>{group.area}m²</span>
              </div>
            )}
          </div>

          {latestSale ? (
            <div
              onClick={() => setExpandedProperty(group.id)}
              className="mb-3 rounded-lg border border-rose-200 overflow-hidden cursor-pointer transition-shadow hover:shadow-md"
            >
              <div className="px-2 py-1 flex items-center justify-between bg-rose-600">
                <span className="text-[9px] font-bold text-white uppercase tracking-wider flex items-center gap-1">
                  <FileText size={9} /> {t('archive.saleRecord')}
                </span>
                <span className="text-[9px] text-white/80 font-medium flex items-center gap-1">
                  {formatDate(latestSale.soldDate)}
                  {ownerHistory.length > 1 && (
                    <span className="bg-white/20 px-1 py-0.5 rounded text-[8px]">{ownerHistory.length}</span>
                  )}
                </span>
              </div>
              <div className="p-2 space-y-1.5 bg-rose-50/50">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] text-gray-500 font-medium">{t('archive.buyer')}</p>
                    <p className="text-[12px] 2xl:text-[13px] font-bold text-gray-900 truncate">{latestSale.ownerName}</p>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    <p className="text-[10px] text-gray-500 font-medium">{t('property.price')}</p>
                    <p className="text-[12px] 2xl:text-[13px] font-bold text-rose-700">${parseFloat(latestSale.soldPrice || 0).toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[11px] text-gray-600">
                    <Phone size={10} className="text-gray-400" />
                    <span className="font-medium">{latestSale.ownerPhone}</span>
                  </div>
                  <span className="text-[9px] font-semibold text-rose-500">{t('actions.viewDetails')} →</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="mb-3 bg-gray-50 p-2 rounded-lg border border-gray-100">
              <div className="flex items-center gap-1.5 mb-0.5">
                <div className="w-2 h-2 rounded-full bg-primary/60"></div>
                <p className="text-[12px] 2xl:text-[14px] font-bold text-gray-900 truncate">{group.ownerName}</p>
              </div>
              <p className="text-[11px] 2xl:text-[13px] text-primary font-semibold pl-3">{group.ownerPhone}</p>
            </div>
          )}

          <div className="flex items-center justify-between gap-1 mt-auto">
            <div className="flex items-center gap-0.5 ml-auto">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedBuilding({ id: group.id, title: group.title, type: 'Building', items: group.items });
                  setApartmentCount(group.items.length);
                  setShowApartmentsModal(true);
                }}
                className="relative p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title={t('property.apartments')}
              >
                <Building size={15} />
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-blue-600 text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                  {group.archivedApartmentCount || group.items.length}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ─── List View Item ───────────────────────────────────────
  const ArchivePropertyListItem = ({ item }) => {
    if (item.isGroup) {
      return (
        <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all p-4 flex gap-4 border border-gray-100">
          <div className="relative w-32 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
            <img src={item.image} className="w-full h-full object-cover" alt="" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between mb-1">
              <h3 className="font-bold text-gray-900 truncate">{item.title}</h3>
              <span className="px-2 py-0.5 bg-red-50 text-red-600 text-[10px] font-bold rounded uppercase">{t('archive.buildingFolder')}</span>
            </div>
            <p className="text-xs text-gray-500 flex items-center gap-1 mb-2">
              <MapPin size={12} /> {item.city}
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setSelectedBuilding({ id: item.id, title: item.title, type: 'Building' });
                  setApartmentCount(item.items.length);
                  setShowApartmentsModal(true);
                }}
                className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold"
              >
                <Layers size={14} />
                {item.items.length} {t('archive.archivedApartments')}
              </button>
            </div>
          </div>
        </div>
      )
    }

    const propData = item.propertyData
    const images = propData.images || [propData.image]
    const currentImage = images[0]
    const ownerHistory = item.ownerHistory || []
    const latestSale = ownerHistory.length > 0
      ? ownerHistory[ownerHistory.length - 1]
      : (propData.ownerName && propData.ownerPhone ? {
        ownerName: propData.ownerName,
        ownerPhone: propData.ownerPhone,
        soldPrice: propData.price,
        soldDate: propData.updatedAt || propData.dateAdded
      } : null)
    const hasMutipleSales = ownerHistory.length > 1
    const typeColor = getTypeColor(propData.type)

    return (
      <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all p-4 flex gap-4">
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
                🏠 {t('archive.rented') || 'Rent'}
              </span>
            ) : (
              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white">
                🏷️ {t('archive.soldBadge') || 'Sold'}
              </span>
            )
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-2 mb-0.5">
                <h3 className="font-semibold text-gray-900 truncate flex-1 min-w-0">{propData.title}</h3>
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight flex-shrink-0 whitespace-nowrap" style={{ color: typeColor, backgroundColor: hexToRgba(typeColor, 0.08), borderColor: hexToRgba(typeColor, 0.25) }}>{t(`property.${propData.type?.toLowerCase()}`)}</span>
              </div>
              <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                <MapPin size={12} /> {propData.city}
                {user?.role === 'super_admin' && (
                  <div className="flex items-center gap-1.5 mt-1">
                    <Users size={11} className="text-blue-500" />
                    <span className="text-[10px] font-black text-blue-700 uppercase tracking-tight truncate">
                      {propData.added_by_name || t('archive.systemAdded') || 'SYSTEM'}
                    </span>
                  </div>
                )}
              </p>
              {propData.parentListing && (
                <p className="text-xs text-blue-600 flex items-center gap-1 mt-1">
                  <Building size={11} />
                  <span>{t('property.apartment')}: {propData.parentListing.title}</span>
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
                  {t('archive.viewSales', { count: ownerHistory.length }) || `View ${ownerHistory.length} Sales`}
                </button>
              )}
            </div>
          )}
        </div>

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

  // ═══════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════
  return (
    <div className="bg-gray-50 rounded-2xl">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 rounded-t-2xl">
        <div className="px-4 sm:px-6 py-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
            <div>
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4 text-white" />
                </div>
                {t('archive.title')}
                {ownerName && <span className="text-sm font-medium text-gray-400 ml-1">— {ownerName}</span>}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {totalArchived === 1
                  ? t('archive.singleSoldCount')
                  : t('archive.soldCount', { count: totalArchived })}
              </p>
            </div>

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

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder={t('archive.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value) }}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors"
              />
            </div>
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl flex-shrink-0">
              {[
                { value: 'all', label: t('archive.filterAll') || 'All', cls: 'bg-white text-gray-700' },
                { value: 'sold', label: '🏷️ ' + (t('archive.filterSold') || 'Sold'), cls: 'bg-emerald-500 text-white' },
                { value: 'rent', label: '🏠 ' + (t('archive.filterRent') || 'Rent'), cls: 'bg-blue-500 text-white' },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => { setTypeFilter(opt.value) }}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${typeFilter === opt.value ? opt.cls + ' shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 sm:px-6 py-2">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
          </div>
        ) : groupedData.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-emerald-100 rounded-full">
              <ShoppingBag className="w-8 h-8 text-emerald-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">{t('archive.noSales')}</h3>
            <p className="text-gray-500">{t('archive.noSalesDesc')}</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className={viewMode === 'grid'
              ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6 sm:gap-8"
              : "space-y-4"}>
              {groupedData.map(item => {
                if (item.isGroup) {
                  return viewMode === 'grid'
                    ? <BuildingArchiveGroupCard key={item.id} group={item} />
                    : <ArchivePropertyListItem key={item.id} item={item} />
                } else {
                  return viewMode === 'grid'
                    ? <ArchivePropertyCard key={item.propertyId} item={item} />
                    : <ArchivePropertyListItem key={item.propertyId} item={item} />
                }
              })}
            </div>
            {totalArchived > 0 && (
              <InfiniteScrollSentinel
                sentinelRef={sentinelRef}
                isLoading={isFetching}
                hasMore={hasMore}
                total={totalArchived}
                loadedCount={filteredProperties.length}
              />
            )}
          </div>
        )}
      </div>

      {/* Sale History Modal */}
      {expandedProperty && (() => {
        const archived = filteredProperties.find(a => a.propertyId === expandedProperty)
        const buildingGroup = groupedData.find(g => g.isGroup && g.id === expandedProperty)

        if (!archived && !buildingGroup) return null

        if (buildingGroup) {
          const ownerHistory = buildingGroup.salesHistory || []
          if (ownerHistory.length === 0) return null

          return (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4" onClick={() => setExpandedProperty(null)}>
              <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
                <div className="px-5 py-4 flex items-center justify-between rounded-t-2xl bg-rose-600">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-white truncate">{buildingGroup.title}</h2>
                    <p className="text-[11px] text-white/70 flex items-center gap-1 mt-0.5">
                      <MapPin size={11} /> {buildingGroup.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="bg-white/20 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                      {ownerHistory.length} {t('archive.records')}
                    </span>
                    <button onClick={() => setExpandedProperty(null)} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors">
                      <X size={18} className="text-white" />
                    </button>
                  </div>
                </div>

                <div className="overflow-y-auto max-h-[280px] p-4 space-y-3">
                  {ownerHistory.map((owner, idx) => {
                    const isCurrent = idx === 0
                    return (
                      <div key={idx} className={`rounded-xl border overflow-hidden transition-all ${isCurrent ? 'border-rose-200 shadow-sm' : 'border-gray-200'}`}>
                        <div className={`px-3 py-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider ${isCurrent ? 'bg-rose-50 text-rose-700' : 'bg-gray-50 text-gray-500'}`}>
                          <span className="flex items-center gap-1.5">
                            {isCurrent && <span className="w-1.5 h-1.5 rounded-full animate-pulse bg-rose-500" />}
                            {isCurrent ? t('archive.currentOwner') : `${t('archive.previousOwner')} #${idx + 1}`}
                          </span>
                          <span className="flex items-center gap-1 text-gray-400 font-medium normal-case">
                            <Calendar size={10} /> {formatDate(owner.soldDate)}
                          </span>
                        </div>
                        <div className="px-3 py-2.5 bg-white">
                          <div className="flex items-center justify-between">
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold text-gray-900 truncate">{owner.ownerName}</p>
                              <p className="text-[12px] text-gray-500 flex items-center gap-1 mt-0.5">
                                <Phone size={11} className="text-gray-400" /> {owner.ownerPhone}
                              </p>
                            </div>
                            <div className="text-right flex-shrink-0 ml-3">
                              <p className="text-[10px] text-gray-400 font-medium">{t('archive.salePrice')}</p>
                              <p className={`text-base font-extrabold ${isCurrent ? 'text-rose-700' : 'text-gray-700'}`}>
                                ${parseFloat(owner.soldPrice).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="p-4 border-t border-gray-100 flex-shrink-0">
                  <button onClick={() => setExpandedProperty(null)} className="w-full py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors text-sm">
                    {t('archive.closeHistory')}
                  </button>
                </div>
              </div>
            </div>
          )
        }

        const propData = archived.propertyData
        const ownerHistory = archived.ownerHistory || []
        const isRent = propData.listingStatus === 'rented'

        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4" onClick={() => setExpandedProperty(null)}>
            <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
              <div className={`px-5 py-4 flex items-center justify-between rounded-t-2xl ${isRent ? 'bg-blue-600' : 'bg-rose-600'}`}>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-white truncate">{propData.title}</h2>
                  <p className="text-[11px] text-white/70 flex items-center gap-1 mt-0.5">
                    <MapPin size={11} /> {propData.city}
                    {user?.role === 'super_admin' && propData.added_by_name && (
                      <span className="ml-2 bg-white/15 px-1.5 py-0.5 rounded text-[9px] font-bold">{propData.added_by_name}</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="bg-white/20 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                    {ownerHistory.length} {t('archive.records')}
                  </span>
                  <button onClick={() => setExpandedProperty(null)} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors">
                    <X size={18} className="text-white" />
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto max-h-[280px] p-4 space-y-3">
                {/* Counter-party info banner — show counter-party to the secondary participant */}
                {(() => {
                  // Determine who the viewer is in this transaction
                  const isViewerSeller = propData.seller_owner_id && String(propData.seller_owner_id) === String(ownerId);
                  
                  if (!isViewerSeller) return null; // Only show banner if viewer is the secondary party
                  
                  // Viewer IS the seller/tenant, so show the buyer/landlord
                  const counterName = isRent ? propData.owner?.name : propData.owner?.name;
                  const counterPhone = isRent ? propData.owner?.phone : propData.owner?.phone;
                  const counterLabel = isRent ? (t('archive.landlord') || 'Landlord') : (t('archive.buyer') || 'Buyer');
                  
                  if (!counterName) return null;
                  return (
                    <div className={`p-3 rounded-xl border flex items-center gap-3 ${isRent ? 'bg-indigo-50 border-indigo-200' : 'bg-amber-50 border-amber-200'}`}>
                      <User size={16} className={isRent ? 'text-indigo-600 shrink-0' : 'text-amber-600 shrink-0'} />
                      <div className="min-w-0">
                        <p className={`text-[9px] font-black uppercase tracking-widest ${isRent ? 'text-indigo-600' : 'text-amber-600'}`}>{counterLabel}</p>
                        <p className="text-sm font-bold text-gray-900 truncate">{counterName}</p>
                        {counterPhone && <p className="text-[11px] text-gray-500">{counterPhone}</p>}
                      </div>
                    </div>
                  )
                })()}
                {ownerHistory.slice().reverse().map((owner, idx) => {
                  const isCurrent = idx === 0
                  const isOwnerRent = owner.transactionType === 'rent'
                  return (
                    <div key={idx} className={`rounded-xl border overflow-hidden transition-all ${isCurrent ? (isOwnerRent ? 'border-blue-200 shadow-sm' : 'border-rose-200 shadow-sm') : 'border-gray-200'}`}>
                      <div className={`px-3 py-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider ${isCurrent ? (isOwnerRent ? 'bg-blue-50 text-blue-700' : 'bg-rose-50 text-rose-700') : 'bg-gray-50 text-gray-500'}`}>
                        <span className="flex items-center gap-1.5">
                          {isCurrent && <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isOwnerRent ? 'bg-blue-500' : 'bg-rose-500'}`} />}
                          {isOwnerRent ? (isCurrent ? t('archive.currentTenant') : `${t('archive.previousTenant')} #${ownerHistory.length - idx}`) : (isCurrent ? t('archive.currentOwner') : `${t('archive.previousOwner')} #${ownerHistory.length - idx}`)}
                        </span>
                        <span className="flex items-center gap-1 text-gray-400 font-medium normal-case">
                          <Calendar size={10} /> {formatDate(owner.soldDate)}
                        </span>
                      </div>
                      <div className="px-3 py-2.5 bg-white">
                        <div className="flex items-center justify-between">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-gray-900 truncate">{owner.ownerName}</p>
                            <p className="text-[12px] text-gray-500 flex items-center gap-1 mt-0.5">
                              <Phone size={11} className="text-gray-400" /> {owner.ownerPhone}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0 ml-3">
                            <p className="text-[10px] text-gray-400 font-medium">{isOwnerRent ? t('archive.rentPrice') : t('archive.salePrice')}</p>
                            <p className={`text-base font-extrabold ${isCurrent ? (isOwnerRent ? 'text-blue-700' : 'text-rose-700') : 'text-gray-700'}`}>
                              ${parseFloat(owner.soldPrice).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        {(owner.contractNumber || owner.transactionType) && (
                          <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-100">
                            {owner.transactionType && (
                              <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${isOwnerRent ? 'bg-blue-100 text-blue-700' : 'bg-rose-100 text-rose-700'}`}>
                                {isOwnerRent ? t('archive.rentBadge') : t('archive.saleBadge')}
                              </span>
                            )}
                            {owner.contractNumber && (
                              <span className="text-[10px] font-bold text-gray-600 flex items-center gap-1">
                                <FileText size={10} className="text-gray-400" /> {t('contracts.contract')} #{owner.contractNumber}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="p-4 border-t border-gray-100 flex-shrink-0">
                <button onClick={() => setExpandedProperty(null)} className="w-full py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors text-sm">
                  {t('archive.closeHistory')}
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* Restore Modal */}
      {showRestoreModal && (() => {
        const restoringProp = archivedProperties?.find(p => p.propertyId === restorePropertyId)
          || (selectedBuilding?.items?.find(i => i.propertyId === restorePropertyId))
        const propData = restoringProp?.propertyData
        // Determine if the current viewer is the secondary party (seller / tenant)
        const isSecondaryParty = propData?.seller_owner_id && String(propData.seller_owner_id) === String(ownerId)
        const listingStatus = propData?.listingStatus || propData?.listing_status

        return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4" onClick={closeRestoreModal}>
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
                <RotateCcw className="w-6 h-6 text-emerald-600" />
                {t('archive.restore')}
              </h2>
              <button
                onClick={closeRestoreModal}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-6">
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl mb-4">
                <p className="text-xs font-bold text-emerald-800 uppercase tracking-widest mb-1">{t('archive.restoringProperty')}</p>
                <p className="text-sm font-black text-emerald-900 line-clamp-1">
                  {propData?.title || t('archive.selectedProperty')}
                </p>
              </div>

              {/* Info banner: explain who will receive the restored listing */}
              {isSecondaryParty && (
                <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl mb-4">
                  <p className="text-xs font-bold text-blue-800 mb-1">
                    {listingStatus === 'archived'
                      ? (t('archive.restoredToBuyer') || 'This listing was sold. When restored it will become active for the buyer.')
                      : (t('archive.restoredToLandlord') || 'This listing was rented. When restored it will become active for the original owner.')}
                  </p>
                </div>
              )}

              <div className="space-y-4">
                <div className="relative">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">{t('archive.newSellingPrice')}</label>
                  <div className="relative">
                    <DollarSign size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="number"
                      autoFocus
                      value={restoreData.price}
                      onChange={(e) => setRestoreData({ ...restoreData, price: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-xl outline-none transition-all font-bold text-lg text-gray-900 placeholder:text-gray-300"
                      placeholder={t('placeholders.price')}
                    />
                  </div>
                </div>

                {!restoreData.isRentalRestore && (
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">
                      {t('owners.newOwner') || 'NEW OWNER (BUYER)'}
                    </label>
                    {restoreData.selectedOwner ? (
                      <div className="flex items-center gap-2 px-3 py-2.5 bg-primary/5 border border-primary/10 rounded-xl">
                        <User size={14} className="text-primary shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-gray-900 truncate">{restoreData.selectedOwner.name}</p>
                          {(restoreData.selectedOwner.default_phone || restoreData.selectedOwner.phone) && (
                            <p className="text-xs text-gray-500 truncate">{restoreData.selectedOwner.default_phone || restoreData.selectedOwner.phone}</p>
                          )}
                        </div>
                        <button type="button" onClick={() => setShowOwnerSelectionModal(true)} className="shrink-0 text-xs font-bold text-primary hover:underline px-1">
                          {t('actions.change') || 'Change'}
                        </button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => setShowOwnerSelectionModal(true)} className="w-full py-2.5 px-4 border-2 border-dashed border-gray-200 rounded-xl text-sm font-bold text-gray-400 hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-2">
                        <User size={15} />
                        {t('forms.searchOwner') || 'Select owner…'}
                      </button>
                    )}
                    <p className="text-xs text-gray-500 mt-1">{t('archive.changeIfNeeded') || 'Change buyer name if needed or confirm to proceed'}</p>
                  </div>
                )}

                {restoreData.isRentalRestore && (
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">
                      {t('archive.landlord') || 'LANDLORD (ORIGINAL OWNER)'}
                    </label>
                    {restoreData.selectedOwner ? (
                      <div className="flex items-center gap-2 px-3 py-2.5 bg-primary/5 border border-primary/10 rounded-xl">
                        <User size={14} className="text-primary shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-gray-900 truncate">{restoreData.selectedOwner.name}</p>
                          {(restoreData.selectedOwner.default_phone || restoreData.selectedOwner.phone) && (
                            <p className="text-xs text-gray-500 truncate">{restoreData.selectedOwner.default_phone || restoreData.selectedOwner.phone}</p>
                          )}
                        </div>
                        <button type="button" onClick={() => setShowOwnerSelectionModal(true)} className="shrink-0 text-xs font-bold text-primary hover:underline px-1">
                          {t('actions.change') || 'Change'}
                        </button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => setShowOwnerSelectionModal(true)} className="w-full py-2.5 px-4 border-2 border-dashed border-gray-200 rounded-xl text-sm font-bold text-gray-400 hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-2">
                        <User size={15} />
                        {t('forms.searchOwner') || 'Select owner…'}
                      </button>
                    )}
                    <p className="text-xs text-gray-500 mt-1">{t('archive.landlordNameInfo') || 'Landlord name from rental record'}</p>
                  </div>
                )}
              </div>
            </div>

            {restoreError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-xs font-bold text-red-800">{restoreError}</p>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                onClick={closeRestoreModal}
                className="flex-1 px-4 py-3 text-gray-500 font-black text-xs uppercase tracking-widest hover:bg-gray-50 rounded-xl transition-colors"
              >
                {t('actions.cancel')}
              </button>
              <button
                onClick={handleRestoreSubmit}
                disabled={!restoreData.price || !restoreData.selectedOwner || isRestoring}
                className="flex-[2] px-4 py-3 bg-emerald-600 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-emerald-700 shadow-lg shadow-emerald-100 disabled:opacity-50 disabled:shadow-none transition-all flex items-center justify-center gap-2"
              >
                {isRestoring ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>{t('archive.restoringProperty')}</span>
                  </>
                ) : (
                  <>
                    <RotateCcw size={16} />
                    {t('archive.restore')}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
        )
      })()}

      <OwnerSelectionModal
        open={showOwnerSelectionModal}
        onClose={() => setShowOwnerSelectionModal(false)}
        onSelect={(owner) => {
          setRestoreData(prev => ({ ...prev, selectedOwner: owner }))
          setShowOwnerSelectionModal(false)
        }}
        t={t}
        preSelected={restoreData.selectedOwner}
      />

      {/* Image Gallery Modal */}
      {galleryView && (() => {
        let images = []
        if (galleryView.images) {
          images = galleryView.images
        } else {
          const archived = archivedProperties.find(item => item.propertyId === galleryView.propertyId)
            || (selectedBuilding?.items?.find(i => i.propertyId === galleryView.propertyId))
            || { propertyData: filteredProperties.find(p => p.propertyData?.id === galleryView.propertyId)?.propertyData }

          const propData = archived?.propertyData || archived
          if (!propData) return null
          images = propData.images || [propData.image]
        }

        if (!images || images.length === 0 || !images[0]) return null
        const currentImage = images[galleryView.imageIndex]

        return (
          <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[9999999] p-4 animate-in fade-in" onClick={closeGallery}>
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
                  {apartmentCount !== null ? apartmentCount : '...'} units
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
