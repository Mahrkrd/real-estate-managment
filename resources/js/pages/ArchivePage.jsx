import { useEffect, useState, useMemo, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { usePropertyStore, useLanguageStore } from '../lib/data'
import { getTypeColor, hexToRgba } from '../utils/listingTypeColors'
import { apiClient } from '../lib/api'
import InfiniteScrollSentinel from '../components/InfiniteScrollSentinel'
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
  Eye,
  Archive,
  Users,
  Compass,
  Trash2
} from 'lucide-react'
import OwnerSelectionModal from '../components/OwnerSelectionModal'

export default function SalesArchivePage() {
  const navigate = useNavigate()
  const { user, can } = useAuthStore()
  const { t, dir } = useLanguageStore()
  const isRtl = dir === 'rtl'
  const { archivedProperties, getArchivedProperties, restoreProperty, fetchArchivedProperties, deleteProperty, toggleFavorite, isFavorite } = usePropertyStore()
  const refreshListings = usePropertyStore(state => state.refreshListings)

  // ... state ...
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
    selectedOwner: null,
    isRentalRestore: false
  })
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [isFetching, setIsFetching] = useState(false)
  const [typeFilter, setTypeFilter] = useState('all') // 'all', 'sold', 'rent'
  const [totalItems, setTotalItems] = useState(0)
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

  const [detailPropertyId, setDetailPropertyId] = useState(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletePropertyId, setDeletePropertyId] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleViewOnMap = (property) => {
    const lat = property.lat
    const lng = property.lng
    if (lat && lng) {
      navigate(`/map?lat=${lat}&lng=${lng}&zoom=16`)
    }
  }

  const { fetchArchivedProperties: fetchArchivedPropertiesFromStore, isLoading, totalArchived } = usePropertyStore()

  // Reset when filters/search change
  useEffect(() => {
    setFilteredProperties([])
    setCurrentPage(1)
    setHasMore(true)
    setTotalItems(0)
  }, [searchTerm, typeFilter, refreshListings])

  const fetchData = useCallback(async (pageNum = 1) => {
    if (!user || isFetching) return
    setIsFetching(true)
    try {
      const result = await fetchArchivedPropertiesFromStore({
        page: pageNum,
        per_page: itemsPerPage,
        search: searchTerm,
        listing_status: typeFilter === 'all' ? 'archived,rented' : (typeFilter === 'sold' ? 'archived' : 'rented'),
        sort_by: 'created_at',
        sort_order: 'desc'
      })
      const newData = (result.data || []).map(p => ({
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
      setFilteredProperties(prev => pageNum === 1 ? newData : [...prev, ...newData])
      setTotalItems(result.total || 0)
      setCurrentPage(pageNum)
      const lastPage = result.lastPage || result.last_page || Math.ceil((result.total || 0) / itemsPerPage)
      setHasMore(pageNum < lastPage && newData.length > 0)
    } catch (error) {
      console.error('Failed to fetch archived properties:', error)
    } finally {
      setIsFetching(false)
    }
  }, [user, searchTerm, typeFilter, isFetching, fetchArchivedPropertiesFromStore])

  const fetchMore = useCallback(() => {
    if (!isFetching && hasMore) {
      fetchData(currentPage + 1)
    }
  }, [isFetching, hasMore, currentPage, fetchData])

  const { sentinelRef } = useInfiniteScroll({ fetchMore, hasMore, isLoading: isFetching })

  // Initial load
  useEffect(() => {
    fetchData(1)
  }, [user, searchTerm, typeFilter, refreshListings]) // eslint-disable-line react-hooks/exhaustive-deps

  // Calculate stats based on total from server where possible, or current set
  useEffect(() => {
    setStats(prev => ({
      ...prev,
      totalSales: totalItems || totalArchived
    }))
  }, [totalItems, totalArchived])

  // Search and filters handled server-side now

  // Group properties by building for better archive organization
  const groupedData = useMemo(() => {
    const buildings = {}
    const standalones = []
    const buildingIdsWithApartments = new Set()

    // First pass: identify all buildings that have apartment entries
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

    // Second pass: add standalones (exclude buildings that are just auto-archived parents)
    filteredProperties.forEach(item => {
      const parent = item.propertyData.parentListing
      if (!parent) {
        // Skip buildings that already appear as group headers (they were auto-archived when all apts were sold)
        if (item.propertyData.type === 'Building' && buildingIdsWithApartments.has(item.propertyData.id)) {
          return
        }
        standalones.push(item)
      }
    })

    // Merge into one sorted list for unified grid
    const all = [
      ...Object.values(buildings).map(b => ({ ...b, isGroup: true })),
      ...standalones.map(s => ({ ...s, isStandalone: true }))
    ]

    // Sort by latest activity (newest first)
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

  const openDeleteModal = (id) => {
    setDeletePropertyId(id)
    setShowDeleteModal(true)
  }

  const handleDeleteListing = async () => {
    if (!deletePropertyId) return
    setIsDeleting(true)
    try {
      await deleteProperty(deletePropertyId)
      setFilteredProperties(prev => prev.filter(p => p.propertyId !== deletePropertyId))
    } catch (e) {
      // error handled by store
    } finally {
      setIsDeleting(false)
      setShowDeleteModal(false)
      setDeletePropertyId(null)
    }
  }

  const handleRestoreClick = (propertyId) => {
    const archived = filteredProperties.find(a => a.propertyId === propertyId)
      || (selectedBuilding?.items?.find(i => i.propertyId === propertyId))
    const propData = archived?.propertyData
    const ownerHistory = archived?.ownerHistory || []
    const isRent = propData?.listingStatus === 'rented' || propData?.listing_status === 'rented'

    let preSelectedOwner = null
    if (isRent) {
      preSelectedOwner = {
        id: propData?.owner_id,
        name: propData?.owner?.name || propData?.ownerName || propData?.owner_name || '',
        phone: propData?.owner?.phone || propData?.owner?.default_phone || propData?.ownerPhone || propData?.owner_phone || ''
      }
    } else {
      const latestTransaction = ownerHistory.length > 0 ? ownerHistory[ownerHistory.length - 1] : null
      if (latestTransaction) {
        preSelectedOwner = {
          id: null,
          name: latestTransaction.ownerName || '',
          phone: latestTransaction.ownerPhone || ''
        }
      } else {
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

  const [isRestoring, setIsRestoring] = useState(false)
  const [restoreError, setRestoreError] = useState('')
  const [showOwnerSelectionModal, setShowOwnerSelectionModal] = useState(false)

  const handleRestoreSubmit = async () => {
    if (!restorePropertyId || !restoreData.price || !restoreData.selectedOwner) return

    setIsRestoring(true)
    setRestoreError('')
    try {
      const owner = restoreData.selectedOwner
      const isRentalRestore = restoreData.isRentalRestore
      if (isRentalRestore) {
        await apiClient.put(`/listings/${restorePropertyId}`, {
          listing_status: 'available',
          price: parseFloat(restoreData.price)
        })
      } else {
        await restoreProperty(
          restorePropertyId,
          restoreData.price,
          owner.name,
          owner.default_phone || owner.phone,
          owner.id
        )
      }
      const restoredId = restorePropertyId
      setShowRestoreModal(false)
      setRestorePropertyId(null)
      setRestoreData({ price: '', selectedOwner: null, isRentalRestore: false })

      // Optimistically remove the restored item from the archive list immediately
      setArchivedProperties(prev => prev.filter(p => p.propertyId !== restoredId))
      setFilteredProperties(prev => prev.filter(p => p.propertyId !== restoredId))

      // Instantly remove restored item from currently open building dashboard (if any)
      if (selectedBuilding && selectedBuilding.items) {
        const newItems = selectedBuilding.items.filter(i => i.propertyId !== restoredId)
        if (newItems.length === 0) {
          setShowApartmentsModal(false)
          setSelectedBuilding(null)
        } else {
          setSelectedBuilding(prev => ({ ...prev, items: newItems }))
        }
      }

      // Notify Listings page to instantly re-fetch so the restored item reappears on the list immediately
      usePropertyStore.getState().triggerListingsRefresh()
    } catch (e) {
      console.error('Restore failed:', e)
      setRestoreError(e?.message || t('errors.failedRestoreProperty'))
    } finally {
      setIsRestoring(false)
    }
  }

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
    let images = []
    if (galleryView.images) {
      images = galleryView.images
    } else {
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
    let images = []
    if (galleryView.images) {
      images = galleryView.images
    } else {
      const property = archivedProperties.find(item => item.propertyId === galleryView.propertyId)
      const propData = property?.propertyData || property
      if (!propData) return
      images = propData.images || [propData.image]
    }
    if (images.length === 0) return
    const newIndex = (galleryView.imageIndex + 1) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const closeGallery = () => {
    setGalleryView(null)
  }
  const closeRestoreModal = () => {
    setShowRestoreModal(false)
    setRestorePropertyId(null)
    setRestoreData({ price: '', selectedOwner: null, isRentalRestore: false })
  }

  const formatDate = (dateStr) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  const ApartmentsModalContent = ({ building, onCountUpdate }) => {
    const { fetchApartmentsPaginated } = usePropertyStore()
    const [apartments, setApartments] = useState([])
    const [loading, setLoading] = useState(true)
    const [expandedApt, setExpandedApt] = useState(null)
    const [detailAptId, setDetailAptId] = useState(null)
    const [aptImageZoom, setAptImageZoom] = useState(null) // { images, index }

    useEffect(() => {
      const load = async () => {
        try {
          // Fetch ALL archived/rented apartments for this building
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
        {detailAptId && (() => {
          const detailApt = apartments.find(a => a.id === detailAptId)
          if (!detailApt) return null
          const isAptRentDetail = detailApt.listingStatus === 'rented'
          const historyDetail = detailApt.salesHistory || []
          const latestRecordDetail = historyDetail.length > 0 ? historyDetail[historyDetail.length - 1] : null
          return createPortal(
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[999999] p-4" onClick={() => setDetailAptId(null)}>
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="relative aspect-[16/9] overflow-hidden bg-gray-100">
                  {detailApt.images?.[0] ? (
                    <img src={detailApt.images[0]} alt={detailApt.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><Building size={32} className="text-gray-200" /></div>
                  )}
                  <div className="absolute top-2.5 start-2.5">
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full shadow ${isAptRentDetail ? 'bg-blue-600 text-white' : 'bg-rose-600 text-white'}`}>
                      {isAptRentDetail ? t('status.rented') : t('status.sold')}
                    </span>
                  </div>
                  <button onClick={() => setDetailAptId(null)} className="absolute top-2 end-2 w-7 h-7 flex items-center justify-center bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors">
                    <X size={14} />
                  </button>
                </div>
                <div className="p-4 space-y-3">
                  <h3 className="text-base font-bold text-gray-900">{detailApt.title}</h3>
                  {detailApt.price > 0 && (
                    <div className="flex items-baseline gap-1">
                      <span className="text-xl font-bold text-gray-900">${detailApt.price?.toLocaleString()}</span>
                      {detailApt.status === 'Rent' && <span className="text-xs text-gray-400">{t('property.month')}</span>}
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-2">
                    {detailApt.bedrooms > 0 && (
                      <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                        <Bed size={16} className="text-gray-400 mb-1" /><span className="text-sm font-bold">{detailApt.bedrooms}</span><span className="text-[10px] text-gray-500">{t('property.beds')}</span>
                      </div>
                    )}
                    {detailApt.bathrooms > 0 && (
                      <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                        <Bath size={16} className="text-gray-400 mb-1" /><span className="text-sm font-bold">{detailApt.bathrooms}</span><span className="text-[10px] text-gray-500">{t('property.baths')}</span>
                      </div>
                    )}
                    {detailApt.area > 0 && (
                      <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                        <Square size={16} className="text-gray-400 mb-1" /><span className="text-sm font-bold">{detailApt.area}</span><span className="text-[10px] text-gray-500">m²</span>
                      </div>
                    )}
                  </div>
                  {latestRecordDetail ? (
                    <div
                      onClick={() => { setDetailAptId(null); setExpandedApt(detailApt.id) }}
                      className={`rounded-lg border overflow-hidden cursor-pointer transition-shadow hover:shadow-md ${isAptRentDetail ? 'border-blue-200' : 'border-rose-200'}`}
                    >
                      <div className={`px-2 py-1 flex items-center justify-between ${isAptRentDetail ? 'bg-blue-600' : 'bg-rose-600'}`}>
                        <span className="text-[9px] font-bold text-white uppercase tracking-wider flex items-center gap-1">
                          <FileText size={9} /> {(latestRecordDetail.transaction_type || latestRecordDetail.transactionType) === 'rent' ? t('archive.rentalRecord') : t('archive.saleRecord')}
                        </span>
                        <span className="text-[9px] text-white/80 font-medium flex items-center gap-1">
                          {formatDate(latestRecordDetail.sold_date || latestRecordDetail.soldDate)}
                          {historyDetail.length > 1 && <span className="bg-white/20 px-1 py-0.5 rounded text-[8px]">{historyDetail.length}</span>}
                        </span>
                      </div>
                      <div className={`p-2 space-y-1.5 ${isAptRentDetail ? 'bg-blue-50/50' : 'bg-rose-50/50'}`}>
                        <div className="flex items-center justify-between">
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] text-gray-500 font-medium">{isAptRentDetail ? t('archive.tenant') : t('archive.buyer')}</p>
                            <p className="text-[12px] font-bold text-gray-900 truncate">{latestRecordDetail.owner_name || latestRecordDetail.ownerName}</p>
                          </div>
                          <div className="text-right flex-shrink-0 ml-2">
                            <p className="text-[10px] text-gray-500 font-medium">{t('property.price')}</p>
                            <p className={`text-[12px] font-bold ${isAptRentDetail ? 'text-blue-700' : 'text-rose-700'}`}>${parseFloat(latestRecordDetail.sold_price || latestRecordDetail.soldPrice || 0).toLocaleString()}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-gray-600">
                          <Phone size={10} className="text-gray-400" />
                          <span className="font-medium">{latestRecordDetail.owner_phone || latestRecordDetail.ownerPhone}</span>
                        </div>
                      </div>
                    </div>
                  ) : (detailApt.ownerName && (
                    <div className="bg-gradient-to-r from-slate-50 to-blue-50/40 rounded-xl border border-gray-100 p-3 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Users size={16} className="text-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-gray-900 truncate">{detailApt.ownerName}</p>
                        {detailApt.ownerPhone && <a href={`tel:${detailApt.ownerPhone}`} className="text-xs text-primary font-medium flex items-center gap-1 mt-0.5 hover:underline"><Phone size={11} /> {detailApt.ownerPhone}</a>}
                      </div>
                    </div>
                  ))}
                  {user?.role !== 'super_admin' && detailApt.addedBy === user?.id && (
                    <button onClick={() => { setDetailAptId(null); setShowApartmentsModal(false); handleRestoreClick(detailApt.id) }}
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 bg-emerald-500 text-white hover:bg-emerald-600 rounded-xl transition-colors text-sm font-bold">
                      <RotateCcw size={15} />
                      {t('archive.restore')}
                    </button>
                  )}
                  {user?.role !== 'super_admin' && detailApt.addedBy === user?.id && can('delete_listings') && (
                    <button onClick={() => { setDetailAptId(null); setShowApartmentsModal(false); openDeleteModal(detailApt.id) }}
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 bg-red-500 text-white hover:bg-red-600 rounded-xl transition-colors text-sm font-bold">
                      <Trash2 size={15} />
                      {t('actions.delete') || 'Delete'}
                    </button>
                  )}
                </div>
              </div>
            </div>,
            document.body
          )
        })()}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {apartments.map((apt) => {
            const isAptRent = apt.listingStatus === 'rented'
            return (
              <div key={apt.id} className={`bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md border transition-all duration-200 flex flex-col ${isAptRent ? 'border-blue-100' : 'border-rose-100'}`}>
                <div className="relative aspect-[16/10] overflow-hidden bg-gray-100 cursor-pointer" onClick={() => apt.images?.length > 0 && setAptImageZoom({ images: apt.images, index: 0 })}>
                  {apt.images?.[0] ? (
                    <img src={apt.images[0]} alt={apt.title} className="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><Building size={24} className="text-gray-200" /></div>
                  )}
                  <div className="absolute top-2 start-2">
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full shadow ${isAptRent ? 'bg-blue-600 text-white' : 'bg-rose-600 text-white'}`}>
                      {isAptRent ? t('status.rented').toUpperCase() : t('status.sold').toUpperCase()}
                    </span>
                  </div>
                </div>
                <div className="px-3 pt-2.5 pb-3 flex flex-col flex-1">
                  <h3 className="text-sm font-semibold text-gray-900 line-clamp-1 mb-1">{apt.title}</h3>
                  {apt.price > 0 && (
                    <div className="flex items-baseline gap-1 mb-2">
                      <span className="text-base font-bold text-gray-900">${apt.price?.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="mt-auto flex items-center justify-end gap-1">
                    <button onClick={() => setDetailAptId(apt.id)} className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-100 rounded-lg transition-all" title={t('actions.viewDetails') || 'Details'}>
                      <Eye size={13} />
                    </button>
                    {user?.role !== 'super_admin' && apt.addedBy === user?.id && can('delete_listings') && (
                      <button onClick={() => { openDeleteModal(apt.id) }} className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all" title={t('actions.delete') || 'Delete'}>
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Apartment Image Lightbox */}
        {aptImageZoom && createPortal(
          <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[9999999] p-4" onClick={() => setAptImageZoom(null)}>
            <button onClick={() => setAptImageZoom(null)} className="absolute top-5 right-5 w-11 h-11 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-10">
              <X size={22} />
            </button>
            <div className="relative w-full h-full flex items-center justify-center" onClick={e => e.stopPropagation()}>
              {aptImageZoom.images.length > 1 && (
                <>
                  <button
                    onClick={() => setAptImageZoom(prev => ({ ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length }))}
                    className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-10`}
                  >
                    <ChevronLeft size={28} className={isRtl ? 'rotate-180' : ''} />
                  </button>
                  <button
                    onClick={() => setAptImageZoom(prev => ({ ...prev, index: (prev.index + 1) % prev.images.length }))}
                    className={`absolute ${isRtl ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-10`}
                  >
                    <ChevronRight size={28} className={isRtl ? 'rotate-180' : ''} />
                  </button>
                </>
              )}
              <img
                src={aptImageZoom.images[aptImageZoom.index]}
                alt="zoom"
                className="max-h-[90vh] max-w-full object-contain shadow-2xl rounded-sm select-none"
                draggable={false}
              />
              {aptImageZoom.images.length > 1 && (
                <div className="absolute bottom-5 left-1/2 -translate-x-1/2 px-4 py-2 bg-black/60 backdrop-blur-md text-white/90 text-sm font-bold rounded-full border border-white/10">
                  {aptImageZoom.index + 1} / {aptImageZoom.images.length}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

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
                {/* Modal Header */}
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

                {/* Records List */}
                <div className="overflow-y-auto max-h-[280px] p-4 space-y-3">
                  {history.slice().reverse().map((record, idx) => {
                    const isCurrent = idx === 0
                    const isRecordRent = record.transactionType === 'rent'
                    return (
                      <div key={idx} className={`rounded-xl border overflow-hidden transition-all ${isCurrent ? (isRecordRent ? 'border-blue-200 shadow-sm' : 'border-rose-200 shadow-sm') : 'border-gray-200'}`}>
                        {/* Record Header */}
                        <div className={`px-3 py-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider ${isCurrent ? (isRecordRent ? 'bg-blue-50 text-blue-700' : 'bg-rose-50 text-rose-700') : 'bg-gray-50 text-gray-500'}`}>
                          <span className="flex items-center gap-1.5">
                            {isCurrent && <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isRecordRent ? 'bg-blue-500' : 'bg-rose-500'}`} />}
                            {isRecordRent ? (isCurrent ? t('archive.currentTenant') : `${t('archive.previousTenant')} #${history.length - idx}`) : (isCurrent ? t('archive.currentOwner') : `${t('archive.previousOwner')} #${history.length - idx}`)}
                          </span>
                          <span className="flex items-center gap-1 text-gray-400 font-medium normal-case">
                            <Calendar size={10} /> {formatDate(record.soldDate)}
                          </span>
                        </div>
                        {/* Record Body */}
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
                                  <FileText size={10} className="text-gray-400" /> {t('contracts.title')} #{record.contractNumber}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Modal Footer */}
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

  // Property Card Component (Matched to Listings PropertyCard)
  const PropertyCard = ({ item }) => {
    const propData = item.propertyData

    // Robust image handling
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

    // Fallback image if still empty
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
    const hasMutipleSales = ownerHistory.length > 1
    const typeColor = getTypeColor(propData.type)

    return (
      <div className={`rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 group flex flex-col h-full border-2 ${isRent ? 'bg-blue-50/30 border-blue-300/60' : 'bg-rose-50/30 border-rose-300/60'}`}>
        {/* Image Section */}
        <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
          <img
            src={currentImage}
            alt={propData.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
            onClick={() => handleOpenImageGallery(propData.id, currentIndex)}
          />

          {/* Navigation */}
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

          {/* Expand Button */}
          <button
            onClick={() => handleOpenImageGallery(propData.id, currentIndex)}
            className="absolute bottom-3 right-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Maximize2 size={14} className="text-gray-700" />
          </button>
        </div>

        {/* Content Section */}
        <div className={`p-2 flex flex-col flex-1 ${isRent ? 'bg-blue-50/20' : 'bg-rose-50/20'}`}>
          {/* Price + Type Badge */}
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

          {/* Parent Building badge */}
          {propData.parentListing && (
            <div className="mb-1 px-1.5 py-0.5 bg-blue-50/50 border border-blue-100 rounded text-[9px] text-blue-600 flex items-center gap-1">
              <Building size={9} />
              <span>{t('property.building')}: {propData.parentListing.title}</span>
            </div>
          )}

          {/* Location */}
          <div className="flex items-center text-[10px] 2xl:text-[12px] text-gray-500 mb-1 truncate">
            <MapPin className="mr-0.5 flex-shrink-0 text-gray-400 w-2.5 h-2.5 2xl:w-3.5 2xl:h-3.5" />
            <span className="truncate">{propData.city || t('property.locationNA')}</span>
          </div>

          {/* Managed By (Super Admin ONLY) */}
          {user?.role === 'super_admin' && (
            <div className="mb-2 px-1.5 py-1 bg-blue-50/50 rounded-lg border border-blue-100/50 flex items-center gap-1.5">
              <Users size={12} className="text-blue-500" />
              <span className="text-[10px] 2xl:text-xs font-black text-blue-700 uppercase tracking-tight truncate">
                {propData.added_by_name || t('messages.system')}
              </span>
            </div>
          )}

          {/* Beds / Baths / Area */}
          <div className="flex items-center gap-1.5 text-[10px] 2xl:text-[12px] text-gray-600 mb-1 pb-1 border-b border-gray-50">
            {propData.type !== 'Building' && propData.bedrooms > 0 && (
              <div className="flex items-center gap-0.5">
                <Bed className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
                <span>{propData.bedrooms}</span>
              </div>
            )}
            {propData.type !== 'Building' && propData.bathrooms > 0 && (
              <div className="flex items-center gap-0.5 ps-1 border-s border-gray-100">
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

          {/* Inline Sale History */}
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
                    <p className="text-[10px] text-gray-500 font-medium">{isRent ? t('archive.tenant') : t('archive.buyer')}</p>
                    <p className="text-[12px] 2xl:text-[13px] font-bold text-gray-900 truncate">{latestSale.ownerName}</p>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    <p className="text-[10px] text-gray-500 font-medium">{t('property.price')}</p>
                    <p className={`text-[12px] 2xl:text-[13px] font-bold ${isRent ? 'text-blue-700' : 'text-rose-700'}`}>${parseFloat(latestSale.soldPrice || 0).toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[11px] text-gray-600">
                    <Phone size={10} className="text-gray-400" />
                    <span className="font-medium">{latestSale.ownerPhone}</span>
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
          <div className="flex items-center justify-end gap-1 mt-auto">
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
                className="relative p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title={t('tooltips.viewBuildingDashboard')}
              >
                <Building size={13} />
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
                className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                title={t('archive.restore')}
              >
                <RotateCcw size={13} />
              </button>
            )}
            {propData.addedBy === user?.id && user?.role !== 'super_admin' && can('delete_listings') && (
              <button
                onClick={(e) => { e.stopPropagation(); openDeleteModal(propData.id) }}
                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title={t('actions.delete') || 'Delete'}
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Building Archive Group Card Component
  const BuildingArchiveGroupCard = ({ group }) => {
    const images = group.images || []
    const currentIndex = getCardImageIndex(group.id)
    const currentImage = (images && images.length > 0) ? images[currentIndex] : '/placeholder-building.jpg'
    const favorited = isFavorite(group.id, user?.id) && user?.role !== 'super_admin'
    
    // Sales history
    const ownerHistory = group.salesHistory || []
    const latestSale = ownerHistory.length > 0 ? ownerHistory[0] : null

    return (
      <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 group flex flex-col h-full border border-gray-100/80">
        {/* Image Section */}
        <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
          <img
            src={currentImage}
            alt={group.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
            onClick={() => handleOpenImageGallery(group.id, currentIndex)}
          />

          {/* Image Navigation */}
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
            <div className="flex flex-col gap-1">
              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-red-600 text-white flex items-center gap-1 shadow">
                🏷️ {t('archive.archived')}
              </span>
            </div>

          </div>

          {/* Expand Button */}
          <button
            onClick={() => handleOpenImageGallery(group.id, currentIndex)}
            className="absolute bottom-3 right-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Maximize2 size={14} className="text-gray-700" />
          </button>
        </div>

        {/* Content Section */}
        <div className="px-3 pt-2.5 pb-3 flex flex-col flex-1 bg-white min-h-[220px]">
          {/* Title + Type */}
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <h3 className="text-sm font-semibold text-gray-900 line-clamp-1 leading-snug flex-1 min-w-0">{group.title}</h3>
            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight flex-shrink-0 whitespace-nowrap" style={{ color: getTypeColor('Building'), backgroundColor: hexToRgba(getTypeColor('Building'), 0.08), borderColor: hexToRgba(getTypeColor('Building'), 0.25) }}>{t('property.building') || 'BUILDING'}</span>
          </div>

          {/* Key info chips */}
          <div className="flex items-center gap-1.5 flex-wrap mb-2">
            <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5">
              <Users size={10} className="text-gray-400" />
              <span className="font-medium truncate max-w-[120px]">{group.ownerName || '—'}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 border border-blue-100 rounded-md px-1.5 py-0.5">
              <Building size={10} /> {group.archivedApartmentCount || group.items?.length || 0} {t('property.apartments')?.toLowerCase() || 'units'}
            </span>
          </div>

          {/* Managed By (Super Admin ONLY) */}
          {user?.role === 'super_admin' && (
            <div className="flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50/60 border border-blue-100/60 rounded-md px-1.5 py-0.5 mb-2">
              <Users size={10} className="text-blue-400 flex-shrink-0" />
              <span className="font-medium truncate">{group.items?.[0]?.propertyData?.added_by_name || t('messages.system')}</span>
            </div>
          )}



          {/* Actions */}
          <div className="flex items-center justify-end gap-1 mt-auto">
            {/* Show Apartments Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedBuilding({ id: group.id, title: group.title, type: 'Building', items: group.items });
                setApartmentCount(group.items.length);
                setShowApartmentsModal(true);
              }}
              className="relative p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title={t('property.apartments')}
            >
              <Building size={13} />
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-blue-600 text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                {group.archivedApartmentCount || group.items.length}
              </span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // List View Component
  const PropertyListItem = ({ item }) => {
    // Check if it's a group or a property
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
      <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all p-3 flex gap-3 border border-gray-100/80">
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
                🏠 {t('archive.rented') || 'Rent'}
              </span>
            ) : (
              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white">
                🏷️ {t('archive.soldBadge') || 'Sold'}
              </span>
            )
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Row 1: Title + type */}
          <div className="flex items-center gap-1.5 mb-1">
            <h3 className="text-sm font-semibold text-gray-900 truncate">{propData.title}</h3>
            <span className="text-[9px] font-semibold text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded-md border border-gray-100 uppercase tracking-tight flex-shrink-0">{t(`property.${propData.type?.toLowerCase()}`)}</span>
          </div>

          {/* Parent Building badge */}
          {propData.parentListing && (
            <div className="flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 border border-blue-100 rounded-md px-1.5 py-0.5 mb-1 w-fit">
              <Building size={9} />
              <span className="font-medium">{propData.parentListing.title}</span>
            </div>
          )}

          {/* Row 2: Price + owner chip */}
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            <span className="text-base font-bold text-gray-900">
              ${latestSale ? parseFloat(latestSale.soldPrice).toLocaleString() : (propData.price || 0).toLocaleString()}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5">
              <Users size={10} className="text-gray-400" />
              <span className="font-medium truncate max-w-[120px]">{latestSale?.ownerName || propData.ownerName || '—'}</span>
            </span>
            {/* Managed By (Super Admin) */}
            {user?.role === 'super_admin' && (
              <span className="inline-flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 border border-blue-100 rounded-md px-1.5 py-0.5">
                <Users size={10} className="text-blue-400" />
                <span className="font-medium">{propData.added_by_name || t('messages.system')}</span>
              </span>
            )}
          </div>



          {/* Actions row */}
          <div className="flex items-center justify-end gap-1 mt-auto">
            {propData.addedBy === user?.id && user?.role !== 'super_admin' && can('restore_listings') && (
              <button
                onClick={() => handleRestoreClick(propData.id)}
                className="px-2.5 py-1 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors text-[11px] font-medium flex items-center gap-1"
              >
                <RotateCcw size={12} />
                {t('actions.restore') || 'Restore'}
              </button>
            )}
            {propData.addedBy === user?.id && user?.role !== 'super_admin' && can('delete_listings') && (
              <button
                onClick={() => openDeleteModal(propData.id)}
                className="px-2.5 py-1 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors text-[11px] font-medium flex items-center gap-1"
                title={t('actions.delete') || 'Delete'}
              >
                <Trash2 size={12} />
                {t('actions.delete') || 'Delete'}
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-2">
          {/* Title */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
            <div>
              <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4 text-white" />
                </div>
                {t('archive.title')}
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                {totalArchived === 1
                  ? t('archive.singleSoldCount')
                  : t('archive.soldCount', { count: totalArchived })}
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
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <div className="relative flex-1">
              <Search size={16} className={`absolute ${isRtl ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-gray-400`} />
              <input
                type="text"
                placeholder={t('archive.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full ${isRtl ? 'pr-10 pl-4' : 'pl-10 pr-4'} py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors`}
              />
            </div>
            {/* Sold / Rent filter */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl flex-shrink-0">
              {[
                { value: 'all', label: t('archive.filterAll') || 'All', cls: 'bg-white text-gray-700' },
                { value: 'sold', label: '🏷️ ' + (t('archive.filterSold') || 'Sold'), cls: 'bg-emerald-500 text-white' },
                { value: 'rent', label: '🏠 ' + (t('archive.filterRent') || 'Rent'), cls: 'bg-blue-500 text-white' },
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
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-2">
        {groupedData.length === 0 && !isLoading ? (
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
          <div className="space-y-6">
            <div className={viewMode === 'grid'
              ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6 sm:gap-8"
              : "space-y-4"}>
              {(() => {
                const paginatedItems = groupedData

                return paginatedItems.map(item => {
                  if (item.isGroup) {
                    return viewMode === 'grid'
                      ? <BuildingArchiveGroupCard key={item.id} group={item} />
                      : <PropertyListItem key={item.id} item={item} />
                  } else {
                    return viewMode === 'grid'
                      ? <PropertyCard key={item.propertyId} item={item} />
                      : <PropertyListItem key={item.propertyId} item={item} />
                  }
                })
              })()}
            </div>
            <InfiniteScrollSentinel
              sentinelRef={sentinelRef}
              isLoading={isFetching}
              hasMore={hasMore}
              total={totalItems}
              loadedCount={filteredProperties.length}
            />
          </div>
        )}
      </div>

      {/* Sale History Modal */}
      {expandedProperty && (() => {
        // Check if it's a building group or a property
        const archived = filteredProperties.find(a => a.propertyId === expandedProperty)
        const buildingGroup = groupedData.find(g => g.isGroup && g.id === expandedProperty)
        
        if (!archived && !buildingGroup) return null
        
        // Handle building group
        if (buildingGroup) {
          const ownerHistory = buildingGroup.salesHistory || []
          if (ownerHistory.length === 0) return null
          
          return (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4" onClick={() => setExpandedProperty(null)}>
              <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
                {/* Modal Header */}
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

                {/* Records List */}
                <div className="overflow-y-auto max-h-[280px] p-4 space-y-3">
                  {ownerHistory.map((owner, idx) => {
                    const isCurrent = idx === 0
                    return (
                      <div key={idx} className={`rounded-xl border overflow-hidden transition-all ${isCurrent ? 'border-rose-200 shadow-sm' : 'border-gray-200'}`}>
                        {/* Record Header */}
                        <div className={`px-3 py-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider ${isCurrent ? 'bg-rose-50 text-rose-700' : 'bg-gray-50 text-gray-500'}`}>
                          <span className="flex items-center gap-1.5">
                            {isCurrent && <span className="w-1.5 h-1.5 rounded-full animate-pulse bg-rose-500" />}
                            {isCurrent ? t('archive.currentOwner') : `${t('archive.previousOwner')} #${idx + 1}`}
                          </span>
                          <span className="flex items-center gap-1 text-gray-400 font-medium normal-case">
                            <Calendar size={10} /> {formatDate(owner.soldDate)}
                          </span>
                        </div>
                        {/* Record Body */}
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

                {/* Modal Footer */}
                <div className="p-4 border-t border-gray-100 flex-shrink-0">
                  <button onClick={() => setExpandedProperty(null)} className="w-full py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors text-sm">
                    {t('archive.closeHistory')}
                  </button>
                </div>
              </div>
            </div>
          )
        }
        
        // Handle property (existing logic)
        const propData = archived.propertyData
        const ownerHistory = archived.ownerHistory || []
        const isRent = propData.listingStatus === 'rented'

        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4" onClick={() => setExpandedProperty(null)}>
            <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
              {/* Modal Header */}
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

              {/* Records List */}
              <div className="overflow-y-auto max-h-[280px] p-4 space-y-3">
                {ownerHistory.slice().reverse().map((owner, idx) => {
                  const isCurrent = idx === 0
                  const isOwnerRent = owner.transactionType === 'rent'
                  return (
                    <div key={idx} className={`rounded-xl border overflow-hidden transition-all ${isCurrent ? (isOwnerRent ? 'border-blue-200 shadow-sm' : 'border-rose-200 shadow-sm') : 'border-gray-200'}`}>
                      {/* Record Header */}
                      <div className={`px-3 py-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider ${isCurrent ? (isOwnerRent ? 'bg-blue-50 text-blue-700' : 'bg-rose-50 text-rose-700') : 'bg-gray-50 text-gray-500'}`}>
                        <span className="flex items-center gap-1.5">
                          {isCurrent && <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isOwnerRent ? 'bg-blue-500' : 'bg-rose-500'}`} />}
                          {isOwnerRent ? (isCurrent ? t('archive.currentTenant') : `${t('archive.previousTenant')} #${ownerHistory.length - idx}`) : (isCurrent ? t('archive.currentOwner') : `${t('archive.previousOwner')} #${ownerHistory.length - idx}`)}
                        </span>
                        <span className="flex items-center gap-1 text-gray-400 font-medium normal-case">
                          <Calendar size={10} /> {formatDate(owner.soldDate)}
                        </span>
                      </div>
                      {/* Record Body */}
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

              {/* Modal Footer */}
              <div className="p-4 border-t border-gray-100 flex-shrink-0">
                <button onClick={() => setExpandedProperty(null)} className="w-full py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors text-sm">
                  {t('archive.closeHistory')}
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* Restore Modal - Mini & Focus on Price */}
      {showRestoreModal && (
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
                  {archivedProperties?.find(p => p.id === restorePropertyId)?.title || archivedProperties?.find(p => p.propertyId === restorePropertyId)?.propertyData?.title || t('archive.selectedProperty')}
                </p>
              </div>

              <div className="space-y-4">
                <div className="relative">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">{t('archive.newSellingPrice')}</label>
                  <div className="relative">
                    <DollarSign size={18} className={`absolute ${isRtl ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-gray-400`} />
                    <input
                      type="number"
                      autoFocus
                      value={restoreData.price}
                      onChange={(e) => setRestoreData({ ...restoreData, price: e.target.value })}
                      className={`w-full ${isRtl ? 'pr-10 pl-4' : 'pl-10 pr-4'} py-3 bg-gray-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-xl outline-none transition-all font-bold text-lg text-gray-900 placeholder:text-gray-300`}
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
                    <span>{t('archive.restoringProperty')}...</span>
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
      )}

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
                    className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-14 h-14 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-50`}
                  >
                    <ChevronLeft size={32} className={isRtl ? 'rotate-180' : ''} />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleNextImage() }}
                    className={`absolute ${isRtl ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 w-14 h-14 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-50`}
                  >
                    <ChevronRight size={32} className={isRtl ? 'rotate-180' : ''} />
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

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[999999] p-4" onClick={() => !isDeleting && setShowDeleteModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">{t('actions.delete') || 'Delete Listing'}</h3>
                <p className="text-sm text-gray-500">{t('messages.deleteConfirm') || 'This action cannot be undone.'}</p>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors text-sm disabled:opacity-50"
              >
                {t('actions.cancel') || 'Cancel'}
              </button>
              <button
                onClick={handleDeleteListing}
                disabled={isDeleting}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-700 transition-colors text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>{t('messages.deleting') || 'Deleting...'}</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={15} />
                    {t('actions.delete') || 'Delete'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}


    </div>
  )
}

