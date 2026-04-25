import { useState, useEffect, useMemo, useCallback } from 'react'
import { usePropertyStore, useLanguageStore } from '../lib/data'
import OwnerSelectionModal from './OwnerSelectionModal'
import { getTypeColor, hexToRgba } from '../utils/listingTypeColors'
import InfiniteScrollSentinel from './InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'
import {
  Archive,
  Search,
  LayoutGrid,
  List,
  Home,
  DollarSign,
  Calendar,
  Phone,
  RotateCcw,
  Trash2,
  Building,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  History,
  X,
  Maximize2,
  MapPin,
  Square,
  Bed,
  Bath,
  Heart,
  FileText,
  Layers,
  Users,
  User,
} from 'lucide-react'

export default function ProjectArchiveTab({
  project,
  user,
  t,
  can,
  canEdit,
  onRestoreListing,
  onDeleteListing,
  onContractClick,
  isFavorite,
  toggleFavorite,
}) {
  const [searchTerm, setSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [viewMode, setViewMode] = useState('grid')
  const [visibleCount, setVisibleCount] = useState(12)
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [galleryView, setGalleryView] = useState(null)
  const [expandedProperty, setExpandedProperty] = useState(null)
  const [showRestoreModal, setShowRestoreModal] = useState(false)
  const [restoreTarget, setRestoreTarget] = useState(null)
  const [restoreData, setRestoreData] = useState({ price: '', selectedOwner: null, isRentalRestore: false })
  const [isRestoring, setIsRestoring] = useState(false)
  const [restoreError, setRestoreError] = useState('')
  const [showOwnerSelectionModal, setShowOwnerSelectionModal] = useState(false)
  const { dir } = useLanguageStore()
  const isRtl = dir === 'rtl'
  const itemsPerPage = 12
  const [showApartmentsModal, setShowApartmentsModal] = useState(false)
  const [selectedBuilding, setSelectedBuilding] = useState(null)

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  const { fetchArchivedProperties } = usePropertyStore()

  // Fetch archived listings for this project from the API — same approach as the main archive page.
  // We do NOT read from project.buildings[].listings because that field only contains active items.
  // Instead we call /listings?project_id=X&listing_status=archived,rented which returns every
  // archived/rented listing (including building apartments) with parentListing already populated.
  const [rawArchived, setRawArchived] = useState([])
  const [archiveLoading, setArchiveLoading] = useState(false)

  const loadArchived = useCallback(async () => {
    if (!project?.id) return
    setArchiveLoading(true)
    try {
      const result = await fetchArchivedProperties({ project_id: project.id, per_page: -1 })
      const items = (result?.data || []).map(p => ({
        propertyId: p.id,
        propertyData: p,
        ownerHistory: (p.salesHistory || []).map(s => ({
          ownerName: s.owner_name || s.ownerName || '',
          ownerPhone: s.owner_phone || s.ownerPhone || '',
          soldPrice: s.sold_price || s.soldPrice || 0,
          soldDate: s.sold_date || s.soldDate || '',
          contractNumber: s.contract_number || s.contractNumber || null,
          transactionType: s.transaction_type || s.transactionType || 'sale',
        })),
      }))
      setRawArchived(items)
    } catch (e) {
      console.error('Failed to load project archived listings', e)
    } finally {
      setArchiveLoading(false)
    }
  }, [project?.id])

  useEffect(() => { loadArchived() }, [loadArchived])

  // allArchived = raw API results already sorted newest first
  const allArchived = useMemo(() => {
    return [...rawArchived].sort((a, b) =>
      new Date(b.propertyData.updatedAt || b.propertyData.updated_at || b.propertyData.createdAt || b.propertyData.created_at || 0) -
      new Date(a.propertyData.updatedAt || a.propertyData.updated_at || a.propertyData.createdAt || a.propertyData.created_at || 0)
    )
  }, [rawArchived])

  const filteredArchived = useMemo(() => {
    let filtered = allArchived
    if (typeFilter !== 'all') {
      filtered = filtered.filter(item => {
        const ls = item.propertyData.listingStatus || item.propertyData.listing_status
        if (typeFilter === 'sold') return ls === 'archived'
        if (typeFilter === 'rent') return ls === 'rented'
        return true
      })
    }
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase()
      filtered = filtered.filter(item =>
        item.propertyData.title?.toLowerCase().includes(q) ||
        item.propertyData.ownerName?.toLowerCase().includes(q) ||
        item.propertyData.type?.toLowerCase().includes(q) ||
        item.propertyData._parentBuildingName?.toLowerCase().includes(q)
      )
    }
    return filtered
  }, [allArchived, typeFilter, searchTerm])

  useEffect(() => { setVisibleCount(10) }, [searchTerm, typeFilter])

  const stats = useMemo(() => {
    const soldCount = allArchived.filter(i => (i.propertyData.listingStatus || i.propertyData.listing_status) === 'archived').length
    const rentedCount = allArchived.filter(i => (i.propertyData.listingStatus || i.propertyData.listing_status) === 'rented').length
    const totalRevenue = allArchived.reduce((sum, item) => {
      const h = item.ownerHistory
      const last = h.length > 0 ? h[h.length - 1] : null
      return sum + (last ? Number(last.soldPrice || 0) : 0)
    }, 0)
    return { total: allArchived.length, soldCount, rentedCount, totalRevenue }
  }, [allArchived])

  // ─── Building grouping ───────────────────────────────────────────────────
  // Each archived item is either:
  //  A) apartment of a listing-type building → has item.propertyData.parentListing (parent_listing_id)
  //  B) apartment of a physical building    → has item.propertyData.building_id
  //  C) standalone listing (no building)
  // Rule: A and B MUST be shown inside their building card — never standalone.
  const groupedData = useMemo(() => {
    const buildings = {}
    const standalones = []
    const buildingIdsWithApartments = new Set()

    // STEP 1 — FILTER then GROUP every archived item by its building
    filteredArchived.forEach(item => {
      const pd = item.propertyData

      // Case A: listing-type building (parent_listing_id path)
      const parent = pd.parentListing
      // Case B: physical building (building_id path) — look it up from project.buildings
      const physBuildingId = !parent ? (pd.building_id || null) : null
      const physBuilding = physBuildingId
        ? (project?.buildings || []).find(b => b.id === physBuildingId)
        : null

      if (parent) {
        // Group by the parent listing id
        const pid = parent.id
        buildingIdsWithApartments.add(pid)
        if (!buildings[pid]) {
          buildings[pid] = {
            id: pid,
            title: parent.title,
            city: parent.city || '',
            address: parent.city || parent.fullAddress || '',
            images: parent.images || [],
            image: parent.image || null,
            ownerName: parent.ownerName || '',
            ownerPhone: parent.ownerPhone || '',
            salesHistory: [],
            area: parent.area || 0,
            type: 'Building',
            items: [],
          }
        }
        buildings[pid].items.push(item)
      } else if (physBuilding) {
        // Group by the physical building id
        const pid = physBuilding.id
        buildingIdsWithApartments.add(pid)
        if (!buildings[pid]) {
          buildings[pid] = {
            id: pid,
            title: physBuilding.name,
            city: physBuilding.city || '',
            address: physBuilding.fullAddress || physBuilding.city || '',
            images: physBuilding.images || [],
            image: physBuilding.images?.[0] || null,
            ownerName: physBuilding.ownerName || '',
            ownerPhone: physBuilding.ownerPhone || '',
            salesHistory: [],
            area: physBuilding.area || 0,
            type: 'Building',
            items: [],
          }
        }
        buildings[pid].items.push(item)
      } else {
        // Case C: truly standalone (no building_id, no parentListing)
        // Skip building-type listings that were auto-archived when all their apts were sold
        if (pd.type === 'Building' && buildingIdsWithApartments.has(pd.id)) return
        standalones.push(item)
      }
    })

    // Second pass: make sure no building-type standalone overlaps with a group
    const finalStandalones = standalones.filter(item =>
      !(item.propertyData.type === 'Building' && buildingIdsWithApartments.has(item.propertyData.id))
    )

    const all = [
      ...Object.values(buildings).map(b => ({ ...b, isGroup: true })),
      ...finalStandalones.map(s => ({ ...s, isStandalone: true })),
    ]

    return all.sort((a, b) => {
      const getLatest = (x) => {
        if (x.isGroup) return Math.max(...x.items.map(i => new Date(i.propertyData.updatedAt || i.propertyData.updated_at || i.propertyData.createdAt || i.propertyData.created_at || 0).getTime()))
        return new Date(x.propertyData.updatedAt || x.propertyData.updated_at || x.propertyData.createdAt || x.propertyData.created_at || 0).getTime()
      }
      return getLatest(b) - getLatest(a)
    })
  }, [filteredArchived, project])

  const getCardImageIndex = (id) => cardImageIndices[id] || 0
  const nextCardImage = (id, total) => setCardImageIndices(prev => ({ ...prev, [id]: ((prev[id] || 0) + 1) % total }))
  const prevCardImage = (id, total) => setCardImageIndices(prev => ({ ...prev, [id]: ((prev[id] || 0) - 1 + total) % total }))

  const handleRestoreClick = (item) => {
    const propData = item.propertyData
    const ownerHistory = item.ownerHistory || []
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

    setRestoreTarget(item)
    setRestoreData({ price: '', selectedOwner: preSelectedOwner, isRentalRestore: isRent })
    setRestoreError('')
    setShowRestoreModal(true)
  }

  const handleRestoreSubmit = async () => {
    if (!restoreTarget || !restoreData.price || !restoreData.selectedOwner) return
    setIsRestoring(true)
    setRestoreError('')
    try {
      const owner = restoreData.selectedOwner
      const targetId = restoreTarget.propertyData.id
      await onRestoreListing(restoreTarget.propertyData, {
        price: restoreData.price,
        ownerName: owner.name,
        ownerPhone: owner.default_phone || owner.phone,
        ownerId: owner.id,
        isRentalRestore: restoreData.isRentalRestore,
      })
      setShowRestoreModal(false)
      setRestoreTarget(null)
      setRawArchived(prev => prev.filter(i => i.propertyId !== targetId))
    } catch (err) {
      setRestoreError(err?.message || t('errors.failedRestoreProperty'))
    } finally {
      setIsRestoring(false)
    }
  }

  const visibleItems = groupedData.slice(0, visibleCount)
  const hasMore = visibleCount < groupedData.length
  const fetchMoreItems = useCallback(() => setVisibleCount(prev => prev + itemsPerPage), [])
  const { sentinelRef } = useInfiniteScroll({ fetchMore: fetchMoreItems, hasMore, isLoading: false })

  const handleOpenImageGallery = (id, index) => {
    const found = filteredArchived.find(i => (i.propertyId || i.propertyData?.id) === id)
    if (!found) return
    const rawImages = found.propertyData?.images || found.propertyData?.image_urls || []
    let images = []
    if (Array.isArray(rawImages)) images = rawImages
    else if (typeof rawImages === 'string') { try { images = JSON.parse(rawImages) } catch { images = [] } }
    if (images.length === 0 && (found.propertyData?.image || found.propertyData?.main_image)) {
      images = [found.propertyData.image || found.propertyData.main_image]
    }
    setGalleryView({ images, index: index || 0, id })
  }

  // ─── Inner: PropertyCard (matches ArchivePage) ────────────────────────────
  const PropertyCard = ({ item }) => {
    const propData = item.propertyData
    let images = []
    const rawImages = propData.images || propData.image_urls
    if (Array.isArray(rawImages)) images = rawImages
    else if (typeof rawImages === 'string') { try { images = JSON.parse(rawImages) } catch { images = [] } }
    if (images.length === 0 && (propData.image || propData.main_image)) images = [propData.image || propData.main_image]

    const currentIndex = getCardImageIndex(propData.id || item.propertyId)
    const currentImage = images.length > 0 ? images[currentIndex] : null
    const favorited = isFavorite?.(propData.id || item.propertyId, user?.id) && user?.role !== 'super_admin'

    const ownerHistory = item.ownerHistory || []
    const latestSale = ownerHistory.length > 0
      ? ownerHistory[ownerHistory.length - 1]
      : ((propData.ownerName || propData.owner_name) && (propData.ownerPhone || propData.owner_phone) ? {
        ownerName: propData.ownerName || propData.owner_name,
        ownerPhone: propData.ownerPhone || propData.owner_phone,
        soldPrice: propData.price,
        soldDate: propData.updatedAt || propData.updated_at || propData.createdAt || propData.created_at,
      } : null)

    const isRent = (propData.listingStatus || propData.listing_status) === 'rented'
    const pid = propData.id || item.propertyId
    const typeColor = getTypeColor(propData.type)

    return (
      <div className={`rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 group flex flex-col h-full border-2 ${isRent ? 'bg-blue-50/30 border-blue-300/60' : 'bg-rose-50/30 border-rose-300/60'}`}>
        {/* Image Section */}
        <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
          {currentImage ? (
            <img src={currentImage} alt={propData.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
              onClick={() => handleOpenImageGallery(pid, currentIndex)} />
          ) : (
            <div className="w-full h-full flex items-center justify-center cursor-pointer" onClick={() => {}}><Home size={32} className="text-gray-300" /></div>
          )}
          {images.length > 1 && (
            <>
              <button onClick={e => { e.stopPropagation(); prevCardImage(pid, images.length) }}
                className="absolute start-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                <ChevronLeft size={18} className={`text-gray-700 ${isRtl ? 'rotate-180' : ''}`} />
              </button>
              <button onClick={e => { e.stopPropagation(); nextCardImage(pid, images.length) }}
                className="absolute end-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                <ChevronRight size={18} className={`text-gray-700 ${isRtl ? 'rotate-180' : ''}`} />
              </button>
              <div className="absolute bottom-3 start-1/2 -translate-x-1/2 flex gap-1">
                {images.slice(0, 5).map((_, i) => (
                  <span key={i} className={`w-1.5 h-1.5 rounded-full transition-colors ${i === currentIndex ? 'bg-white' : 'bg-white/50'}`} />
                ))}
              </div>
            </>
          )}
          {/* Status Badge */}
          <div className="absolute top-3 start-3">
            <span className={`px-2.5 py-1 text-xs font-bold rounded-full shadow-md ${isRent ? 'bg-blue-600 text-white' : 'bg-rose-600 text-white'}`}>
              {isRent ? (t('status.rented') || 'RENTED').toUpperCase() : (t('status.sold') || 'SOLD').toUpperCase()}
            </span>
          </div>
          {/* Expand */}
          {images.length > 0 && (
            <button onClick={() => handleOpenImageGallery(pid, currentIndex)}
              className="absolute bottom-3 end-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
              <Maximize2 size={14} className="text-gray-700" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className={`p-2 flex flex-col flex-1 ${isRent ? 'bg-blue-50/20' : 'bg-rose-50/20'}`}>
          <div className="flex items-baseline justify-between mb-0.5 flex-wrap gap-1">
            <span className="text-[15px] 2xl:text-lg font-bold text-gray-900 leading-tight">
              ${(latestSale ? parseFloat(latestSale.soldPrice || 0) : (propData.price || 0)).toLocaleString()}
            </span>
            <span className="text-[8px] 2xl:text-[10px] font-semibold px-1 py-0.5 rounded border uppercase tracking-tight whitespace-nowrap" style={{ color: typeColor, backgroundColor: hexToRgba(typeColor, 0.08), borderColor: hexToRgba(typeColor, 0.25) }}>
              {t(`property.${propData.type?.toLowerCase()}`) || propData.type}
            </span>
          </div>
          <h3 className="text-[12px] 2xl:text-sm font-bold text-gray-900 mb-0.5 line-clamp-1 leading-tight">{propData.title}</h3>
          {propData.parentListing && (
            <div className="mb-1 px-1.5 py-0.5 bg-blue-50/50 border border-blue-100 rounded text-[9px] text-blue-600 flex items-center gap-1">
              <Building size={9} /> <span>{t('archive.in') || 'In'}: {propData.parentListing.title}</span>
            </div>
          )}
          {propData._parentBuildingName && !propData.parentListing && (
            <div className="mb-1 px-1.5 py-0.5 bg-blue-50/50 border border-blue-100 rounded text-[9px] text-blue-600 flex items-center gap-1">
              <Building size={9} /> <span>{propData._parentBuildingName}</span>
            </div>
          )}
          <div className="flex items-center text-[10px] 2xl:text-[12px] text-gray-500 mb-1 truncate">
            <MapPin className="mr-0.5 flex-shrink-0 text-gray-400 w-2.5 h-2.5 2xl:w-3.5 2xl:h-3.5" />
            <span className="truncate">{propData.city || t('property.locationNA') || 'N/A'}</span>
          </div>
          {user?.role === 'super_admin' && propData.added_by_name && (
            <div className="mb-2 px-1.5 py-1 bg-blue-50/50 rounded-lg border border-blue-100/50 flex items-center gap-1.5">
              <Users size={12} className="text-blue-500" />
              <span className="text-[10px] 2xl:text-xs font-black text-blue-700 uppercase tracking-tight truncate">{propData.added_by_name}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 text-[10px] 2xl:text-[12px] text-gray-600 mb-1 pb-1 border-b border-gray-50">
            {propData.type !== 'Building' && (propData.bedrooms || propData.beds) > 0 && (
              <div className="flex items-center gap-0.5"><Bed className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" /><span>{propData.bedrooms || propData.beds}</span></div>
            )}
            {propData.type !== 'Building' && (propData.bathrooms || propData.baths) > 0 && (
              <div className="flex items-center gap-0.5 ps-1 border-is border-gray-100"><Bath className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" /><span>{propData.bathrooms || propData.baths}</span></div>
            )}
            {propData.area > 0 && (
              <div className="flex items-center gap-0.5 ps-1 border-s border-gray-100 ms-1"><Square className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" /><span>{propData.area}m²</span></div>
            )}
          </div>
          {/* Sale History Block */}
          {latestSale && (
            <div onClick={() => setExpandedProperty(pid)}
              className={`mb-2 rounded-lg border overflow-hidden cursor-pointer transition-shadow hover:shadow-md ${isRent ? 'border-blue-200' : 'border-rose-200'}`}>
              <div className={`px-2 py-1 flex items-center justify-between ${isRent ? 'bg-blue-600' : 'bg-rose-600'}`}>
                <span className="text-[9px] font-bold text-white uppercase tracking-wider flex items-center gap-1">
                  <FileText size={9} /> {isRent ? t('archive.rentalRecord') || 'Rental Record' : t('archive.saleRecord') || 'Sale Record'}
                </span>
                <span className="text-[9px] text-white/80 font-medium flex items-center gap-1">
                  {formatDate(latestSale.soldDate)}
                  {ownerHistory.length > 1 && <span className="bg-white/20 px-1 py-0.5 rounded text-[8px]">{ownerHistory.length}</span>}
                </span>
              </div>
              <div className={`p-2 space-y-1.5 ${isRent ? 'bg-blue-50/50' : 'bg-rose-50/50'}`}>
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] text-gray-500 font-medium">{isRent ? t('archive.tenant') || 'Tenant' : t('archive.buyer') || 'Buyer'}</p>
                    <p className="text-[12px] 2xl:text-[13px] font-bold text-gray-900 truncate">{latestSale.ownerName}</p>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    <p className="text-[10px] text-gray-500 font-medium">{t('property.price') || 'Price'}</p>
                    <p className={`text-[12px] 2xl:text-[13px] font-bold ${isRent ? 'text-blue-700' : 'text-rose-700'}`}>${parseFloat(latestSale.soldPrice || 0).toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[11px] text-gray-600">
                    <Phone size={10} className="text-gray-400" /><span className="font-medium">{latestSale.ownerPhone}</span>
                  </div>
                  {latestSale.contractNumber && (
                    <span className={`text-[9px] font-bold ${isRent ? 'text-blue-600' : 'text-rose-600'} bg-white px-1.5 py-0.5 rounded border ${isRent ? 'border-blue-200' : 'border-rose-200'}`}>#{latestSale.contractNumber}</span>
                  )}
                </div>
                <div className="flex items-center justify-end">
                  <span className={`text-[9px] font-semibold ${isRent ? 'text-blue-500' : 'text-rose-500'}`}>{t('actions.viewDetails') || 'View Details'} →</span>
                </div>
              </div>
            </div>
          )}
          {/* Actions */}
          <div className="flex items-center justify-between gap-1 mt-auto">
            <div className="flex items-center gap-0.5 ml-auto">
              {(propData.type === 'Building' || propData.parentListing) && (
                <button onClick={() => {
                  const bv = propData.type === 'Building' ? propData : { id: propData.parentListing.id, title: propData.parentListing.title, type: 'Building' }
                  setSelectedBuilding(bv)
                  setShowApartmentsModal(true)
                }} className="relative p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title={t('tooltips.viewBuildingDashboard') || 'Building'}>
                  <Building size={15} />
                </button>
              )}
              {canEdit && can?.('restore_listings') && (
                <button onClick={e => { e.stopPropagation(); handleRestoreClick(item) }}
                  className="p-1.5 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title={t('archive.restore') || 'Restore'}>
                  <RotateCcw size={15} />
                </button>
              )}
              {canEdit && (
                <button onClick={async () => { await onDeleteListing(pid); loadArchived() }}
                  className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ─── Inner: BuildingArchiveGroupCard ──────────────────────────────────────
  const BuildingArchiveGroupCard = ({ group }) => {
    const images = group.images || []
    const currentIndex = getCardImageIndex(group.id)
    const currentImage = (images && images.length > 0) ? images[currentIndex] : null

    return (
      <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 group flex flex-col h-full border border-gray-100/80">
        {/* Image Section */}
        <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
          {currentImage ? (
            <img
              src={currentImage}
              alt={group.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
              onClick={() => setGalleryView({ images, index: currentIndex, id: group.id })}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center"><Home size={32} className="text-gray-300" /></div>
          )}

          {/* Image Navigation */}
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prevCardImage(group.id, images.length) }}
                className={`absolute ${isRtl ? 'right-2' : 'left-2'} top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity`}
              >
                <ChevronLeft size={18} className={`text-gray-700 ${isRtl ? 'rotate-180' : ''}`} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextCardImage(group.id, images.length) }}
                className={`absolute ${isRtl ? 'left-2' : 'right-2'} top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity`}
              >
                <ChevronRight size={18} className={`text-gray-700 ${isRtl ? 'rotate-180' : ''}`} />
              </button>
              {/* Dot Indicators */}
              <div className="absolute bottom-3 start-1/2 -translate-x-1/2 flex gap-1">
                {images.slice(0, 5).map((_, idx) => (
                  <span key={idx} className={`w-1.5 h-1.5 rounded-full transition-colors ${idx === currentIndex ? 'bg-white' : 'bg-white/50'}`} />
                ))}
                {images.length > 5 && <span className="text-white text-xs ml-1">+{images.length - 5}</span>}
              </div>
            </>
          )}

          {/* Top Badge */}
          <div className="absolute top-3 start-3 end-3 flex justify-between items-start">
            <div className="flex flex-col gap-1">
              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-red-600 text-white flex items-center gap-1 shadow">
                🏷️ {t('archive.archived') || 'Archived'}
              </span>
            </div>
          </div>

          {/* Expand Button */}
          {currentImage && (
            <button
              onClick={() => setGalleryView({ images, index: currentIndex, id: group.id })}
              className="absolute bottom-3 end-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Maximize2 size={14} className="text-gray-700" />
            </button>
          )}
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
              <Building size={10} /> {group.items?.length || 0} {t('property.apartments')?.toLowerCase() || 'units'}
            </span>
          </div>

          {/* Managed By (Super Admin ONLY) */}
          {user?.role === 'super_admin' && (
            <div className="flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50/60 border border-blue-100/60 rounded-md px-1.5 py-0.5 mb-2">
              <Users size={10} className="text-blue-400 flex-shrink-0" />
              <span className="font-medium truncate">{group.items?.[0]?.propertyData?.added_by_name || 'SYSTEM'}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-1 mt-auto">
            {/* Show Apartments Button */}
            <button
              onClick={(e) => {
                e.stopPropagation()
                setSelectedBuilding({ id: group.id, title: group.title, type: 'Building', items: group.items })
                setShowApartmentsModal(true)
              }}
              className="relative p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title={t('property.apartments') || 'Apartments'}
            >
              <Building size={13} />
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-blue-600 text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                {group.items?.length || 0}
              </span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ─── Inner: PropertyListItem (handles groups + properties) ─────────────────
  const PropertyListItem = ({ item }) => {
    if (item.isGroup) {
      return (
        <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all p-4 flex gap-4 border border-gray-100">
          <div className="relative w-32 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
            {(item.images?.[0] || item.image) ? (
              <img src={item.images?.[0] || item.image} className="w-full h-full object-cover" alt="" />
            ) : (
              <div className="w-full h-full flex items-center justify-center"><Home size={24} className="text-gray-300" /></div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between mb-1">
              <h3 className="font-bold text-gray-900 truncate">{item.title}</h3>
              <span className="px-2 py-0.5 bg-red-50 text-red-600 text-[10px] font-bold rounded uppercase">{t('archive.buildingFolder') || 'BUILDING FOLDER'}</span>
            </div>
            <p className="text-xs text-gray-500 flex items-center gap-1 mb-2">
              <MapPin size={12} /> {item.city || ''}
            </p>
            <button onClick={() => { setSelectedBuilding({ id: item.id, title: item.title, type: 'Building', items: item.items }); setShowApartmentsModal(true) }}
              className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold">
              <Layers size={14} /> {item.items.length} {t('archive.archivedDepts') || 'Archived Depts'}
            </button>
          </div>
        </div>
      )
    }

    const propData = item.propertyData
    const images = propData.images || (propData.image ? [propData.image] : [])
    const ownerHistory = item.ownerHistory || []
    const latestSale = ownerHistory.length > 0
      ? ownerHistory[ownerHistory.length - 1]
      : (propData.ownerName && propData.ownerPhone ? { ownerName: propData.ownerName, ownerPhone: propData.ownerPhone, soldPrice: propData.price, soldDate: propData.updatedAt || propData.updated_at } : null)
    const isRent = (propData.listingStatus || propData.listing_status) === 'rented'
    const pid = propData.id || item.propertyId

    return (
      <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all p-4 flex gap-4">
        <div className="relative w-32 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 group">
          {images.length > 0 ? (
            <img src={images[0]} alt={propData.title} className="w-full h-full object-cover cursor-pointer"
              onClick={() => handleOpenImageGallery(pid, 0)} />
          ) : (
            <div className="w-full h-full flex items-center justify-center"><Home size={24} className="text-gray-300" /></div>
          )}
          {isRent ? (
            <span className="absolute top-1 start-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-600 text-white">🏠 {t('status.rented') || 'Rented'}</span>
          ) : (
            <span className="absolute top-1 start-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-600 text-white">🏷️ {t('status.sold') || 'Sold'}</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-gray-900 truncate">{propData.title}</h3>
              <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                <MapPin size={12} /> {propData.city || ''}
                {user?.role === 'super_admin' && propData.added_by_name && (
                  <span className="flex items-center gap-1.5 ms-2">
                    <Users size={11} className="text-blue-500" />
                    <span className="text-[10px] font-black text-blue-700 uppercase tracking-tight truncate">{propData.added_by_name}</span>
                  </span>
                )}
              </p>
              {propData.parentListing && (
                <p className="text-xs text-blue-600 flex items-center gap-1 mt-1">
                  <Building size={11} /> <span>{t('archive.in') || 'In'}: {propData.parentListing.title}</span>
                </p>
              )}
            </div>
            {latestSale && (
              <div className="text-right ms-3">
                <p className="text-lg font-bold text-emerald-600">${parseFloat(latestSale.soldPrice || 0).toLocaleString()}</p>
                <p className="text-xs text-gray-400">{formatDate(latestSale.soldDate)}</p>
              </div>
            )}
          </div>
          {latestSale && (
            <div className="flex items-center gap-4 mt-2.5 text-sm">
              <span className="flex items-center gap-1.5 font-medium text-gray-800"><User size={13} className="text-emerald-600" /> {latestSale.ownerName}</span>
              <span className="flex items-center gap-1.5 text-gray-600"><Phone size={12} className="text-emerald-600" /> {latestSale.ownerPhone}</span>
              {ownerHistory.length > 1 && (
                <button onClick={() => setExpandedProperty(pid)}
                  className="ml-auto text-xs px-2 py-1 bg-emerald-100 text-emerald-700 rounded-md hover:bg-emerald-200 transition-colors font-medium">
                  {t('archive.viewRecords') || `View ${ownerHistory.length} Sales`}
                </button>
              )}
            </div>
          )}
        </div>
        {canEdit && can?.('restore_listings') && (
          <button onClick={() => handleRestoreClick(item)}
            className="self-center px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors text-sm font-medium flex items-center gap-1.5">
            <RotateCcw size={14} /> {t('actions.restore') || 'Restore'}
          </button>
        )}
      </div>
    )
  }

  // ─── Inner: SaleHistoryModal (matches ArchivePage) ─────────────────────────
  const SaleHistoryModal = () => {
    if (!expandedProperty) return null
    // Check both standalone items and building groups
    let item = filteredArchived.find(i => i.propertyId === expandedProperty)
    let buildingGroup = null
    if (!item) {
      buildingGroup = groupedData.find(g => g.isGroup && g.id === expandedProperty)
    }
    if (!item && !buildingGroup) return null

    const d = item ? item.propertyData : { title: buildingGroup?.title }
    const isRent = item ? ((d.listingStatus || d.listing_status) === 'rented') : false
    const history = item
      ? [...(item.ownerHistory || [])].reverse()
      : [...(buildingGroup?.salesHistory || [])].reverse()

    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setExpandedProperty(null)}>
        <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
          <div className={`px-5 py-4 flex items-center justify-between rounded-t-2xl ${isRent ? 'bg-blue-600' : 'bg-rose-600'}`}>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">{d.title}</h2>
              <p className="text-[11px] text-white/70 mt-0.5">
                {history.length} {t('archive.records')}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="bg-white/20 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                {history.length} {t('archive.records') || 'Records'}
              </span>
              <button onClick={() => setExpandedProperty(null)} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors">
                <X size={18} className="text-white" />
              </button>
            </div>
          </div>
          <div className="overflow-y-auto max-h-[280px] p-4 space-y-3">
            {history.map((record, idx) => {
              const isCurrent = idx === 0
              const isRecordRent = record.transactionType === 'rent'
              return (
                <div key={idx} className={`rounded-xl border overflow-hidden transition-all ${isCurrent ? (isRecordRent ? 'border-blue-200 shadow-sm' : 'border-rose-200 shadow-sm') : 'border-gray-200'}`}>
                  <div className={`px-3 py-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider ${isCurrent ? (isRecordRent ? 'bg-blue-50 text-blue-700' : 'bg-rose-50 text-rose-700') : 'bg-gray-50 text-gray-500'}`}>
                    <span className="flex items-center gap-1.5">
                      {isCurrent && <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isRecordRent ? 'bg-blue-500' : 'bg-rose-500'}`} />}
                      {isRecordRent
                        ? (isCurrent ? t('archive.currentTenant') || 'Current Tenant' : `${t('archive.previousTenant') || 'Previous Tenant'} #${history.length - idx}`)
                        : (isCurrent ? t('archive.currentOwner') || 'Current Owner' : `${t('archive.previousOwner') || 'Previous Owner'} #${history.length - idx}`)}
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
                      <div className="text-right flex-shrink-0 ms-3">
                        <p className="text-[10px] text-gray-400 font-medium">{isRecordRent ? t('archive.rentPrice') || 'Rent' : t('archive.salePrice') || 'Sale Price'}</p>
                        <p className={`text-base font-extrabold ${isCurrent ? (isRecordRent ? 'text-blue-700' : 'text-rose-700') : 'text-gray-700'}`}>
                          ${parseFloat(record.soldPrice || 0).toLocaleString()}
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
            <button onClick={() => setExpandedProperty(null)} className="w-full py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors text-sm">
              {t('archive.closeHistory') || 'Close'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Filter bar */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 mb-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <div className="p-1.5 bg-gray-100 rounded-lg"><Archive size={16} className="text-gray-500" /></div>
            <span className="text-sm font-bold text-gray-900">{filteredArchived.length}</span>
            <span className="text-xs text-gray-500">{t('nav.archive') || 'Archive'}</span>
          </div>

          <div className="flex-1 relative w-full">
            <Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text"
              placeholder={t('archive.searchPlaceholder') || 'Search archived...'}
              value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              className="w-full ps-9 pe-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm" />
          </div>

          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl shrink-0">
            {[
              { value: 'all', label: t('archive.filterAll') || 'All' },
              { value: 'sold', label: `🏷️ ${t('archive.filterSold') || 'Sold'}` },
              { value: 'rent', label: `🏠 ${t('archive.filterRent') || 'Rented'}` },
            ].map(opt => (
              <button key={opt.value} onClick={() => setTypeFilter(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  typeFilter === opt.value
                    ? opt.value === 'rent' ? 'bg-blue-500 text-white shadow-sm'
                    : opt.value === 'sold' ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-white text-gray-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}>
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center bg-gray-100 rounded-lg p-1 shrink-0">
            <button onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
              <LayoutGrid size={16} />
            </button>
            <button onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {allArchived.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center border border-gray-100">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl">
            <Archive size={28} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{t('archive.noArchived') || 'Nothing Archived'}</h3>
          <p className="text-sm text-gray-500">{t('archive.hint') || 'Listings appear here after a sale or rent contract is completed.'}</p>
        </div>
      ) : filteredArchived.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center border border-gray-100">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl">
            <Search size={28} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{t('actions.noResults') || 'No Results'}</h3>
        </div>
      ) : (
        <div className="space-y-6">
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6 sm:gap-8">
              {visibleItems.map(item => {
                if (item.isGroup) return <BuildingArchiveGroupCard key={item.id} group={item} />
                return <PropertyCard key={item.propertyId || item.id} item={item} />
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {visibleItems.map(item => <PropertyListItem key={item.isGroup ? item.id : (item.propertyId || item.id)} item={item} />)}
            </div>
          )}
          <InfiniteScrollSentinel
            sentinelRef={sentinelRef}
            isLoading={false}
            hasMore={hasMore}
            total={groupedData.length}
            loadedCount={visibleItems.length}
          />
        </div>
      )}

      {/* Sale History Modal */}
      <SaleHistoryModal />

      {/* Gallery Modal */}
      {galleryView && (
        <div className="fixed inset-0 z-[9999999] bg-black/90 flex items-center justify-center" onClick={() => setGalleryView(null)}>
          <button onClick={e => { e.stopPropagation(); setGalleryView(prev => ({ ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length })) }}
            className="absolute start-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors">
            <ChevronLeft size={32} className={isRtl ? 'rotate-180' : ''} />
          </button>
          <img src={galleryView.images[galleryView.index]} alt=""
            className="max-w-full max-h-full object-contain rounded-lg" onClick={e => e.stopPropagation()} />
          <button onClick={e => { e.stopPropagation(); setGalleryView(prev => ({ ...prev, index: (prev.index + 1) % prev.images.length })) }}
            className="absolute end-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors">
            <ChevronRight size={32} className={isRtl ? 'rotate-180' : ''} />
          </button>
          <div className="absolute bottom-4 start-0 end-0 flex justify-center">
            <span className="bg-black/50 text-white text-sm font-bold px-3 py-1 rounded-full">
              {galleryView.index + 1} / {galleryView.images.length}
            </span>
          </div>
          <button onClick={() => setGalleryView(null)}
            className="absolute top-4 end-4 w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors">
            <X size={20} />
          </button>
        </div>
      )}

      {/* Restore Modal */}
      {showRestoreModal && restoreTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4" onClick={() => setShowRestoreModal(false)}>
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
                <RotateCcw className="w-6 h-6 text-emerald-600" />
                {t('archive.restore') || 'Restore'}
              </h2>
              <button onClick={() => setShowRestoreModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <div className="mb-6">
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl mb-4">
                <p className="text-xs font-bold text-emerald-800 uppercase tracking-widest mb-1">{t('archive.restoringProperty') || 'Restoring Property'}</p>
                <p className="text-sm font-black text-emerald-900 line-clamp-1">{restoreTarget.propertyData.title}</p>
                {(restoreTarget.propertyData._parentBuildingName || restoreTarget.propertyData.parentListing?.title) && (
                  <p className="text-xs text-emerald-600 mt-0.5 flex items-center gap-1">
                    <Building size={10} /> {restoreTarget.propertyData._parentBuildingName || restoreTarget.propertyData.parentListing?.title}
                  </p>
                )}
              </div>
              <div className="space-y-4">
                <div className="relative">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ms-1">{t('archive.newSellingPrice') || 'New Selling Price'}</label>
                  <div className="relative">
                    <DollarSign size={18} className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input type="number" autoFocus value={restoreData.price}
                      onChange={e => setRestoreData(prev => ({ ...prev, price: e.target.value }))}
                      className="w-full ps-10 pe-4 py-3 bg-gray-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-xl outline-none transition-all font-bold text-lg text-gray-900 placeholder:text-gray-300"
                      placeholder={t('placeholders.price') || '0'} />
                  </div>
                </div>
                {!restoreData.isRentalRestore && (
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ms-1">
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
                    <p className="text-xs text-gray-500 mt-1">{t('archive.changeIfNeeded') || 'Change buyer name if needed'}</p>
                  </div>
                )}
                {restoreData.isRentalRestore && (
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ms-1">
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
              <button onClick={() => setShowRestoreModal(false)}
                className="flex-1 px-4 py-3 text-gray-500 font-black text-xs uppercase tracking-widest hover:bg-gray-50 rounded-xl transition-colors">
                {t('actions.cancel') || 'Cancel'}
              </button>
              <button onClick={handleRestoreSubmit}
                disabled={!restoreData.price || !restoreData.selectedOwner || isRestoring}
                className="flex-[2] px-4 py-3 bg-emerald-600 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-emerald-700 shadow-lg shadow-emerald-100 disabled:opacity-50 disabled:shadow-none transition-all flex items-center justify-center gap-2">
                {isRestoring ? (
                  <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /><span>{t('archive.restoringProperty') || 'Restoring'}...</span></>
                ) : (
                  <><RotateCcw size={16} /> {t('archive.restore') || 'Restore'}</>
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

      {/* Apartments Modal */}
      {showApartmentsModal && selectedBuilding && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99998] p-4" onClick={() => { setShowApartmentsModal(false); setSelectedBuilding(null) }}>
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[85vh] flex flex-col shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 flex items-center justify-between border-b border-gray-100">
              <div>
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Building size={18} className="text-blue-600" /> {selectedBuilding.title}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">{t('archive.archivedApartments') || 'Archived Apartments'}</p>
              </div>
              <button onClick={() => { setShowApartmentsModal(false); setSelectedBuilding(null) }}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X size={20} className="text-gray-500" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {(() => {
                const apartments = (selectedBuilding.items || []).length > 0
                  ? selectedBuilding.items
                  : allArchived.filter(i => i.propertyData._parentBuildingId === selectedBuilding.id || i.propertyData.parentListing?.id === selectedBuilding.id)
                if (apartments.length === 0) return (
                  <div className="p-12 text-center text-gray-500">{t('archive.noArchivedApartments') || 'No archived apartments in this building.'}</div>
                )
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {apartments.map(apt => {
                      const propData = apt.propertyData || apt
                      const isAptRent = (propData.listingStatus || propData.listing_status) === 'rented'
                      const history = apt.ownerHistory || []
                      const latestRecord = history.length > 0 ? history[history.length - 1] : null
                      const images = propData.images || (propData.image ? [propData.image] : [])
                      const pid = propData.id || apt.propertyId
                      return (
                        <div key={pid} className={`bg-white border rounded-xl p-3 hover:shadow-lg transition-all duration-200 flex flex-col h-full ${isAptRent ? 'border-blue-100 bg-blue-50/20' : 'border-red-100 bg-red-50/20'}`}>
                          {images.length > 0 && (
                            <div className="relative mb-2.5 rounded-lg overflow-hidden bg-gray-50 aspect-[4/3]">
                              <img src={images[0]} alt={propData.title}
                                className="w-full h-full object-cover cursor-zoom-in hover:opacity-90 transition-opacity"
                                onClick={() => setGalleryView({ images, index: 0, id: pid })} />
                              {images.length > 1 && (
                                <div className="absolute top-1.5 end-1.5 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">+{images.length - 1}</div>
                              )}
                              <div className="absolute top-1.5 start-1.5">
                                <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full shadow ${isAptRent ? 'bg-blue-600 text-white' : 'bg-rose-600 text-white'}`}>
                                  {isAptRent ? (t('status.rented') || 'RENTED').toUpperCase() : (t('status.sold') || 'SOLD').toUpperCase()}
                                </span>
                              </div>
                            </div>
                          )}
                          <div className="flex items-start justify-between mb-2 gap-2">
                            <h3 className="text-sm font-bold text-gray-900 leading-snug break-words flex-1">{propData.title}</h3>
                          </div>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-1 mb-2.5 bg-gray-50/60 p-2.5 rounded-lg border border-gray-100/50 text-xs">
                            {(propData.price || 0) > 0 && <p className="col-span-2 text-base font-bold text-slate-900">${propData.price.toLocaleString()}</p>}
                            {propData.area > 0 && <p className="font-semibold text-gray-600">{propData.area}m²</p>}
                            <div className="col-span-2 pt-1 mt-0.5 border-t border-gray-100 flex items-center gap-2.5">
                              {(propData.bedrooms || propData.beds) > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Bed size={12} /> {propData.bedrooms || propData.beds}</span>}
                              {(propData.bathrooms || propData.baths) > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Bath size={12} /> {propData.bathrooms || propData.baths}</span>}
                            </div>
                          </div>
                          <div className="mt-auto">
                            {latestRecord && (
                              <div onClick={() => { setShowApartmentsModal(false); setExpandedProperty(pid) }}
                                className={`rounded-lg border overflow-hidden cursor-pointer transition-shadow hover:shadow-md mb-2 ${isAptRent ? 'border-blue-200' : 'border-rose-200'}`}>
                                <div className={`px-2 py-1 flex items-center justify-between ${isAptRent ? 'bg-blue-600' : 'bg-rose-600'}`}>
                                  <span className="text-[9px] font-bold text-white uppercase tracking-wider flex items-center gap-1">
                                    <FileText size={9} /> {isAptRent ? t('archive.rentalRecord') || 'Rental Record' : t('archive.saleRecord') || 'Sale Record'}
                                  </span>
                                  <span className="text-[9px] text-white/80 font-medium">{formatDate(latestRecord.soldDate)}</span>
                                </div>
                                <div className={`p-2 space-y-1.5 ${isAptRent ? 'bg-blue-50/50' : 'bg-rose-50/50'}`}>
                                  <div className="flex items-center justify-between">
                                    <div className="min-w-0 flex-1">
                                      <p className="text-[10px] text-gray-500 font-medium">{isAptRent ? t('archive.tenant') || 'Tenant' : t('archive.buyer') || 'Buyer'}</p>
                                      <p className="text-[12px] font-bold text-gray-900 truncate">{latestRecord.ownerName}</p>
                                    </div>
                                    <div className="text-right flex-shrink-0 ms-2">
                                      <p className={`text-[12px] font-bold ${isAptRent ? 'text-blue-700' : 'text-rose-700'}`}>${parseFloat(latestRecord.soldPrice || 0).toLocaleString()}</p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                            {canEdit && can?.('restore_listings') && (
                              <button onClick={() => { setShowApartmentsModal(false); handleRestoreClick(apt) }}
                                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-500 text-white hover:bg-emerald-600 rounded-lg transition-colors text-[10px] font-bold uppercase tracking-wider">
                                <RotateCcw size={14} /> {t('archive.restore') || 'Restore'}
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              })()}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
