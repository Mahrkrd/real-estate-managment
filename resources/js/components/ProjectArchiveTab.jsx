import { useState, useEffect, useMemo } from 'react'
import OwnerSearchSelect from './OwnerSearchSelect'
import Pagination from './Pagination'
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
}) {
  const [searchTerm, setSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [viewMode, setViewMode] = useState('grid')
  const [currentPage, setCurrentPage] = useState(1)
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [galleryView, setGalleryView] = useState(null)
  const [expandedProperty, setExpandedProperty] = useState(null)
  const [showRestoreModal, setShowRestoreModal] = useState(false)
  const [restoreTarget, setRestoreTarget] = useState(null)
  const [restoreData, setRestoreData] = useState({ price: '', selectedOwner: null, isRentalRestore: false })
  const [isRestoring, setIsRestoring] = useState(false)
  const [restoreError, setRestoreError] = useState('')
  const itemsPerPage = 12

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  // Wrap a raw listing into { propertyId, propertyData, ownerHistory } — same shape as ArchivePage
  const wrap = (l, extra = {}) => ({
    propertyId: l.id,
    propertyData: { ...l, ...extra },
    ownerHistory: (l.salesHistory || l.sales_history || []).map(s => ({
      ownerName: s.owner_name || s.ownerName || '',
      ownerPhone: s.owner_phone || s.ownerPhone || '',
      soldPrice: s.sold_price || s.soldPrice || 0,
      soldDate: s.sold_date || s.soldDate || '',
      contractNumber: s.contract_number || s.contractNumber || null,
      transactionType: s.transaction_type || s.transactionType || 'sale',
    })),
  })

  // Compute archived listings — uses b.listings (correct field for project buildings)
  const allArchived = useMemo(() => {
    if (!project) return []

    const directArchived = (project.listings || [])
      .filter(l => { const ls = l.listingStatus || l.listing_status; return ls === 'archived' || ls === 'rented' })
      .map(l => wrap(l))

    const buildingArchived = (project.buildings || []).flatMap(b =>
      (b.listings || [])
        .filter(a => { const ls = a.listingStatus || a.listing_status; return ls === 'archived' || ls === 'rented' })
        .map(a => wrap(a, { _parentBuildingName: b.name, _parentBuildingId: b.id }))
    )

    return [...directArchived, ...buildingArchived]
      .sort((a, b) =>
        new Date(b.propertyData.updatedAt || b.propertyData.updated_at || b.propertyData.createdAt || b.propertyData.created_at || 0) -
        new Date(a.propertyData.updatedAt || a.propertyData.updated_at || a.propertyData.createdAt || a.propertyData.created_at || 0)
      )
  }, [project])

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

  useEffect(() => { setCurrentPage(1) }, [searchTerm, typeFilter])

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
      await onRestoreListing(restoreTarget.propertyData, {
        price: restoreData.price,
        ownerName: owner.name,
        ownerPhone: owner.default_phone || owner.phone,
        ownerId: owner.id,
        isRentalRestore: restoreData.isRentalRestore,
      })
      setShowRestoreModal(false)
      setRestoreTarget(null)
    } catch (err) {
      setRestoreError(err?.message || 'Failed to restore')
    } finally {
      setIsRestoring(false)
    }
  }

  const indexOfLast = currentPage * itemsPerPage
  const indexOfFirst = indexOfLast - itemsPerPage
  const paginatedItems = filteredArchived.slice(indexOfFirst, indexOfLast)

  // ─── Inner: PropertyCard ──────────────────────────────────────────────────
  const PropertyCard = ({ item }) => {
    const d = item.propertyData
    const ls = d.listingStatus || d.listing_status || 'archived'
    const isSold = ls === 'archived'
    const history = item.ownerHistory
    const lastRecord = history.length > 0 ? history[history.length - 1] : null
    const images = d.images || (d.image ? [d.image] : [])
    const imgIdx = getCardImageIndex(item.propertyId)
    const accentClass = isSold ? 'border-rose-300/60' : 'border-blue-300/60'

    return (
      <div className={`bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 group flex flex-col border-2 ${accentClass}`}>
        {/* Image */}
        <div className="relative aspect-[4/3] overflow-hidden bg-gray-100 cursor-pointer"
          onClick={() => images.length > 0 && setGalleryView({ images, index: imgIdx, id: item.propertyId })}>
          {images.length > 0 ? (
            <img src={images[imgIdx]} alt={d.title}
              className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 group-hover:scale-105" />
          ) : (
            <div className="w-full h-full flex items-center justify-center"><Home size={32} className="text-gray-300" /></div>
          )}
          {/* Arrow nav */}
          {images.length > 1 && (
            <>
              <button onClick={e => { e.stopPropagation(); prevCardImage(item.propertyId, images.length) }}
                className="absolute start-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                <ChevronLeft size={16} className="text-gray-700" />
              </button>
              <button onClick={e => { e.stopPropagation(); nextCardImage(item.propertyId, images.length) }}
                className="absolute end-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                <ChevronRight size={16} className="text-gray-700" />
              </button>
              {/* Dot indicators */}
              <div className="absolute bottom-2 start-0 end-0 flex justify-center gap-1">
                {images.map((_, i) => (
                  <div key={i} className={`w-1.5 h-1.5 rounded-full transition-all ${i === imgIdx ? 'bg-white w-3' : 'bg-white/50'}`} />
                ))}
              </div>
            </>
          )}
          {/* Gallery expand */}
          {images.length > 0 && (
            <button className="absolute top-2 end-2 w-6 h-6 flex items-center justify-center bg-black/40 hover:bg-black/60 rounded-md opacity-0 group-hover:opacity-100 transition-opacity">
              <Maximize2 size={12} className="text-white" />
            </button>
          )}
          {/* Status badge */}
          <div className="absolute top-3 start-3">
            <span className={`px-2.5 py-1 text-xs font-bold rounded-full shadow-sm ${isSold ? 'bg-rose-600 text-white' : 'bg-blue-600 text-white'}`}>
              {isSold ? `✅ ${t('status.sold') || 'Sold'}` : `🏠 ${t('status.rented') || 'Rented'}`}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-3 flex flex-col flex-1">
          {/* Price + type */}
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-base font-black text-gray-800">
              ${(lastRecord ? Number(lastRecord.soldPrice || 0) : Number(d.price || 0)).toLocaleString()}
            </span>
            <span className="text-[10px] font-semibold text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded uppercase">{d.type}</span>
          </div>

          <h3 className="text-sm font-bold text-gray-800 mb-1 line-clamp-1">{d.title}</h3>

          {/* Parent building */}
          {d._parentBuildingName && (
            <p className="text-[10px] text-gray-400 flex items-center gap-1 mb-1">
              <Building size={10} /> {d._parentBuildingName}
            </p>
          )}

          {/* City */}
          {d.city && (
            <p className="text-[11px] text-gray-400 flex items-center gap-1 mb-2">
              <MapPin size={10} /> {d.city}
            </p>
          )}

          {/* Stats row */}
          {(d.beds > 0 || d.baths > 0 || d.area > 0) && (
            <div className="flex items-center gap-2 text-[11px] text-gray-400 mb-2">
              {d.beds > 0 && <span className="flex items-center gap-0.5"><Bed size={10} /> {d.beds}</span>}
              {d.baths > 0 && <span className="flex items-center gap-0.5"><Bath size={10} /> {d.baths}</span>}
              {d.area > 0 && <span className="flex items-center gap-0.5"><Square size={10} /> {d.area}m²</span>}
            </div>
          )}

          {/* Sale record block — clickable to see full history */}
          {lastRecord && (
            <button
              onClick={() => setExpandedProperty(item.propertyId)}
              className={`w-full text-start mb-2 rounded-lg overflow-hidden border transition-colors hover:opacity-80 ${isSold ? 'border-rose-100' : 'border-blue-100'}`}
            >
              <div className={`px-2.5 py-1 text-[10px] font-bold flex items-center justify-between ${isSold ? 'bg-rose-50 text-rose-700' : 'bg-blue-50 text-blue-700'}`}>
                <span>{isSold ? t('archive.saleRecord') || 'Sale Record' : t('archive.rentRecord') || 'Rent Record'}</span>
                {history.length > 1 && (
                  <span className="bg-white/70 rounded px-1">{history.length} {t('archive.records') || 'records'}</span>
                )}
              </div>
              <div className="px-2.5 py-2 bg-gray-50/50 space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-gray-800">{lastRecord.ownerName}</span>
                  <span className="text-[11px] font-black text-gray-700">${Number(lastRecord.soldPrice || 0).toLocaleString()}</span>
                </div>
                {lastRecord.ownerPhone && (
                  <p className="text-[10px] text-gray-400 flex items-center gap-1">
                    <Phone size={9} /> {lastRecord.ownerPhone}
                  </p>
                )}
                <div className="flex items-center justify-between pt-0.5">
                  {lastRecord.soldDate && (
                    <span className="text-[10px] text-gray-400 flex items-center gap-1">
                      <Calendar size={9} /> {formatDate(lastRecord.soldDate)}
                    </span>
                  )}
                  {lastRecord.contractNumber && (
                    <span className="text-[10px] text-gray-400">#{lastRecord.contractNumber}</span>
                  )}
                </div>
              </div>
            </button>
          )}

          {/* Actions */}
          {canEdit && (
            <div className="mt-auto flex gap-1.5">
              <button
                onClick={() => handleRestoreClick(item)}
                className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-xs font-bold transition-colors"
              >
                <RotateCcw size={12} /> {t('actions.restore') || 'Restore'}
              </button>
              <button
                onClick={() => setExpandedProperty(item.propertyId)}
                className="w-8 flex items-center justify-center py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg transition-colors"
                title={t('archive.saleHistory') || 'Sale History'}
              >
                <History size={13} />
              </button>
              <button
                onClick={() => onDeleteListing(item.propertyId)}
                className="w-8 flex items-center justify-center py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
              >
                <Trash2 size={13} />
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ─── Inner: PropertyListItem ──────────────────────────────────────────────
  const PropertyListItem = ({ item }) => {
    const d = item.propertyData
    const ls = d.listingStatus || d.listing_status || 'archived'
    const isSold = ls === 'archived'
    const history = item.ownerHistory
    const lastRecord = history.length > 0 ? history[history.length - 1] : null
    const images = d.images || (d.image ? [d.image] : [])

    return (
      <div className={`bg-white rounded-xl p-3 shadow-sm hover:shadow-md transition-shadow flex gap-3 items-center border-s-4 ${isSold ? 'border-s-rose-400' : 'border-s-blue-400'}`}>
        {/* Thumbnail */}
        <div className="w-32 h-24 rounded-lg overflow-hidden bg-gray-100 shrink-0 relative cursor-pointer"
          onClick={() => images.length > 0 && setGalleryView({ images, index: 0, id: item.propertyId })}>
          {images.length > 0 ? (
            <img src={images[0]} alt={d.title} className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all" />
          ) : (
            <div className="w-full h-full flex items-center justify-center"><Home size={24} className="text-gray-300" /></div>
          )}
          <span className={`absolute bottom-1 start-1 px-1.5 py-0.5 text-[9px] font-bold rounded ${isSold ? 'bg-rose-600' : 'bg-blue-600'} text-white`}>
            {isSold ? t('status.sold') || 'Sold' : t('status.rented') || 'Rented'}
          </span>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h4 className="text-sm font-bold text-gray-900 truncate">{d.title}</h4>
            <span className="text-sm font-black text-gray-700 shrink-0">
              ${(lastRecord ? Number(lastRecord.soldPrice || 0) : Number(d.price || 0)).toLocaleString()}
            </span>
          </div>
          {d._parentBuildingName && (
            <p className="text-[10px] text-gray-400 flex items-center gap-1 mb-0.5">
              <Building size={9} /> {d._parentBuildingName}
            </p>
          )}
          {lastRecord && (
            <p className="text-xs text-gray-500 truncate">
              {lastRecord.ownerName}
              {lastRecord.ownerPhone && <span className="text-gray-400"> · {lastRecord.ownerPhone}</span>}
              {lastRecord.soldDate && <span className="text-gray-400"> · {formatDate(lastRecord.soldDate)}</span>}
            </p>
          )}
          {history.length > 1 && (
            <button onClick={() => setExpandedProperty(item.propertyId)}
              className={`mt-1 text-[10px] font-bold px-2 py-0.5 rounded ${isSold ? 'text-rose-600 bg-rose-50 hover:bg-rose-100' : 'text-blue-600 bg-blue-50 hover:bg-blue-100'} transition-colors`}>
              {history.length} {t('archive.records') || 'records'}
            </button>
          )}
        </div>

        {/* Actions */}
        {canEdit && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={() => handleRestoreClick(item)}
              className="flex items-center gap-1 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-xs font-bold transition-colors">
              <RotateCcw size={12} /> {t('actions.restore') || 'Restore'}
            </button>
            <button onClick={() => setExpandedProperty(item.propertyId)}
              className="w-8 h-8 flex items-center justify-center bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg transition-colors"
              title={t('archive.saleHistory') || 'Sale History'}>
              <History size={13} />
            </button>
            <button onClick={() => onDeleteListing(item.propertyId)}
              className="w-8 h-8 flex items-center justify-center bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors">
              <Trash2 size={13} />
            </button>
          </div>
        )}
      </div>
    )
  }

  // ─── Inner: SaleHistoryModal ──────────────────────────────────────────────
  const SaleHistoryModal = () => {
    if (!expandedProperty) return null
    const item = filteredArchived.find(i => i.propertyId === expandedProperty)
    if (!item) return null
    const d = item.propertyData
    const ls = d.listingStatus || d.listing_status || 'archived'
    const isSold = ls === 'archived'
    const history = [...item.ownerHistory].reverse() // newest first

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setExpandedProperty(null)}>
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg" onClick={e => e.stopPropagation()}>
          <div className={`px-5 py-4 rounded-t-2xl flex items-center justify-between ${isSold ? 'bg-rose-50' : 'bg-blue-50'}`}>
            <div>
              <h3 className="font-bold text-gray-900">{d.title}</h3>
              <p className={`text-xs font-semibold mt-0.5 ${isSold ? 'text-rose-600' : 'text-blue-600'}`}>
                {history.length} {t('archive.saleHistory') || 'Sale Records'}
              </p>
            </div>
            <button onClick={() => setExpandedProperty(null)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/10 transition-colors">
              <X size={18} className="text-gray-600" />
            </button>
          </div>
          <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto">
            {history.map((record, idx) => (
              <div key={idx} className={`rounded-xl border p-3 ${idx === 0 ? (isSold ? 'border-rose-200 bg-rose-50/30' : 'border-blue-200 bg-blue-50/30') : 'border-gray-100 bg-gray-50/30'}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {idx === 0 && <div className={`w-2 h-2 rounded-full animate-pulse ${isSold ? 'bg-rose-400' : 'bg-blue-400'}`} />}
                    <span className="text-xs font-bold text-gray-500">
                      {idx === 0 ? t('archive.currentOwner') || 'Current' : `${t('archive.previousOwner') || 'Previous'} #${history.length - idx}`}
                    </span>
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${record.transactionType === 'rent' ? 'bg-blue-100 text-blue-700' : 'bg-rose-100 text-rose-700'}`}>
                    {record.transactionType === 'rent' ? t('contracts.rent') || 'Rent' : t('contracts.sale') || 'Sale'}
                  </span>
                </div>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold text-gray-800">{record.ownerName}</p>
                    {record.ownerPhone && <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5"><Phone size={10} /> {record.ownerPhone}</p>}
                  </div>
                  <p className="text-base font-black text-gray-800">${Number(record.soldPrice || 0).toLocaleString()}</p>
                </div>
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                  {record.soldDate && (
                    <span className="text-xs text-gray-400 flex items-center gap-1"><Calendar size={10} /> {formatDate(record.soldDate)}</span>
                  )}
                  {record.contractNumber && (
                    <span className="text-xs text-gray-400">#{record.contractNumber}</span>
                  )}
                </div>
              </div>
            ))}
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
        <div className="space-y-4">
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {paginatedItems.map(item => <PropertyCard key={item.propertyId} item={item} />)}
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedItems.map(item => <PropertyListItem key={item.propertyId} item={item} />)}
            </div>
          )}
          {filteredArchived.length > itemsPerPage && (
            <Pagination currentPage={currentPage} totalItems={filteredArchived.length}
              itemsPerPage={itemsPerPage} onPageChange={setCurrentPage} />
          )}
        </div>
      )}

      {/* Sale History Modal */}
      <SaleHistoryModal />

      {/* Gallery Modal */}
      {galleryView && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center" onClick={() => setGalleryView(null)}>
          <button onClick={e => { e.stopPropagation(); setGalleryView(prev => ({ ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length })) }}
            className="absolute start-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors">
            <ChevronLeft size={32} />
          </button>
          <img src={galleryView.images[galleryView.index]} alt=""
            className="max-w-full max-h-full object-contain rounded-lg" onClick={e => e.stopPropagation()} />
          <button onClick={e => { e.stopPropagation(); setGalleryView(prev => ({ ...prev, index: (prev.index + 1) % prev.images.length })) }}
            className="absolute end-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors">
            <ChevronRight size={32} />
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setShowRestoreModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-gray-900 flex items-center gap-2">
                  <RotateCcw size={18} className="text-amber-500" />
                  {t('actions.restore') || 'Restore Listing'}
                </h3>
                <button onClick={() => setShowRestoreModal(false)} className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors">
                  <X size={18} className="text-gray-500" />
                </button>
              </div>
              <div className="mt-3 bg-emerald-50 rounded-xl px-4 py-3 border border-emerald-100">
                <p className="text-sm font-bold text-emerald-800">{restoreTarget.propertyData.title}</p>
                {restoreTarget.propertyData._parentBuildingName && (
                  <p className="text-xs text-emerald-600 mt-0.5 flex items-center gap-1">
                    <Building size={10} /> {restoreTarget.propertyData._parentBuildingName}
                  </p>
                )}
              </div>
            </div>
            <div className="px-6 py-5 space-y-4">
              {/* New price */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">{t('listings.newPrice') || 'New Listing Price'}</label>
                <div className="relative">
                  <DollarSign size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="number" autoFocus
                    value={restoreData.price}
                    onChange={e => setRestoreData(prev => ({ ...prev, price: e.target.value }))}
                    placeholder="0"
                    className="w-full ps-9 pe-4 py-3 text-lg font-bold border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-300 focus:border-amber-400 outline-none"
                  />
                </div>
              </div>

              {/* New owner */}
              {!restoreData.isRentalRestore && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">{t('owners.newOwner') || 'New Owner (Buyer)'}</label>
                  <OwnerSearchSelect
                    value={restoreData.selectedOwner}
                    onChange={owner => setRestoreData(prev => ({ ...prev, selectedOwner: owner }))}
                    placeholder={t('listings.searchOwner') || 'Search owner...'}
                  />
                  <p className="text-xs text-gray-500 mt-1">{t('archive.changeIfNeeded') || 'Change buyer name if needed'}</p>
                </div>
              )}
              {restoreData.isRentalRestore && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">{t('archive.landlord') || 'Landlord (Original Owner)'}</label>
                  <OwnerSearchSelect
                    value={restoreData.selectedOwner}
                    onChange={owner => setRestoreData(prev => ({ ...prev, selectedOwner: owner }))}
                    placeholder={t('listings.searchOwner') || 'Search owner...'}
                  />
                  <p className="text-xs text-gray-500 mt-1">{t('archive.landlordNameInfo') || 'Landlord name from rental record'}</p>
                </div>
              )}

              {restoreError && (
                <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-sm text-red-700">{restoreError}</div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
              <button onClick={() => setShowRestoreModal(false)}
                className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors">
                {t('actions.cancel') || 'Cancel'}
              </button>
              <button
                onClick={handleRestoreSubmit}
                disabled={!restoreData.price || !restoreData.selectedOwner || isRestoring}
                className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                {isRestoring ? (
                  <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> {t('actions.restoring') || 'Restoring...'}</>
                ) : (
                  <><RotateCcw size={14} /> {t('actions.restore') || 'Restore'}</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
