import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import OwnerSelectionModal from './OwnerSelectionModal'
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
  FileText,
  TrendingUp,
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
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [viewMode, setViewMode] = useState('grid')
  const [currentPage, setCurrentPage] = useState(1)
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [showContractOwnerModal, setShowContractOwnerModal] = useState(false)
  const [pendingContractPropertyId, setPendingContractPropertyId] = useState(null)
  const itemsPerPage = 12

  // Compute archived listings (flat + from buildings)
  const allArchived = useMemo(() => {
    if (!project) return []

    // 1) Direct archived listings (non-building)
    const directArchived = (project.listings || []).filter(l => {
      const ls = l.listingStatus || l.listing_status
      return ls === 'archived' || ls === 'rented'
    })

    // 2) Archived apartments inside buildings
    const buildingArchived = (project.buildings || []).flatMap(b => {
      const apts = b.apartmentListings || b.apartment_listings || []
      return apts
        .filter(a => {
          const ls = a.listingStatus || a.listing_status
          return ls === 'archived' || ls === 'rented'
        })
        .map(a => ({
          ...a,
          _parentBuildingName: b.name || b.title,
          _parentBuildingId: b.id,
        }))
    })

    return [...directArchived, ...buildingArchived]
      .sort((a, b) => new Date(b.updatedAt || b.updated_at || b.createdAt || b.created_at || 0) - new Date(a.updatedAt || a.updated_at || a.createdAt || a.created_at || 0))
  }, [project])

  // Filter
  const filteredArchived = useMemo(() => {
    let filtered = allArchived

    if (typeFilter !== 'all') {
      filtered = filtered.filter(l => {
        const ls = l.listingStatus || l.listing_status
        if (typeFilter === 'sold') return ls === 'archived'
        if (typeFilter === 'rent') return ls === 'rented'
        return true
      })
    }

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase()
      filtered = filtered.filter(l =>
        l.title?.toLowerCase().includes(q) ||
        l.ownerName?.toLowerCase().includes(q) ||
        l.type?.toLowerCase().includes(q) ||
        l._parentBuildingName?.toLowerCase().includes(q)
      )
    }

    return filtered
  }, [allArchived, typeFilter, searchTerm])

  useEffect(() => { setCurrentPage(1) }, [searchTerm, typeFilter])

  // Stats
  const stats = useMemo(() => {
    const totalSales = allArchived.length
    const totalRevenue = allArchived.reduce((sum, l) => {
      const history = l.salesHistory || l.sales_history || []
      const lastSale = history[0]
      return sum + (lastSale ? Number(lastSale.sold_price || lastSale.soldPrice || 0) : 0)
    }, 0)
    const soldCount = allArchived.filter(l => (l.listingStatus || l.listing_status) === 'archived').length
    const rentedCount = allArchived.filter(l => (l.listingStatus || l.listing_status) === 'rented').length
    return { totalSales, totalRevenue, soldCount, rentedCount }
  }, [allArchived])

  const getCardImageIndex = (id) => cardImageIndices[id] || 0
  const nextCardImage = (id, total) => setCardImageIndices(prev => ({ ...prev, [id]: ((prev[id] || 0) + 1) % total }))
  const prevCardImage = (id, total) => setCardImageIndices(prev => ({ ...prev, [id]: ((prev[id] || 0) - 1 + total) % total }))

  const handleArchiveContractClick = (listing) => {
    if (onContractClick) {
      onContractClick(listing)
    }
  }

  // Pagination
  const indexOfLast = currentPage * itemsPerPage
  const indexOfFirst = indexOfLast - itemsPerPage
  const paginatedItems = filteredArchived.slice(indexOfFirst, indexOfLast)

  return (
    <>
      {/* Stats Dashboard */}
      {allArchived.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div className="bg-white rounded-xl border border-gray-200 p-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                <Archive size={14} className="text-gray-500" />
              </div>
            </div>
            <p className="text-lg font-black text-gray-900">{stats.totalSales}</p>
            <p className="text-[10px] text-gray-500 font-semibold uppercase">{t('archive.totalArchived') || 'Total Archived'}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                <DollarSign size={14} className="text-emerald-500" />
              </div>
            </div>
            <p className="text-lg font-black text-emerald-600">${stats.totalRevenue.toLocaleString()}</p>
            <p className="text-[10px] text-gray-500 font-semibold uppercase">{t('archive.totalRevenue') || 'Total Revenue'}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center">
                <CheckCircle size={14} className="text-green-500" />
              </div>
            </div>
            <p className="text-lg font-black text-green-600">{stats.soldCount}</p>
            <p className="text-[10px] text-gray-500 font-semibold uppercase">{t('status.sold') || 'Sold'}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                <Home size={14} className="text-indigo-500" />
              </div>
            </div>
            <p className="text-lg font-black text-indigo-600">{stats.rentedCount}</p>
            <p className="text-[10px] text-gray-500 font-semibold uppercase">{t('status.rented') || 'Rented'}</p>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 mb-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <div className="p-1.5 bg-gray-100 rounded-lg">
              <Archive size={16} className="text-gray-500" />
            </div>
            <span className="text-sm font-bold text-gray-900">{filteredArchived.length}</span>
            <span className="text-xs text-gray-500">{t('nav.archive') || 'Archive'}</span>
          </div>

          {/* Search */}
          <div className="flex-1 relative w-full">
            <Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder={t('archive.searchPlaceholder') || 'Search archived...'}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full ps-9 pe-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
            />
          </div>

          {/* Type Filter */}
          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl shrink-0">
            {[
              { value: 'all', label: t('archive.filterAll') || 'All' },
              { value: 'sold', label: `🏷️ ${t('archive.filterSold') || 'Sold'}` },
              { value: 'rent', label: `🏠 ${t('archive.filterRent') || 'Rented'}` },
            ].map(opt => (
              <button
                key={opt.value}
                onClick={() => setTypeFilter(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  typeFilter === opt.value
                    ? opt.value === 'rent' ? 'bg-indigo-500 text-white shadow-sm'
                    : opt.value === 'sold' ? 'bg-gray-700 text-white shadow-sm'
                    : 'bg-white text-gray-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* View Mode */}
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
        <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl">
            <Archive size={28} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{t('archive.noArchived') || 'Nothing Archived'}</h3>
          <p className="text-sm text-gray-500">{t('archive.hint') || 'Listings appear here after a sale or rent contract is completed.'}</p>
        </div>
      ) : filteredArchived.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl">
            <Search size={28} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{t('actions.noResults') || 'No Results'}</h3>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Grid View */}
          {viewMode === 'grid' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-4">
              {paginatedItems.map(listing => {
                const ls = listing.listingStatus || listing.listing_status || 'archived'
                const history = listing.salesHistory || listing.sales_history || []
                const lastSale = history[0]
                const images = listing.images || [listing.image]
                const imgIdx = getCardImageIndex(listing.id)

                return (
                  <div key={listing.id} className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 group flex flex-col h-full opacity-90 hover:opacity-100">
                    <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                      {images && images.length > 0 ? (
                        <img src={images[imgIdx] || images[0]} alt={listing.title}
                          className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 group-hover:scale-105" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gray-100"><Home size={32} className="text-gray-300" /></div>
                      )}
                      {/* Nav arrows */}
                      {images.length > 1 && (
                        <>
                          <button onClick={e => { e.stopPropagation(); prevCardImage(listing.id, images.length) }}
                            className="absolute start-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                            <ChevronLeft size={16} className="text-gray-700" />
                          </button>
                          <button onClick={e => { e.stopPropagation(); nextCardImage(listing.id, images.length) }}
                            className="absolute end-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                            <ChevronRight size={16} className="text-gray-700" />
                          </button>
                        </>
                      )}
                      <div className="absolute top-3 start-3 end-3 flex justify-between items-start">
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${ls === 'rented' ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-white'}`}>
                          {ls === 'rented' ? `🏠 ${t('status.rented') || 'Rented'}` : `✅ ${t('status.sold') || 'Sold'}`}
                        </span>
                        <span className="text-[9px] font-semibold text-gray-400 bg-white px-1.5 py-0.5 rounded border border-gray-100 uppercase">{listing.type}</span>
                      </div>
                    </div>
                    <div className="p-2 sm:p-3 flex flex-col flex-1">
                      <div className="flex items-baseline justify-between mb-1.5">
                        <span className="text-base font-bold text-gray-700">
                          ${(lastSale ? Number(lastSale.sold_price || lastSale.soldPrice || 0) : listing.price || 0).toLocaleString()}
                        </span>
                        {listing.area > 0 && <span className="text-[11px] text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded">{listing.area}m²</span>}
                      </div>
                      <h3 className="text-[13px] font-bold text-gray-800 mb-1 line-clamp-1">{listing.title}</h3>
                      {listing._parentBuildingName && (
                        <p className="text-[10px] text-gray-400 flex items-center gap-1 mb-1">
                          <Building size={10} /> {listing._parentBuildingName}
                        </p>
                      )}
                      {lastSale && (
                        <div className="text-[11px] text-gray-400 mb-2 bg-gray-50 p-1.5 rounded-lg">
                          <p>{t('archive.soldOn') || 'Sold'}: <span className="font-semibold text-gray-600">{new Date(lastSale.sold_date || lastSale.soldDate).toLocaleDateString()}</span></p>
                          {(lastSale.buyer_name || lastSale.buyerName) && <p className="truncate">{lastSale.buyer_name || lastSale.buyerName}</p>}
                        </div>
                      )}
                      <div className="mb-3 bg-gray-50/50 p-1.5 rounded-lg border border-gray-100/50">
                        <p className="text-[11px] font-bold text-gray-800">{listing.ownerName}</p>
                        {listing.ownerPhone && <p className="text-[10px] text-primary font-medium">{listing.ownerPhone}</p>}
                      </div>
                      {canEdit && (
                        <div className="mt-auto flex gap-1.5">
                          <button onClick={() => onRestoreListing(listing)}
                            className="flex-1 flex items-center justify-center gap-1 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-xs font-bold transition-colors">
                            <RotateCcw size={12} /> {t('actions.restore') || 'Restore'}
                          </button>
                          {can('create_contracts') && listing.type !== 'Building' && (
                            <button onClick={() => handleArchiveContractClick(listing)}
                              className="flex-1 flex items-center justify-center gap-1 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg text-xs font-bold transition-colors">
                              <FileText size={12} /> {t('contracts.title') || 'Contract'}
                            </button>
                          )}
                          <button onClick={() => onDeleteListing(listing.id)}
                            className="w-9 flex items-center justify-center py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs transition-colors">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* List View */}
          {viewMode === 'list' && (
            <div className="space-y-3">
              {paginatedItems.map(listing => {
                const ls = listing.listingStatus || listing.listing_status || 'archived'
                const history = listing.salesHistory || listing.sales_history || []
                const lastSale = history[0]
                const images = listing.images || [listing.image]

                return (
                  <div key={listing.id} className="bg-white rounded-xl p-3 shadow-sm hover:shadow-md transition-shadow flex gap-3 items-center">
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 shrink-0 relative">
                      {images[0] ? (
                        <img src={images[0]} alt={listing.title} className="w-full h-full object-cover grayscale" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center"><Home size={20} className="text-gray-300" /></div>
                      )}
                      <span className={`absolute bottom-1 start-1 px-1.5 py-0.5 text-[9px] font-bold rounded ${ls === 'rented' ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-white'}`}>
                        {ls === 'rented' ? t('status.rented') || 'Rented' : t('status.sold') || 'Sold'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-gray-900 truncate">{listing.title}</h4>
                      {listing._parentBuildingName && (
                        <p className="text-[10px] text-gray-400 flex items-center gap-1"><Building size={10} /> {listing._parentBuildingName}</p>
                      )}
                      <p className="text-xs text-gray-500">{listing.ownerName} • {listing.type}</p>
                      <p className="text-sm font-bold text-gray-700">
                        ${(lastSale ? Number(lastSale.sold_price || lastSale.soldPrice || 0) : listing.price || 0).toLocaleString()}
                      </p>
                    </div>
                    {canEdit && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button onClick={() => onRestoreListing(listing)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-xs font-bold transition-colors">
                          <RotateCcw size={12} /> {t('actions.restore') || 'Restore'}
                        </button>
                        <button onClick={() => onDeleteListing(listing.id)}
                          className="w-8 h-8 flex items-center justify-center bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* Pagination */}
          {filteredArchived.length > itemsPerPage && (
            <Pagination
              currentPage={currentPage}
              totalItems={filteredArchived.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          )}
        </div>
      )}
    </>
  )
}
