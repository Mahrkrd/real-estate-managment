import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import L from 'leaflet'
import { useAuthStore } from '../lib/auth'
import { usePropertyStore, useLanguageStore, useAdminStore, useBuildingStore, useProjectStore, useOwnerStore, useListingTypeStore, cities } from '../lib/data'
import { apiClient } from '../lib/api'
import InfiniteScrollSentinel from '../components/InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'
import OwnerSelectionModal from '../components/OwnerSelectionModal'
import PropertyCard from '../components/PropertyCard'
import PropertyListItem from '../components/PropertyListItem'
import TypeSelect from '../components/TypeSelect'
import 'leaflet/dist/leaflet.css'
import {
  MapPin,
  Plus,
  X,
  Save,
  Building,
  Home,
  DollarSign,
  Phone,
  Calendar,
  Maximize,
  Navigation,
  ZoomIn,
  ZoomOut,
  Crosshair,
  Layers,
  Compass,
  Move,
  Image as ImageIcon,
  Search,
  LayoutGrid,
  Upload,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Check,
  CheckCircle,
  Globe,
  User,
  Users,
  ShoppingBag,
  ChevronRight as ChevronRightIcon,
  List as ListIcon,
  LayoutList,
  Edit3
} from 'lucide-react'
import { FileText, Archive, Eye, Bed, Bath, Square, Edit } from 'lucide-react'
import { LISTING_TYPE_CONFIG, TYPE_CONFIG_FALLBACK, getTypeConfig, getTypeColor, hexToRgba } from '../utils/listingTypeColors'

// Map Controls Component
function MapControls({ onZoomIn, onZoomOut, onLocate, onAddMarker, isAddMode, canAdd, isRtl }) {
  const { t } = useLanguageStore()

  return (
    <div className={`absolute ${isRtl ? 'left-4 sm:left-5' : 'right-4 sm:right-5'} top-1/2 -translate-y-1/2 z-[1000] flex flex-col gap-2.5`} style={{ pointerEvents: 'auto' }}>
      {/* Zoom Controls */}
      <div className="flex flex-col overflow-hidden rounded-2xl shadow-2xl border border-gray-100" style={{ background: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(20px)' }}>
        <button
          onClick={onZoomIn}
          title={t('map.zoomIn')}
          className="w-11 h-11 flex items-center justify-center text-gray-500 hover:text-primary hover:bg-primary/8 transition-all duration-200 group"
        >
          <ZoomIn size={16} className="group-hover:scale-125 transition-transform duration-200" />
        </button>
        <div className="h-px bg-gray-100 mx-2" />
        <button
          onClick={onZoomOut}
          title={t('map.zoomOut')}
          className="w-11 h-11 flex items-center justify-center text-gray-500 hover:text-primary hover:bg-primary/8 transition-all duration-200 group"
        >
          <ZoomOut size={16} className="group-hover:scale-125 transition-transform duration-200" />
        </button>
      </div>

      {/* Locate / Center */}
      <button
        onClick={onLocate}
        title={t('map.center')}
        className="w-11 h-11 flex items-center justify-center rounded-2xl shadow-xl border border-gray-100 text-gray-500 hover:text-white hover:bg-primary hover:border-primary transition-all duration-200 group"
        style={{ background: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(20px)' }}
      >
        <Crosshair size={16} className="group-hover:rotate-45 transition-transform duration-300" />
      </button>

      {/* Add Marker */}
      {canAdd && (
        <button
          onClick={onAddMarker}
          title={isAddMode ? t('map.clickToPlace') : t('map.addMarker')}
          className={`w-11 h-11 flex items-center justify-center rounded-2xl shadow-xl border transition-all duration-300 group ${
            isAddMode
              ? 'bg-red-500 border-red-400 text-white shadow-red-300/50 scale-110'
              : 'bg-primary border-primary/80 text-white shadow-primary/30 hover:scale-105 hover:bg-primary-800'
          }`}
          style={{ backdropFilter: 'blur(20px)' }}
        >
          <Plus
            size={17}
            className={`transition-transform duration-300 ${isAddMode ? 'rotate-45' : 'group-hover:rotate-90'}`}
          />
        </button>
      )}
    </div>
  )
}

// Map Event Handler Component
function MapEventHandler({ isAddMode, onMapClick, mapRef }) {
  const map = useMap()

  useEffect(() => {
    if (map) {
      mapRef.current = map
    }
  }, [map, mapRef])

  // Custom cursor when Add Mode is active
  useEffect(() => {
    if (!map) return
    const container = map.getContainer()
    if (!container) return

    if (isAddMode) {
      // Modern Teardrop SVG Marker Pointer
      const pinSvg = `
        <svg width="36" height="42" viewBox="0 0 36 42" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M18 0C8.06 0 0 8.06 0 18C0 30.5 16.5 41 17.2 41.5C17.43 41.67 17.72 41.77 18 41.77C18.28 41.77 18.57 41.67 18.8 41.5C19.5 41 36 30.5 36 18C36 8.06 27.94 0 18 0Z" fill="#1A2A4C" stroke="#fff" stroke-width="2"/>
          <path d="M24 16L18 11.5L12 16V23H16V19H20V23H24V16Z" fill="white"/>
        </svg>
      `.trim()

      const base64 = window.btoa(pinSvg)
      // Hotspot at bottom center
      const cursorUrl = `url("data:image/svg+xml;base64,${base64}") 18 41, crosshair`
      container.style.cursor = cursorUrl
    } else {
      container.style.cursor = ''
    }
  }, [map, isAddMode])

  useEffect(() => {
    if (!map) return

    const handleClick = (e) => {
      if (isAddMode) {
        onMapClick(e)
      } else {
        map.closePopup()
      }
    }

    map.on('click', handleClick)
    return () => {
      map.off('click', handleClick)
    }
  }, [map, isAddMode, onMapClick])

  return null
}

// City Badge Marker Component
// Apartment Pagination Grid Component
function ApartmentPaginationGrid({ buildingId, buildingTitle, initialCount, onSelectApartment, userRole, userId }) {
  const { fetchApartmentsPaginated, refreshListings } = usePropertyStore()
  const { t } = useLanguageStore()
  const [apartments, setApartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [total, setTotal] = useState(initialCount || 0)
  const perPage = 16
  const [hasMore, setHasMore] = useState(true)

  const loadPage = useCallback(async (pageNum) => {
    setLoading(true)
    try {
      const res = await fetchApartmentsPaginated(buildingId, pageNum, perPage, false, true)
      setApartments(prev => pageNum === 1 ? res.data : [...prev, ...res.data])
      setTotal(res.total)
      setCurrentPage(pageNum)
      setHasMore(pageNum < (res.lastPage || Math.ceil(res.total / perPage)) && res.data.length > 0)
    } catch (err) {
      console.error('Failed to load apartments:', err)
    } finally {
      setLoading(false)
    }
  }, [buildingId, fetchApartmentsPaginated])

  useEffect(() => {
    setApartments([])
    setCurrentPage(1)
    setHasMore(true)
    loadPage(1)
  }, [buildingId, refreshListings]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchMore = useCallback(() => {
    if (!loading && hasMore) loadPage(currentPage + 1)
  }, [loading, hasMore, currentPage, loadPage])

  if (loading && apartments.length === 0) {
    return (
      <div className="flex items-center justify-center py-6">
        <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin"></div>
      </div>
    )
  }

  if (total === 0) {
    return <p className="text-xs text-gray-400 italic">{ t('map.noApartments')}</p>
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {apartments.map((apt, index) => {
          const isArchived = apt.listingStatus === 'archived'
          const realIndex = index + 1
          const statusColors = {
            'Sale': 'bg-orange-500 ring-orange-300',
            'Rent': 'bg-blue-500 ring-blue-300',
          }
          const colorClass = isArchived ? 'bg-red-500 ring-red-300' : (statusColors[apt.status] || 'bg-green-500 ring-green-300')

          return (
            <button
              key={apt.id}
              onClick={(e) => {
                e.stopPropagation()
                onSelectApartment({ ...apt, buildingId, buildingTitle, aptIndex: realIndex })
              }}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold transition-all hover:scale-110 cursor-pointer shadow-none border border-white/40 ${colorClass} ${loading ? 'opacity-50' : ''}`}
              title={t('map.unitTooltip', {unit: apt.unit_number || realIndex, status: isArchived ? t('status.sold') : apt.status, floor: apt.floors || '-', price: (apt.price || 0).toLocaleString()})}
            >
              <span className="text-xs leading-none">{realIndex}</span>
            </button>
          )
        })}
      </div>

      {/* Load More */}
      {total > 0 && (
        <div className="mt-4 pt-3 border-t border-gray-100">
          {hasMore && (
            <button
              onClick={fetchMore}
              disabled={loading}
              className="w-full text-[10px] font-bold text-primary hover:bg-primary/5 px-2 py-1.5 rounded transition-colors disabled:opacity-50"
            >
              {loading ? t('pagination.loading') || 'Loading...' : t('pagination.loadMore') || 'Load more'}
            </button>
          )}
          <div className="text-[10px] text-gray-400 text-center italic py-1">
            {t('actions.showing')} {apartments.length} / {total}
          </div>
        </div>
      )}
    </div>
  )
}

// Building Listings Paginated List Component
function BuildingListingsPaginated({ building, expandedBuildingListing, setExpandedBuildingListing, handleArchiveClick, user, can, onAddListing }) {
  const { fetchApartmentsPaginated, refreshListings } = usePropertyStore()
  const { t } = useLanguageStore()
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const perPage = 16
  const [total, setTotal] = useState(building.listings_count || 0)
  const [hasMore, setHasMore] = useState(true)

  const loadPage = useCallback(async (pageNum) => {
    setLoading(true)
    try {
      const res = await fetchApartmentsPaginated(building.id, pageNum, perPage, true, true)
      setListings(prev => pageNum === 1 ? res.data : [...prev, ...res.data])
      setTotal(res.total)
      setCurrentPage(pageNum)
      setHasMore(pageNum < (res.lastPage || Math.ceil(res.total / perPage)) && res.data.length > 0)
    } catch (err) {
      console.error('Failed to load building listings:', err)
    } finally {
      setLoading(false)
    }
  }, [building.id, fetchApartmentsPaginated])

  useEffect(() => {
    setListings([])
    setCurrentPage(1)
    setHasMore(true)
    loadPage(1)
  }, [building.id, refreshListings]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchMore = useCallback(() => {
    if (!loading && hasMore) loadPage(currentPage + 1)
  }, [loading, hasMore, currentPage, loadPage])

  if (loading && listings.length === 0) {
    return (
      <div className="flex items-center justify-center py-6">
        <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin"></div>
      </div>
    )
  }

  if (total === 0) {
    return (
      <div className="flex items-center justify-between py-2">
        <p className="text-xs text-gray-400 italic">{t('map.noListingsInBuilding')}</p>
        {onAddListing && (
          <button
            onClick={(e) => { e.stopPropagation(); onAddListing(building.id) }}
            className="text-[10px] font-bold text-emerald-600 hover:bg-emerald-50 px-2 py-0.5 rounded transition-colors flex items-center gap-1"
          >
            <Plus size={12} /> {t('actions.add') || 'Add'}
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs font-semibold text-gray-600">{t('map.listingsApartments')}</p>
        <div className="flex items-center gap-1">
          {/* NEW: Add Listing button */}
          {onAddListing && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onAddListing(building.id)
              }}
              className="text-[10px] font-bold text-emerald-600 hover:bg-emerald-50 px-2 py-0.5 rounded transition-colors flex items-center gap-1"
              title={t('map.addListingToBuilding')}
            >
              <Plus size={12} /> {t('actions.add') || 'Add'}
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation()
              setPerPage(perPage === 10000 ? 16 : 10000)
              setCurrentPage(1)
            }}
            className="text-[10px] font-bold text-primary hover:bg-primary/5 px-2 py-0.5 rounded transition-colors"
          >
            {perPage === 10000 ? t('map.showPagination') : t('map.noLimit')}
          </button>
        </div>
      </div>

      <div className={`space-y-1.5 max-h-72 overflow-y-auto ${loading ? 'opacity-50' : ''}`}>
        {listings.map(listing => {
          const isExpanded = expandedBuildingListing === listing.id
          const isArchived = listing.listingStatus === 'archived' || listing.listingStatus === 'rented'
          const statusBg = isArchived
            ? 'bg-red-50 text-red-600'
            : listing.status === 'Sale' ? 'bg-emerald-50 text-emerald-700'
            : listing.status === 'Rent' ? 'bg-blue-50 text-blue-700'
            : 'bg-gray-50 text-gray-600'

          return (
            <div key={listing.id} className="border border-gray-100 rounded-xl overflow-hidden bg-white shadow-sm">
              {/* Compact row */}
              <div className="flex items-center gap-2 px-2 py-2">
                {listing.images?.[0] ? (
                  <img src={listing.images[0]} alt="" className="w-9 h-9 rounded-lg object-cover flex-shrink-0" />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <Home size={14} className="text-gray-300" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-900 truncate leading-snug">
                    {listing.unit_number ? `#${listing.unit_number}` : listing.title}
                  </p>
                  <p className="text-[11px] font-bold text-primary">${(listing.price || 0).toLocaleString()}</p>
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-lg font-medium flex-shrink-0 ${statusBg}`}>
                  {isArchived ? (listing.listingStatus === 'rented' ? t('status.rented') : t('status.sold')) : (t(`property.${listing.status?.toLowerCase()}`) || listing.status)}
                </span>
                <button
                  onClick={(e) => { e.stopPropagation(); setExpandedBuildingListing(isExpanded ? null : listing.id) }}
                  className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all flex-shrink-0 ${isExpanded ? 'bg-primary/10 text-primary' : 'text-gray-400 hover:text-primary hover:bg-gray-100'}`}
                >
                  <Eye size={13} />
                </button>
              </div>
              {isExpanded && (
                <div className="p-2 pt-0 border-t bg-gray-50 space-y-1.5">
                  {(() => {
                    const stats = [
                      { label: t('property.rooms'), value: listing.rooms },
                      { label: t('property.beds'), value: listing.bedrooms },
                      { label: t('property.baths'), value: listing.bathrooms },
                      { label: t('property.floors'), value: listing.floors }
                    ].filter(s => s.value > 0);

                    if (stats.length === 0) return null;

                    return (
                      <div className="flex flex-wrap gap-1">
                        {stats.map((stat, idx) => (
                          <span key={idx} className="inline-flex items-center gap-1 text-[10px] bg-white text-gray-600 px-1.5 py-0.5 rounded-full border border-gray-200">
                            <span className="text-gray-400">{stat.label}</span>
                            <span className="font-bold text-gray-800">{stat.value}</span>
                          </span>
                        ))}
                      </div>
                    );
                  })()}
                  <div className="flex flex-wrap gap-1 mt-1">
                    {listing.balcony && <span className="text-[9px] bg-indigo-50 text-indigo-600 px-1 py-0.5 rounded">{t('property.balcony')}</span>}
                    {listing.furnished && <span className="text-[9px] bg-purple-50 text-purple-600 px-1 py-0.5 rounded">{t('property.furnished')}</span>}
                  </div>
                  <div className="flex items-center gap-1 text-xs mt-1">
                    <Phone size={10} className="text-gray-400" />
                    <span className="font-medium text-text truncate max-w-[80px]">
                      {listing.ownerName || listing.owner_name || building.owner_name || building.ownerName || t('property.unknownOwner')}
                    </span>
                    <span className="text-primary text-[10px]">
                      {listing.ownerPhone || listing.owner_phone || building.owner_phone || building.ownerPhone}
                    </span>
                  </div>
                  {listing.facing && <p className="text-[10px] text-gray-500">{t('property.facing')}: {t(`property.${listing.facing.toLowerCase()}`)}</p>}
                  <div className="flex gap-1.5 pt-1">
                    {listing.addedBy === user?.id && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleArchiveClick(listing.id, listing.status)
                        }}
                        className={`flex items-center gap-0.5 text-[10px] text-white px-2 py-0.5 rounded transition-colors ${can('create_contracts') ? 'bg-purple-500 hover:bg-purple-600' : 'bg-orange-500 hover:bg-orange-600'}`}
                      >
                        {can('create_contracts') ? <FileText size={8} /> : <Archive size={8} />} {can('create_contracts') ? t('property.contract') : t('property.archive')}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {total > 16 && (
        <div className="mt-2 pt-2 border-t border-gray-100">
          {hasMore && (
            <button
              onClick={fetchMore}
              disabled={loading}
              className="w-full text-[10px] font-bold text-primary hover:bg-primary/5 px-2 py-1.5 rounded transition-colors disabled:opacity-50"
            >
              {loading ? t('pagination.loading') || 'Loading...' : t('pagination.loadMore') || 'Load more'}
            </button>
          )}
          <span className="text-[10px] text-gray-500 font-medium italic block text-center py-1">
            {t('actions.showing')} {listings.length} / {total}
          </span>
        </div>
      )}
    </div>
  )
}

// ─── Full-Screen Building Listings Panel ────────────────────────────────────
function BuildingListingsFullPanel({ building, onClose, onAddListing, user, can, t, isFavorite, toggleFavorite, adminMap, handleArchiveClick, refreshListings, isPhysicalBuilding = true, isRtl = false }) {
  const { fetchApartmentsPaginated } = usePropertyStore()
  const [allListings, setAllListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [detailAptId, setDetailAptId] = useState(null)
  const [galleryView, setGalleryView] = useState(null) // { images: [], imageIndex: 0 }

  useEffect(() => {
    let isMounted = true
    const loadAll = async () => {
      setLoading(true)
      try {
        const res = await fetchApartmentsPaginated(building.id, 1, 500, isPhysicalBuilding, false)
        if (isMounted) setAllListings(res.data || [])
      } catch (err) {
        console.error('Failed to load building listings:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    loadAll()
    return () => { isMounted = false }
  }, [building.id, fetchApartmentsPaginated, refreshListings])

  const detailApt = allListings.find(a => a.id === detailAptId)
  const detailIsArchived = detailApt && (detailApt.listingStatus === 'archived' || detailApt.listingStatus === 'rented')

  return createPortal(
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[85vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b px-5 py-3 flex items-center justify-between z-10 shrink-0">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <Building size={20} className="text-blue-600" />
            {building.name}
            {!loading && (
              <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-0.5 rounded-lg">
                {allListings.length} units
              </span>
            )}
          </h2>
          <div className="flex items-center gap-2">
            {(user?.role === 'admin' || can?.('create_listings')) && (
              <button
                onClick={() => onAddListing(building.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors"
              >
                <Plus size={13} />
                <span>{t('actions.addListing')}</span>
              </button>
            )}
            <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
            </div>
          ) : allListings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="p-4 bg-gray-100 rounded-2xl mb-4"><Building size={32} className="text-gray-400" /></div>
              <p className="text-gray-600 font-semibold">{t('map.noListingsInBuilding')}</p>
              {(user?.role === 'admin' || can?.('create_listings')) && (
                <button onClick={() => onAddListing(building.id)} className="mt-4 flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-colors">
                  <Plus size={14} />{t('actions.addListing')}
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {allListings.map((apt) => {
                const isArchived = apt.listingStatus === 'archived' || apt.listingStatus === 'rented'
                return (
                  <div key={apt.id} className={`bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md border transition-all duration-200 flex flex-col ${isArchived ? 'border-red-100' : 'border-gray-100/80'}`}>
                    <div className="relative aspect-[16/10] overflow-hidden bg-gray-100 cursor-pointer" onClick={() => { if (apt.images?.length > 0) { setGalleryView({ images: apt.images, imageIndex: 0 }) } }}>
                      {apt.images?.[0] ? (
                        <img src={apt.images[0]} alt={apt.title} className="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center"><Building size={24} className="text-gray-200" /></div>
                      )}
                      <div className="absolute top-2 start-2 flex flex-col gap-1">
                        {!isArchived && (
                          <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full shadow-sm ${apt.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                            {apt.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
                          </span>
                        )}
                        {isArchived && (
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${apt.listingStatus === 'rented' ? 'bg-blue-700 text-white' : 'bg-red-600 text-white'}`}>
                            {apt.listingStatus === 'rented' ? t('status.rented') : t('status.sold')}
                          </span>
                        )}
                      </div>
                      {user?.role !== 'super_admin' && (
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleFavorite(apt.id, user?.id) }}
                          className={`absolute top-2 end-2 w-7 h-7 flex items-center justify-center rounded-full transition-all ${isFavorite(apt.id, user?.id) ? 'bg-red-500 text-white' : 'bg-white/90 text-gray-500 hover:bg-white hover:text-red-500'}`}
                        >
                          <Heart size={13} className={isFavorite(apt.id, user?.id) ? 'fill-current' : ''} />
                        </button>
                      )}
                    </div>
                    <div className="px-3 pt-2.5 pb-3 flex flex-col flex-1">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="text-sm font-semibold text-gray-900 line-clamp-1 flex-1 min-w-0">{apt.title}</h3>
                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight flex-shrink-0 whitespace-nowrap" style={{ color: getTypeColor(apt.type), backgroundColor: hexToRgba(getTypeColor(apt.type), 0.08), borderColor: hexToRgba(getTypeColor(apt.type), 0.25) }}>
                          {t(`property.${apt.type?.toLowerCase()}`) || apt.type}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1 mb-2">
                        <span className="text-base font-bold text-gray-900">${apt.price?.toLocaleString()}</span>
                        {apt.status === 'Rent' && <span className="text-[10px] text-gray-400">{t('property.perMonth')}</span>}
                      </div>
                      {(apt.ownerName || apt.owner_name) && (
                        <div className="flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5 mb-2 w-fit max-w-full">
                          <Users size={10} className="text-gray-400 flex-shrink-0" />
                          <span className="truncate font-medium">{apt.ownerName || apt.owner_name}</span>
                        </div>
                      )}
                      <div className="mt-auto flex items-center justify-end gap-1">
                        <button
                          onClick={() => setDetailAptId(apt.id)}
                          className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-100 rounded-lg transition-all"
                          title={t('actions.viewDetails')}
                        >
                          <Eye size={13} />
                        </button>
                        {apt.addedBy === user?.id && !isArchived && can?.('create_contracts') && (
                          <button
                            onClick={() => { onClose(); handleArchiveClick(apt.id, apt.status) }}
                            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-white text-[10px] font-bold transition-colors ${
                              apt.status === 'Rent' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-500 hover:bg-emerald-600'
                            }`}
                          >
                            <FileText size={11} />
                            {apt.status === 'Rent' ? t('property.rentContract') : t('property.saleContract')}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Apartment detail portal */}
      {galleryView && galleryView.images?.length > 0 && createPortal(
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[9999999] p-4" onClick={() => setGalleryView(null)}>
          <button onClick={() => setGalleryView(null)} className="absolute top-6 right-6 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-50">
            <X size={24} />
          </button>
          <div className="relative w-full h-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            {galleryView.images.length > 1 && (
              <>
                <button onClick={(e) => { e.stopPropagation(); setGalleryView(prev => ({ ...prev, imageIndex: (prev.imageIndex - 1 + prev.images.length) % prev.images.length })) }}
                  className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-14 h-14 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-50`}>
                  <ChevronLeft size={32} className={isRtl ? 'rotate-180' : ''} />
                </button>
                <button onClick={(e) => { e.stopPropagation(); setGalleryView(prev => ({ ...prev, imageIndex: (prev.imageIndex + 1) % prev.images.length })) }}
                  className={`absolute ${isRtl ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 w-14 h-14 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-50`}>
                  <ChevronRight size={32} className={isRtl ? 'rotate-180' : ''} />
                </button>
              </>
            )}
            <img src={galleryView.images[galleryView.imageIndex]} alt="Gallery" className="max-h-[90vh] max-w-full object-contain shadow-2xl rounded-sm" />
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-5 py-2.5 bg-black/60 backdrop-blur-md text-white/90 text-sm font-bold rounded-full border border-white/10">
              {galleryView.imageIndex + 1} / {galleryView.images.length}
            </div>
          </div>
        </div>,
        document.body
      )}

      {detailApt && createPortal(
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100000] p-4" onClick={() => setDetailAptId(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="relative aspect-[16/9] overflow-hidden bg-gray-100 cursor-pointer" onClick={() => { if (detailApt.images?.length > 0) { setDetailAptId(null); setGalleryView({ images: detailApt.images, imageIndex: 0 }) } }}>
              {detailApt.images?.[0] ? (
                <img src={detailApt.images[0]} alt={detailApt.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center"><Building size={32} className="text-gray-200" /></div>
              )}
              <div className="absolute top-2.5 start-2.5 flex flex-col gap-1">
                <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full shadow-sm ${detailApt.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                  {detailApt.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
                </span>
                {detailIsArchived && (
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${detailApt.listingStatus === 'rented' ? 'bg-blue-700 text-white' : 'bg-red-600 text-white'}`}>
                    {detailApt.listingStatus === 'rented' ? t('status.rented') : t('status.sold')}
                  </span>
                )}
              </div>
              <button onClick={() => setDetailAptId(null)} className="absolute top-2 end-2 w-7 h-7 flex items-center justify-center bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors">
                <X size={14} />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-bold text-gray-900 flex-1 min-w-0">{detailApt.title}</h3>
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight flex-shrink-0 whitespace-nowrap" style={{ color: getTypeColor(detailApt.type), backgroundColor: hexToRgba(getTypeColor(detailApt.type), 0.08), borderColor: hexToRgba(getTypeColor(detailApt.type), 0.25) }}>
                  {t(`property.${detailApt.type?.toLowerCase()}`) || detailApt.type}
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-bold text-gray-900">${detailApt.price?.toLocaleString()}</span>
                {detailApt.status === 'Rent' && <span className="text-xs text-gray-400">{t('property.perMonth')}</span>}
              </div>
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
              {(detailApt.ownerName || detailApt.owner_name) && (
                <div className="bg-gradient-to-r from-slate-50 to-blue-50/40 rounded-xl border border-gray-100 p-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Users size={16} className="text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-900 truncate">{detailApt.ownerName || detailApt.owner_name}</p>
                    {(detailApt.ownerPhone || detailApt.owner_phone) && (
                      <a href={`tel:${detailApt.ownerPhone || detailApt.owner_phone}`} className="text-xs text-primary font-medium flex items-center gap-1 mt-0.5 hover:underline">
                        <Phone size={11} /> {detailApt.ownerPhone || detailApt.owner_phone}
                      </a>
                    )}
                  </div>
                </div>
              )}
              {!detailIsArchived && detailApt.addedBy === user?.id && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => { setDetailAptId(null); onClose(); handleArchiveClick(detailApt.id, detailApt.status) }}
                    className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-white text-sm font-semibold transition-colors ${
                      detailApt.status === 'Rent' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-500 hover:bg-emerald-600'
                    }`}
                  >
                    <FileText size={14} />
                    {detailApt.status === 'Rent' ? t('property.rentContract') : t('property.saleContract')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>,
    document.body
  )
}

function CityBadge({ city, landCount, onCityClick }) {
  return (
    <div
      onClick={() => onCityClick(city)}
      className="cursor-pointer hover:scale-110 transition-transform duration-200"
    >
      <div className="relative">
        {/* Badge with count */}
        <div className="bg-gradient-to-br from-green-400 to-green-600 text-white rounded-full w-12 h-12 flex items-center justify-center shadow-lg hover:shadow-2xl transition-shadow border-3 border-white">
          <div className="text-center">
            <div className="text-lg font-bold leading-tight">{landCount}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Legend category metadata
const LEGEND_CATEGORIES = [
  {
    key: 'residential',
    label: { en: 'Residential', badini: 'نیشتەجێبوون', ar: 'سكني' },
    types: ['House', 'Villa', 'Chalet', 'Duplex', 'Townhouse'],
  },
  {
    key: 'commercial',
    label: { en: 'Commercial', badini: 'بازرگانی', ar: 'تجاري' },
    types: ['Building', 'Warehouse', 'Hotel', 'Mall', 'Garage'],
  },
  {
    key: 'land',
    label: { en: 'Land', badini: 'ئەرد', ar: 'أراضي' },
    types: ['Land', 'Farm', 'Commercial Land', 'Garden'],
  },
  {
    key: 'subunit',
    label: { en: 'Units (Inside Building)', badini: 'یەکینەکان (ناو ئاڤاهی)', ar: 'وحدات (داخل المبنى)' },
    types: ['Apartment', 'Studio', 'Penthouse', 'Loft', 'Office', 'Shop', 'Clinic', 'Restaurant', 'Salon', 'Gym', 'Storage'],
  },
]

export default function MapPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user, can } = useAuthStore()
  const { t, language, dir } = useLanguageStore()
  const isRtl = dir === 'rtl'
  const { fetchProperties, properties: storeProperties, getProperties, addProperty, setSelectedProperty, selectedProperty, toggleFavorite, isFavorite, archiveProperty, getArchiveHistory, getCityLandStats, getLandsByCity, addApartment, removeApartment, updateProperty, triggerListingsRefresh, refreshListings } = usePropertyStore()
  const { getAdminById } = useAdminStore()
  const { buildings, fetchBuildings, addBuilding, addListingToBuilding } = useBuildingStore()
  const { projects, fetchProjects } = useProjectStore()
  const { searchOwners } = useOwnerStore()
  const { fetchTypes: fetchListingTypes, getSubunitTypes, typeAllows } = useListingTypeStore()

  useEffect(() => { fetchListingTypes() }, [])
  const [selectedOwner, setSelectedOwner] = useState(null) // owner profile for the add-listing form
  const [showOwnerModal, setShowOwnerModal] = useState(false) // owner selection step before add form
  const [showEditOwnerModal, setShowEditOwnerModal] = useState(false)
  const [showContractOwnerModal, setShowContractOwnerModal] = useState(false)
  const [pendingContractUrl, setPendingContractUrl] = useState('')
  const [selectedContractOwner, setSelectedContractOwner] = useState(null)
  const [properties, setProperties] = useState([])
  const [standaloneProperties, setStandaloneProperties] = useState([]) // listings without a building
  const [cityLandStats, setCityLandStats] = useState([])
  const [selectedCity, setSelectedCity] = useState(null)
  const [showCityModal, setShowCityModal] = useState(false)
  const [cityLands, setCityLands] = useState([])
  const [showAddModal, setShowAddModal] = useState(false)
  const [newMarkerPosition, setNewMarkerPosition] = useState(null)
  const [isClient, setIsClient] = useState(false)
  const [isAddMode, setIsAddMode] = useState(false)
  const [createProjectMode, setCreateProjectMode] = useState(false)
  const [zoomedImage, setZoomedImage] = useState(null)
  const [galleryView, setGalleryView] = useState(null) // {propertyId, imageIndex}

  const [mapZoom, setMapZoom] = useState(13)
  const [selectedImages, setSelectedImages] = useState([])
  const [popupImageIndices, setPopupImageIndices] = useState({})
  const [imageError, setImageError] = useState('')
  const [showArchiveModal, setShowArchiveModal] = useState(false)
  const [archivePropertyId, setArchivePropertyId] = useState(null)
  const [archiveData, setArchiveData] = useState({ ownerName: '', ownerPhone: '', soldPrice: '' })
  const [highlightedPropertyId, setHighlightedPropertyId] = useState(null)
  const [adminMap, setAdminMap] = useState({}) // Cache for admin id -> name mapping
  const [showMarkerList, setShowMarkerList] = useState(false) // Toggle marker list sidebar
  const [showLegend, setShowLegend] = useState(true)        // Toggle map legend
  const [expandedLegendCats, setExpandedLegendCats] = useState(['residential', 'commercial']) // expanded categories
  const mapRef = useRef(null)
  const fileInputRef = useRef(null)
  const markerRefsObj = useRef({})  // Store actual leaflet marker instances
  const [geocodingLoading, setGeocodingLoading] = useState(false)
  const [detectedLocation, setDetectedLocation] = useState(null)

  // Building apartment states
  const [showApartmentModal, setShowApartmentModal] = useState(false)
  const [apartmentBuildingId, setApartmentBuildingId] = useState(null)
  const [selectedApartment, setSelectedApartment] = useState(null)
  const [apartmentFormData, setApartmentFormData] = useState({
    name: '', unitNumber: '', type: 'Apartment', floor: '', price: '', area: '', rooms: '', bedrooms: '', bathrooms: '',
    status: 'Sale', facing: 'North', yearBuilt: '', description: '', balcony: false, furnished: false
  })
  const [selectedApartmentOwner, setSelectedApartmentOwner] = useState(null)
  const [showOwnerModalApartment, setShowOwnerModalApartment] = useState(false)

  // Building states
  const [showBuildingModal, setShowBuildingModal] = useState(false)
  const [showAddListingToBuildingModal, setShowAddListingToBuildingModal] = useState(false)
  const [selectedBuildingId, setSelectedBuildingId] = useState(null)
  // NEW: Owner selection for building listing
  const [selectedBuildingListingOwner, setSelectedBuildingListingOwner] = useState(null)
  const [showOwnerModalBuildingListing, setShowOwnerModalBuildingListing] = useState(false)
  const [expandedBuildingListing, setExpandedBuildingListing] = useState(null) // listing ID inside building popup
  const [showBuildingListingsModal, setShowBuildingListingsModal] = useState(false)
  const [selectedBuildingForListings, setSelectedBuildingForListings] = useState(null)
  const [showStandaloneListingsPanel, setShowStandaloneListingsPanel] = useState(false)
  const [selectedStandaloneProperty, setSelectedStandaloneProperty] = useState(null)
  const [selectedMapDetail, setSelectedMapDetail] = useState(null) // lifted detail modal for map popup listings
  const [buildingFormData, setBuildingFormData] = useState({
    name: '', city: '', country: '', district: '', fullAddress: '', areaNumber: '',
    totalFloors: '', yearBuilt: '', ownerName: '', ownerPhone: '', description: ''
  })
  const [buildingListingFormData, setBuildingListingFormData] = useState({
    title: '', unitNumber: '', type: 'Apartment', status: 'Sale', area: '',
    rooms: '', bedrooms: '', bathrooms: '', floors: '', yearBuilt: '', facing: 'North',
    description: '', balcony: false, furnished: false
  })
  const [buildingImages, setBuildingImages] = useState([])
  const [buildingListingImages, setBuildingListingImages] = useState([])
  const [apartmentImages, setApartmentImages] = useState([])

  // Helper: Clear form fields that are not allowed for the selected type
  const clearIrrelevantFields = (typeName, currentFormData) => {
    const baseFields = { 
      type: typeName, 
      status: currentFormData.status || 'Sale',
      title: currentFormData.title || '',
      city: currentFormData.city || '',
      country: currentFormData.country || '',
      district: currentFormData.district || '',
      fullAddress: currentFormData.fullAddress || ''
    }
    const fieldMapping = {
      price: 'price', area: 'area', areaNumber: 'area_number',
      bedrooms: 'bedrooms', bathrooms: 'bathrooms', rooms: 'rooms',
      floors: 'floors', facing: 'facing', description: 'description',
      yearBuilt: 'year_built', furnished: 'furnished', balcony: 'balcony'
    }
    Object.keys(fieldMapping).forEach(formKey => {
      const dbField = fieldMapping[formKey]
      if (typeAllows(typeName, dbField)) {
        baseFields[formKey] = currentFormData[formKey] || ''
      } else {
        baseFields[formKey] = '' // Clear field not allowed for this type
      }
    })
    return baseFields
  }

  const [formData, setFormData] = useState({
    title: '',
    city: '',
    country: '',
    district: '',
    fullAddress: '',
    type: 'House',
    status: 'Sale',
    price: '',
    area: '',
    areaNumber: '',
    rooms: '',
    bedrooms: '',
    bathrooms: '',
    floors: '',
    yearBuilt: '',
    facing: 'North',
    ownerName: '',
    ownerPhone: ''
  })

  // Edit modal states
  const [showEditModal, setShowEditModal] = useState(false)
  const [editProperty, setEditProperty] = useState(null)
  const [editImages, setEditImages] = useState([])
  const [editImageError, setEditImageError] = useState('')
  const editFileInputRef = useRef(null)
  const [selectedEditOwner, setSelectedEditOwner] = useState(null)

  // Reverse geocoding function using OpenStreetMap Nominatim (free, worldwide)
  const reverseGeocode = useCallback(async (lat, lng) => {
    setGeocodingLoading(true)
    setDetectedLocation(null)
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=en&zoom=18&addressdetails=1`,
        { headers: { 'User-Agent': 'RealEstateManagementSystem/1.0' } }
      )
      const data = await response.json()

      if (data && data.address) {
        const addr = data.address
        // Build city from available fields (priority order)
        const city = addr.city || addr.town || addr.village || addr.municipality || addr.county || addr.state || ''
        const country = addr.country || ''
        const district = addr.suburb || addr.neighbourhood || addr.district || addr.borough || addr.quarter || ''
        const road = addr.road || addr.pedestrian || addr.street || ''
        const state = addr.state || addr.province || addr.region || ''

        // Build full address
        const parts = [road, district, city, state, country].filter(Boolean)
        const fullAddress = parts.join(', ')

        const locationResult = {
          city,
          country,
          district,
          fullAddress,
          displayName: data.display_name || fullAddress,
          raw: addr
        }

        setDetectedLocation(locationResult)

        // Auto-fill form fields
        setFormData(prev => ({
          ...prev,
          city: city || prev.city,
          country,
          district,
          fullAddress
        }))

        return locationResult
      }
    } catch (error) {
      console.error('Reverse geocoding failed:', error)
    } finally {
      setGeocodingLoading(false)
    }
    return null
  }, [])

  // Center coordinates for Duhok
  const center = [36.8676, 43.0059]

  useEffect(() => {
    if (isClient && user) {
      fetchProperties().catch(() => {})
      fetchBuildings().catch(() => {})
      fetchProjects().catch(() => {})
      
      // Check if we're in create project mode
      const mode = searchParams.get('mode')
      if (mode === 'create-project') {
        setCreateProjectMode(true)
        setIsAddMode(true)
      }
    }
  }, [isClient, user, fetchProperties, fetchBuildings, fetchProjects, searchParams])

  useEffect(() => {
    setIsClient(true)
    if (user && storeProperties.length > 0) {
      const urlAdminId = searchParams.get('adminId')

      // If adminId is provided in URL, show only that admin's properties
      if (urlAdminId) {
        const adminProperties = getProperties(user).filter(p => p.addedBy === parseInt(urlAdminId))
        setProperties(adminProperties)
        setStandaloneProperties(adminProperties.filter(p => !p.building_id && !p.projectId))

        // Build admin name map for Super Admin
        if (user.role === 'super_admin') {
          const adminMapping = {}
          adminProperties.forEach(prop => {
            if (prop.addedBy && !adminMapping[prop.addedBy]) {
              const admin = getAdminById(prop.addedBy)
              if (admin) {
                adminMapping[prop.addedBy] = admin.name
              }
            }
          })
          setAdminMap(adminMapping)
        }
      } else {
        // Normal behavior - show user's own or all properties
        const userProperties = getProperties(user)
        setProperties(userProperties)
        setStandaloneProperties(userProperties.filter(p => !p.building_id && !p.projectId))
        // Calculate city land statistics
        const stats = getCityLandStats(user)
        setCityLandStats(stats)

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
    }
  }, [user, storeProperties, getProperties, getCityLandStats, getAdminById, searchParams])

  // Get propertyId from URL for auto-focus
  const urlPropertyId = searchParams.get('propertyId')

  // Handle lat/lng/zoom URL params (e.g. from "View on Map" on other pages)
  useEffect(() => {
    const lat = searchParams.get('lat')
    const lng = searchParams.get('lng')
    const zoom = searchParams.get('zoom')
    if (!isClient || !lat || !lng) return

    let retryCount = 0
    const maxRetries = 15
    let timeoutId = null

    const attemptFly = () => {
      if (!mapRef.current) {
        if (retryCount < maxRetries) { retryCount++; timeoutId = setTimeout(attemptFly, 300) }
        return
      }
      mapRef.current.flyTo([parseFloat(lat), parseFloat(lng)], parseInt(zoom) || 16, {
        animate: true,
        duration: 1.5
      })
    }

    timeoutId = setTimeout(attemptFly, 500)
    return () => { if (timeoutId) clearTimeout(timeoutId) }
  }, [isClient, searchParams])

  // Auto-focus on property from URL parameter
  useEffect(() => {
    if (!isClient || !urlPropertyId) return

    let retryCount = 0
    const maxRetries = 15  // Try for up to 4.5 seconds
    let timeoutId = null
    let animationTimeoutId = null

    const attemptZoom = () => {
      // Check if map is ready
      if (!mapRef.current) {
        if (retryCount < maxRetries) {
          retryCount++
          timeoutId = setTimeout(attemptZoom, 300)
        }
        return
      }

      // Find property
      const property = properties.find(p => p.id === parseInt(urlPropertyId))
      if (!property || !property.lat || !property.lng) {
        if (retryCount < maxRetries) {
          retryCount++
          timeoutId = setTimeout(attemptZoom, 300)
        }
        return
      }

      // Set highlighted property
      setHighlightedPropertyId(property.id)

      // Fly to the property location
      mapRef.current.flyTo([property.lat, property.lng], 17, {
        animate: true,
        duration: 1.5
      })

      // Open popup after animation completes (1.5s) + buffer
      animationTimeoutId = setTimeout(() => {
        const marker = markerRefsObj.current[property.id]
        if (marker) {
          try {
            if (typeof marker.openPopup === 'function') {
              marker.openPopup()
            }
          } catch (e) {
            console.log('Could not open popup:', e)
          }
        }
      }, 2000)
    }

    // Start the zoom attempt after a short delay to ensure everything is loaded
    timeoutId = setTimeout(attemptZoom, 500)

    // Cleanup function
    return () => {
      if (timeoutId) clearTimeout(timeoutId)
      if (animationTimeoutId) clearTimeout(animationTimeoutId)
    }
  }, [isClient, properties, urlPropertyId])

  // Handle city badge click
  const handleCityClick = useCallback((city) => {
    setSelectedCity(city)
    const lands = getLandsByCity(city.name, user)
    setCityLands(lands)
    setShowCityModal(true)

    // Fly to city on map
    if (mapRef.current) {
      mapRef.current.flyTo([city.lat, city.lng], 15, {
        animate: true,
        duration: 1
      })
    }
  }, [user, getLandsByCity])

  // Map control functions
  const handleZoomIn = useCallback(() => {
    if (mapRef.current) {
      mapRef.current.setZoom(mapRef.current.getZoom() + 1)
    }
  }, [])

  const handleZoomOut = useCallback(() => {
    if (mapRef.current) {
      mapRef.current.setZoom(mapRef.current.getZoom() - 1)
    }
  }, [])

  const handleLocate = useCallback(() => {
    if (mapRef.current) {
      mapRef.current.setView(center, 13, { animate: true })
    }
  }, [])

  // Image gallery functions
  const handleOpenImageGallery = (propertyId, imageIndex = 0) => {
    setGalleryView({ propertyId, imageIndex })
  }

  const handleOpenApartmentImageGallery = (apartmentId, imageIndex = 0) => {
    setGalleryView({ apartmentId, imageIndex })
  }

  const handlePreviousImage = () => {
    if (!galleryView) return
    let images = []
    if (galleryView.propertyId) {
      const property = properties.find(p => p.id === galleryView.propertyId)
      if (!property) return
      images = property.images || [property.image]
    } else if (galleryView.apartmentId) {
      const apartment = properties
        .flatMap(p => (p.apartmentListings || []).map(apt => ({ ...apt, buildingId: p.id })))
        .find(apt => apt.id === galleryView.apartmentId)
      if (!apartment) return
      images = apartment.images || []
    }
    const newIndex = (galleryView.imageIndex - 1 + images.length) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const handleNextImageGallery = () => {
    if (!galleryView) return
    let images = []
    if (galleryView.propertyId) {
      const property = properties.find(p => p.id === galleryView.propertyId)
      if (!property) return
      images = property.images || [property.image]
    } else if (galleryView.apartmentId) {
      const apartment = properties
        .flatMap(p => (p.apartmentListings || []).map(apt => ({ ...apt, buildingId: p.id })))
        .find(apt => apt.id === galleryView.apartmentId)
      if (!apartment) return
      images = apartment.images || []
    }
    const newIndex = (galleryView.imageIndex + 1) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }



  const closeGallery = () => {
    setGalleryView(null)
  }

  const handleToggleAddMode = useCallback(() => {
    setIsAddMode(prev => !prev)
  }, [])

  const handleMapClick = useCallback(async (e) => {
    const { lat, lng } = e.latlng
    
    // If in create project mode, redirect back to projects page with coordinates
    if (createProjectMode) {
      navigate(`/projects?lat=${lat}&lng=${lng}`)
      return
    }
    
    if (!isAddMode) return
    // Only admins may add markers â€” super_admin is read-only
    if (user?.role !== 'admin') return

    setNewMarkerPosition([lat, lng])
    // Step 1: Show owner selection modal FIRST
    setShowOwnerModal(true)
    setIsAddMode(false)

    // Auto-detect location name via reverse geocoding
    reverseGeocode(lat, lng)
  }, [isAddMode, user, reverseGeocode, createProjectMode, navigate])

  const flyToProperty = useCallback((property) => {
    if (mapRef.current) {
      mapRef.current.flyTo([property.lat, property.lng], 16, {
        animate: true,
        duration: 1
      })
    }
  }, [])

  // Add another building listing at the same location
  const handleAddListingHere = useCallback(async (property) => {
    if (user?.role !== 'admin') return
    // Use very small random offset so markers spiderfy properly
    const offset = () => (Math.random() - 0.5) * 0.00008
    const lat = property.lat + offset()
    const lng = property.lng + offset()
    setNewMarkerPosition([lat, lng])
    // Pre-fill form with building location data
    setFormData(prev => ({
      ...prev,
      city: property.city || prev.city,
      country: property.country || prev.country,
      district: property.district || prev.district,
      fullAddress: property.fullAddress || prev.fullAddress,
      type: 'Building',
    }))
    setDetectedLocation({
      city: property.city,
      country: property.country,
      district: property.district,
      fullAddress: property.fullAddress,
      displayName: property.fullAddress || `${property.city || ''}, ${property.country || ''}`,
    })
    setShowAddModal(true)
  }, [user])

  // Image handling functions
  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return

    const maxImages = 25
    const totalImages = selectedImages.length + files.length

    if (totalImages > maxImages) {
      setImageError(t('map.maxImagesError').replace('{max}', '25').replace('{tried}', files.length).replace('{have}', selectedImages.length))
      return
    }

    setImageError('')

    // Convert files to base64 for preview, keep File object for upload
    files.forEach(file => {
      const reader = new FileReader()
      reader.onload = (event) => {
        setSelectedImages(prev => [...prev, {
          id: Date.now() + Math.random(),
          url: event.target.result,
          name: file.name,
          file: file
        }])
      }
      reader.readAsDataURL(file)
    })

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const removeImage = (imageId) => {
    setSelectedImages(prev => prev.filter(img => img.id !== imageId))
    setImageError('')
  }

  const getPopupImageIndex = (propertyId) => {
    return popupImageIndices[propertyId] || 0
  }

  const nextPopupImage = (propertyId, totalImages) => {
    setPopupImageIndices(prev => ({
      ...prev,
      [propertyId]: (getPopupImageIndex(propertyId) + 1) % totalImages
    }))
  }

  const prevPopupImage = (propertyId, totalImages) => {
    setPopupImageIndices(prev => ({
      ...prev,
      [propertyId]: (getPopupImageIndex(propertyId) - 1 + totalImages) % totalImages
    }))
  }

  // Archive handlers
  const handleArchiveClick = (propertyId, status) => {
    if (can('create_contracts')) {
      // Show owner selection modal FIRST, then navigate to contract page
      const contractUrl = status === 'Rent'
        ? `/listings/rent/${propertyId}`
        : `/listings/sale/${propertyId}`
      setPendingContractUrl(contractUrl)
      setShowContractOwnerModal(true)
    } else {
      // No contract access â€” open archive modal directly
      setArchivePropertyId(propertyId)
      setShowArchiveModal(true)
    }
  }

  const handleArchiveSubmit = () => {
    if (archivePropertyId && archiveData.ownerName && archiveData.ownerPhone && archiveData.soldPrice) {
      archiveProperty(archivePropertyId, archiveData.ownerName, archiveData.ownerPhone, archiveData.soldPrice)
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

  // â”€â”€ Edit Modal Handlers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleEditClick = (property) => {
    if (user?.role === 'super_admin') return
    if (property.addedBy !== user?.id) {
      alert(t('errors.notAllowedEdit'))
      return
    }

    setEditProperty({ ...property })
    setEditImages(property.images ? property.images.map(url => ({ url, file: null })) : [])
    setEditImageError('')
    // Pre-fill the owner selection if the property has owner_id and name
    setSelectedEditOwner(property.owner_id ? { id: property.owner_id, name: property.ownerName, phone: property.ownerPhone } : null)
    setShowEditModal(true)
  }

  const handleEditImageSelect = (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return

    const maxImages = 25
    const totalImages = editImages.length + files.length
    if (totalImages > maxImages) {
      setEditImageError(`Maximum 25 images allowed. You tried to add ${files.length} but already have ${editImages.length}.`)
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
    setSelectedEditOwner(null)
  }

  const handleEditSave = async (e) => {
    e.preventDefault()
    if (!editProperty) return

    const isBuilding = editProperty.type?.toLowerCase() === 'building'
    if (!editProperty.title || (!isBuilding && !editProperty.price) || !editProperty.area || !editProperty.ownerName || !editProperty.ownerPhone) {
      alert(t('errors.fillRequired'))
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
        ownerId: selectedEditOwner?.id || null,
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
      // Refresh properties to show updated data
      setProperties(getProperties(user))
    } catch (error) {
      alert(t('errors.failedSaveListing') + ': ' + error.message)
    }
  }

  // â”€â”€ Building Apartment Handlers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleAddApartment = async (e) => {
    e.preventDefault()
    if (!apartmentBuildingId) return
    if (!selectedApartmentOwner) {
      alert(t('errors.ownerRequired') || 'Please select an owner profile before adding a listing.')
      return
    }
    try {
      const imageUrls = await Promise.all(
        apartmentImages.map(img =>
          img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url)
        )
      )
      await addApartment(apartmentBuildingId, {
        ...apartmentFormData,
        name: apartmentFormData.name || `${t('property.unit')} ${apartmentFormData.unitNumber || '-'}`,
        type: apartmentFormData.type || 'Apartment',
        price: parseFloat(apartmentFormData.price) || 0,
        area: parseFloat(apartmentFormData.area) || 0,
        rooms: parseInt(apartmentFormData.rooms) || 0,
        bedrooms: parseInt(apartmentFormData.bedrooms) || 0,
        bathrooms: parseInt(apartmentFormData.bathrooms) || 0,
        floor: parseInt(apartmentFormData.floor) || 0,
        balcony: apartmentFormData.balcony,
        furnished: apartmentFormData.furnished,
        unit_number: apartmentFormData.unitNumber,
        ownerName: selectedApartmentOwner.name,
        ownerPhone: selectedApartmentOwner.phone,
        owner_id: selectedApartmentOwner.id,
        images: imageUrls
      })
      setShowApartmentModal(false)
      setApartmentBuildingId(null)
      setApartmentFormData({
        name: '', unitNumber: '', type: 'Apartment', floor: '', price: '', area: '', rooms: '', bedrooms: '', bathrooms: '',
        status: 'Sale', facing: 'North', yearBuilt: '', description: '', balcony: false, furnished: false
      })
      setApartmentImages([])
      setSelectedApartmentOwner(null)
      await fetchProperties()
      await fetchBuildings()
      triggerListingsRefresh() // Trigger apartment grid refresh
    } catch (error) {
      alert(t('errors.failedAddApartment') + ': ' + error.message)
    }
  }

  const handleArchiveApartment = (apt) => {
    if (can('create_contracts')) {
      const contractUrl = apt.status === 'Rent'
        ? `/listings/rent/${apt.id}`
        : `/listings/sale/${apt.id}`
      setPendingContractUrl(contractUrl)
      setShowContractOwnerModal(true)
    } else {
      // No contract access â€” open archive modal directly
      setArchivePropertyId(apt.id)
      setShowArchiveModal(true)
    }
  }

  const goToContractWithOwner = (ownerId) => {
    if (!ownerId || !pendingContractUrl) return
    const separator = pendingContractUrl.includes('?') ? '&' : '?'
    navigate(`${pendingContractUrl}${separator}owner_id=${ownerId}`)
    setPendingContractUrl('')
  }
  const handleRemoveApartment = async (buildingId, aptId) => {
    if (!confirm(t('dialogs.confirmRemoveApartment'))) return
    try {
      await removeApartment(buildingId, aptId)
      setProperties(getProperties(user))
      setSelectedApartment(null)
      triggerListingsRefresh() // Trigger apartment grid refresh
    } catch (error) {
      alert(t('errors.failedRemoveApartment') + ': ' + error.message)
    }
  }

  const handleCreateBuilding = async (e) => {
    e.preventDefault()
    if (!detectedLocation) return alert(t('errors.waitForLocation'))
    try {
      const imageUrls = await Promise.all(
        buildingImages.map(img =>
          img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url)
        )
      )
      await addBuilding({
        ...buildingFormData,
        lat: detectedLocation.lat,
        lng: detectedLocation.lng,
        images: imageUrls
      })
      setShowBuildingModal(false)
      setBuildingImages([])
      setBuildingFormData({
        name: '', city: '', country: '', district: '', fullAddress: '', areaNumber: '',
        totalFloors: '', yearBuilt: '', ownerName: '', ownerPhone: '', description: ''
      })
      await fetchBuildings()
    } catch (error) {
      alert(t('errors.failedCreateBuilding') + ': ' + error.message)
    }
  }

  // NEW: Open owner selection FIRST when adding listing to building
  const handleStartAddListingToBuilding = (buildingId) => {
    setSelectedBuildingId(buildingId)
    setSelectedBuildingListingOwner(null) // Reset owner selection
    setBuildingListingFormData({ // Reset form
      title: '', unitNumber: '', type: 'Apartment', status: 'Sale', price: '', area: '',
      rooms: '', bedrooms: '', bathrooms: '', floors: '', yearBuilt: '', facing: 'North',
      description: '', balcony: false, furnished: false
    })
    setBuildingListingImages([]) // Reset images
    // Open owner modal FIRST (not listing form)
    setShowOwnerModalBuildingListing(true)
  }

  const handleViewBuildingListings = useCallback((building) => {
    setSelectedBuildingForListings(building)
    setShowBuildingListingsModal(true)
  }, [])

  const handleViewListingDetail = useCallback((property) => {
    setSelectedMapDetail(property)
  }, [])

  const handleViewStandaloneListings = useCallback((property) => {
    setSelectedStandaloneProperty(property)
    setShowStandaloneListingsPanel(true)
  }, [])

  const handleCreateListingInStandalone = useCallback((property) => {
    setApartmentBuildingId(property.id)
    setApartmentFormData({
      name: '', unitNumber: '', type: 'Apartment', floor: '', price: '', area: '',
      rooms: '', bedrooms: '', bathrooms: '', status: 'Sale', facing: 'North',
      yearBuilt: '', description: '', balcony: false, furnished: false
    })
    setApartmentImages([])
    setSelectedApartmentOwner(null)
    setShowOwnerModalApartment(true)
  }, [])

  const handleAddListingToBuilding = async (e) => {
    e.preventDefault()
    if (!selectedBuildingId) return
    // IMPORTANT: Owner is now required before submission
    if (!selectedBuildingListingOwner) {
      alert(t('errors.ownerRequired') || 'Please select an owner profile before adding a listing.')
      return
    }
    try {
      const imageUrls = await Promise.all(
        buildingListingImages.map(img =>
          img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url)
        )
      )
      await addListingToBuilding(selectedBuildingId, {
        ...buildingListingFormData,
        price: parseFloat(buildingListingFormData.price) || 0,
        area: parseFloat(buildingListingFormData.area) || 0,
        rooms: parseInt(buildingListingFormData.rooms) || 0,
        bedrooms: parseInt(buildingListingFormData.bedrooms) || 0,
        bathrooms: parseInt(buildingListingFormData.bathrooms) || 0,
        floors: parseInt(buildingListingFormData.floors) || 0,
        unit_number: buildingListingFormData.unitNumber,
        balcony: buildingListingFormData.balcony,
        furnished: buildingListingFormData.furnished,
        images: imageUrls,
        // NEW: Include owner data
        owner_id: selectedBuildingListingOwner?.id,
        ownerName: selectedBuildingListingOwner?.name,
        ownerPhone: selectedBuildingListingOwner?.phone
      })
      
      // Also refresh standalone listings since a new listing was created
      await fetchProperties()
      await fetchBuildings()
      
      // Close modals and reset form state
      setShowAddListingToBuildingModal(false)
      setSelectedBuildingId(null)
      setSelectedBuildingListingOwner(null) // Reset owner selection
      setShowOwnerModalBuildingListing(false) // Close owner modal
      setBuildingListingImages([])
      setBuildingListingFormData({
        title: '', unitNumber: '', type: 'Apartment', status: 'Sale', price: '', area: '',
        rooms: '', bedrooms: '', bathrooms: '', floors: '', yearBuilt: '', facing: 'North',
        description: '', balcony: false, furnished: false
      })
      
      // Show success notification
      const notification = document.createElement('div')
      notification.className = 'fixed top-4 right-4 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-lg z-[99999] font-semibold text-sm flex items-center gap-2 animate-pulse'
      notification.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20,6 9,17 4,12"></polyline>
        </svg>
        ${t('messages.listingAddedSuccessfully') || 'Listing added successfully to building!'}
      `
      document.body.appendChild(notification)
      setTimeout(() => {
        notification.remove()
      }, 4000)
    } catch (error) {
      alert(t('errors.failedAddListingToBuilding') + ': ' + error.message)
    }
  }

  const handleBuildingImageSelect = (e, setter) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return
    files.forEach(file => {
      const reader = new FileReader()
      reader.onload = (event) => {
        setter(prev => prev.length < 25 ? [...prev, { id: Date.now() + Math.random(), url: event.target.result, name: file.name, file }] : prev)
      }
      reader.readAsDataURL(file)
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!newMarkerPosition) return

    // Validate images
    if (selectedImages.length === 0) {
      setImageError(t('errors.minOneImage'))
      return
    }

    const maxImgs = 25

    if (selectedImages.length > maxImgs) {
      setImageError(t('errors.maxTenImages'))
      return
    }

    const propertyData = {
      ...formData,
      price: parseInt(formData.price) || 0,
      area: parseInt(formData.area) || 0,
      rooms: parseInt(formData.rooms) || 0,
      bedrooms: parseInt(formData.bedrooms) || 0,
      bathrooms: parseInt(formData.bathrooms) || 0,
      floors: parseInt(formData.floors) || 0,
      yearBuilt: parseInt(formData.yearBuilt) || null,
      lat: newMarkerPosition[0],
      lng: newMarkerPosition[1],
      // Owner profile FK â€” backend will populate owner_name/owner_phone from this
      ownerId: selectedOwner?.id || null,
    }

    try {
      // Upload images via multipart, collect URLs
      const imageUrls = await Promise.all(
        selectedImages.map(img =>
          img.file
            ? apiClient.uploadImage(img.file)
            : Promise.resolve(img.url)
        )
      )
      propertyData.images = imageUrls

      await addProperty(propertyData)

      // Refresh city statistics
      const stats = getCityLandStats(user)
      setCityLandStats(stats)

      setShowAddModal(false)
      setNewMarkerPosition(null)
      setSelectedImages([])
      setImageError('')
      setDetectedLocation(null)
      setFormData({
        title: '',
        city: '',
        country: '',
        district: '',
        fullAddress: '',
        type: 'House',
        status: 'Sale',
        price: '',
        area: '',
        rooms: '',
        bedrooms: '',
        bathrooms: '',
        floors: '',
        yearBuilt: '',
        facing: 'North',
        ownerName: '',
        ownerPhone: ''
      })
      setSelectedOwner(null)
      setShowOwnerModal(false)
      await fetchProperties()
      await fetchBuildings()
    } catch (error) {
      alert(t('errors.failedSaveListing') + ': ' + error.message)
    }
  }

  const closeModal = () => {
    setShowAddModal(false)
    setShowOwnerModal(false)
    setNewMarkerPosition(null)
    setSelectedImages([])
    setImageError('')
    setDetectedLocation(null)
    setSelectedOwner(null)
  }

  // Dynamic: compute which types are actually on the map
  const activeTypeSet = new Set([
    ...standaloneProperties.map(p => p.type).filter(Boolean),
    ...buildings.flatMap(b => (b.listings || []).map(l => l.type)).filter(Boolean)
  ])
  const hasProjects = projects.filter(p => p.lat && p.lng).length > 0
  const hasBuildings = buildings.filter(b => (b.listings || []).length > 0).length > 0

  if (!isClient) {
    return (
      <div className="h-full flex items-center justify-center bg-white rounded-2xl">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">{t('status.loadingMap')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col gap-4 overflow-hidden">
      {/* Create Project Mode Banner */}
      {createProjectMode && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 rounded-lg">
              <MapPin className="h-5 w-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-sm font-bold text-indigo-900">{t('projects.pickOnMap') || 'Pick Project Location'}</p>
              <p className="text-xs text-indigo-700">{t('map.clickToPlace') || 'Click on the map to place your project marker'}</p>
            </div>
          </div>
          <button
            onClick={() => {
              setCreateProjectMode(false)
              setIsAddMode(false)
              navigate('/projects')
            }}
            className="p-2 hover:bg-indigo-100 rounded-lg transition-colors text-indigo-600"
          >
            <X size={18} />
          </button>
        </div>
      )}
      
      {/* Breadcrumb / View Mode Indicator */}
      {(() => {
        const urlAdminId = searchParams.get('adminId')
        const adminName = urlAdminId && adminMap[parseInt(urlAdminId)] ? adminMap[parseInt(urlAdminId)] : null

        if (urlAdminId && adminName) {
          return (
            <div className="flex items-center space-x-2 text-sm text-gray-600 px-2">
              <Building size={14} className="text-purple-600" />
              <span className="font-medium text-purple-600">{t('map.adminView')}</span>
              <span className="text-gray-400">({adminName}'s {t('navigation.listings')})</span>
            </div>
          )
        } else if (user?.role === 'super_admin') {
          return (
            <div className="flex items-center space-x-2 text-sm text-gray-600 px-2">
              <Globe size={14} className="text-blue-600" />
              <span className="font-medium text-blue-600">{t('map.globalView')}</span>
              <span className="text-gray-400">{t('map.allAdminData')}</span>
              <ChevronRightIcon size={14} className="text-gray-400" />
              <button
                onClick={() => window.location.href = '/super-admin/admins'}
                className="text-blue-600 hover:text-blue-700 font-medium flex items-center space-x-1"
              >
                <Users size={14} />
                <span>{t('navigation.admins')}</span>
              </button>
            </div>
          )
        }
        return null
      })()}

      {/* Header - Hidden on small mobile to save space, but kept for context if enough height */}
      <div className="bg-white rounded-2xl shadow-lg p-3 sm:p-4 hidden sm:block flex-shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-xl flex-shrink-0 ${isAddMode ? 'bg-accent/10 border border-accent/20' : 'bg-primary/10 border border-primary/20'}`}>
              <MapPin className={`h-5 w-5 ${isAddMode ? 'text-accent' : 'text-primary'}`} />
            </div>
            <div>
              <h1 className="text-base sm:text-xl font-bold text-text mb-0.5 leading-tight">{t('map.title')}</h1>
              <p className="text-gray-400 text-[10px] sm:text-xs font-semibold uppercase tracking-wider">
                {isAddMode
                  ? t('map.clickToPlace')
                  : user?.role === 'admin'
                    ? t('map.usePlusToAdd')
                    : t('map.viewLocations')
                }
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between sm:justify-end space-x-4 border-t sm:border-t-0 pt-2 sm:pt-0">
            <div className="text-left sm:text-right">
              <p className="text-text font-bold text-sm leading-none mb-1">{properties.length === 1 ? t('listings.singlePropertyCount') : t('listings.countSummary', { count: properties.length })}</p>
              <p className="text-gray-400 text-[10px] uppercase font-bold tracking-widest">
                {searchParams.get('adminId') ? t('map.adminsProperties') : user?.role === 'super_admin' ? t('map.allProperties') : t('map.yourProperties')}
              </p>
            </div>
            {isAddMode && (
              <span className="px-3 py-1 bg-accent text-white text-[10px] font-black uppercase tracking-widest rounded-full animate-pulse">
                {t('map.addModeActive')}
              </span>
            )}
          </div>
        </div>
      </div>



      {/* Map and Marker List Container */}
      <div className="flex gap-4 flex-1 min-h-0 relative">
        {/* Map Container */}
        <div
          className="bg-white rounded-[2rem] shadow-2xl p-1 sm:p-2 relative flex-1 overflow-hidden"
        >
          {/* Map Controls */}
          <MapControls
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onLocate={handleLocate}
            onAddMarker={handleToggleAddMode}
            isAddMode={isAddMode}
            canAdd={user?.role === 'admin' ? true : (can('create_listings') && !can('view_only'))}
            isRtl={isRtl}
          />

          {/* â”€â”€ Map Legend â”€â”€ */}
          {/* Map Legend (redesigned) */}
          <div className={`absolute ${isRtl ? 'right-3 sm:right-5' : 'left-3 sm:left-5'} bottom-3 sm:bottom-5 z-[1000]`} style={{ maxWidth: '240px', pointerEvents: 'auto' }}>
            {/* Toggle Button */}
            <button
              type="button"
              onClick={() => setShowLegend(v => !v)}
              className="group flex items-center gap-2 px-3.5 py-2 rounded-2xl shadow-xl border border-gray-100/80 text-xs font-semibold text-gray-700 hover:text-primary transition-all duration-200 mb-3"
              style={{ background: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(20px)' }}
            >
              <div className={`p-1 rounded-lg transition-all duration-200 ${showLegend ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-500 group-hover:bg-primary/10 group-hover:text-primary'}`}>
                <Layers size={13} />
              </div>
              <span className={`flex-1 ${isRtl ? 'text-right' : 'text-left'} tracking-wide`}>{t('map.legend')}</span>
              <span
                className={`w-4 h-4 flex items-center justify-center rounded-full transition-all duration-300 text-[10px] ${
                  showLegend ? 'bg-primary text-white rotate-0' : 'bg-gray-100 text-gray-400 rotate-180'
                }`}
              >&#9650;</span>
            </button>

            {showLegend && (
              <div
                className="rounded-2xl shadow-2xl border border-gray-100/80 overflow-hidden"
                style={{
                  background: 'rgba(255,255,255,0.97)',
                  backdropFilter: 'blur(24px)',
                  maxHeight: '52vh',
                  overflowY: 'auto',
                }}
              >
                {LEGEND_CATEGORIES.map((cat) => {
                  const isExpanded = expandedLegendCats.includes(cat.key)
                  const catLabel = cat.label[language] || cat.label.en
                  const activeTypes = cat.types.filter(typeName => activeTypeSet.has(typeName))
                  if (activeTypes.length === 0) return null
                  return (
                    <div key={cat.key} className="border-b border-gray-50 last:border-b-0">
                      <button
                        type="button"
                        onClick={() => setExpandedLegendCats(prev =>
                          prev.includes(cat.key) ? prev.filter(k => k !== cat.key) : [...prev, cat.key]
                        )}
                        className="w-full flex items-center justify-between px-3.5 py-2 hover:bg-gray-50/80 transition-colors text-left"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{catLabel}</span>
                          <span className="text-[9px] font-bold bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded-full">
                            {activeTypes.length}
                          </span>
                        </div>
                        <span className={`text-[9px] text-gray-300 transition-transform duration-200 ${isExpanded ? 'rotate-0' : 'rotate-180'}`}>&#9650;</span>
                      </button>

                      {isExpanded && (
                        <div className="px-3 pb-2.5 pt-0.5 space-y-0.5">
                          {activeTypes.map((typeName) => {
                            const cfg = LISTING_TYPE_CONFIG[typeName]
                            if (!cfg) return null
                            return (
                              <div key={typeName} className="flex items-center gap-2.5 px-1.5 py-1 rounded-xl hover:bg-gray-50 transition-colors group/item">
                                <div
                                  className="w-5 h-5 rounded-lg flex-shrink-0 flex items-center justify-center shadow-sm"
                                  style={{ background: cfg.color + '20', border: `1.5px solid ${cfg.color}40` }}
                                >
                                  <div className="w-2 h-2 rounded-sm" style={{ background: cfg.color }} />
                                </div>
                                <span className="text-[11px] font-medium text-gray-600 group-hover/item:text-gray-900 transition-colors leading-none">
                                  {t(`property.${typeName.toLowerCase()}`) || typeName}
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}

                {(hasProjects || hasBuildings) && (
                  <div className="px-3.5 py-2.5 bg-gray-50/60 space-y-1.5">
                    {hasProjects && (
                      <div className="flex items-center gap-2.5">
                        <div className="w-5 h-5 rounded-lg flex-shrink-0 flex items-center justify-center shadow-sm" style={{ background: '#EEF2FF', border: '1.5px solid #818CF840' }}>
                          <div className="w-2 h-2 rounded-sm" style={{ background: '#4F46E5' }} />
                        </div>
                        <span className="text-[11px] font-medium text-gray-600 leading-none">{t('projects.project') || 'Project'}</span>
                      </div>
                    )}
                    {hasBuildings && (
                      <div className="flex items-center gap-2.5">
                        <div className="w-5 h-5 rounded-lg flex-shrink-0 flex items-center justify-center shadow-sm" style={{ background: '#FFF7ED', border: '1.5px solid #F9731640' }}>
                          <div className="w-2 h-2 rounded-sm" style={{ background: '#F97316' }} />
                        </div>
                        <span className="text-[11px] font-medium text-gray-600 leading-none">{t('map.buildingMarker') || 'Building'}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Marker List Toggle Button (Super Admin Only) */}
          {user?.role === 'super_admin' && (
            <button
              onClick={() => setShowMarkerList(!showMarkerList)}
              title={showMarkerList ? t('sidebar.close') : t('sidebar.menu')}
              className={`absolute bottom-5 ${isRtl ? 'left-5' : 'right-5'} z-[1000] w-11 h-11 flex items-center justify-center rounded-2xl shadow-xl border transition-all duration-200 ${
                showMarkerList
                  ? 'bg-primary border-primary text-white'
                  : 'border-gray-100 text-gray-500 hover:text-primary hover:bg-primary/5'
              }`}
              style={{ background: showMarkerList ? undefined : 'rgba(255,255,255,0.97)', backdropFilter: 'blur(20px)' }}
            >
              <ListIcon size={16} />
            </button>
          )}

          <MapContainer
            key="map-instance"
            center={center}
            zoom={13}
            className="h-full w-full rounded-xl touch-manipulation"
            zoomControl={false}
            ref={mapRef}
          >
            <MapEventHandler
              isAddMode={isAddMode}
              onMapClick={handleMapClick}
              mapRef={mapRef}
            /> 
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

            {/* Property Markers Only - Clean Map */}
            <MarkerClusterGroup
              chunkedLoading
              spiderfyOnMaxZoom={true}
              showCoverageOnHover={false}
              zoomToBoundsOnClick={true}
              maxClusterRadius={200}
              spiderfyDistanceMultiplier={2}
              disableClusteringAtZoom={13}
              iconCreateFunction={(cluster) => {
                const count = cluster.getChildCount()
                const iconSize = 32

                return L.divIcon({
                    html: `
                      <div class="flex items-center justify-center bg-primary text-white font-bold text-xs rounded-full border border-white" 
                           style="width: ${iconSize}px; height: ${iconSize}px;">
                        ${count}
                      </div>`,
                    className: 'custom-cluster-icon',
                    iconAnchor: [iconSize / 2, iconSize / 2],
                    iconSize: [iconSize, iconSize]
                  })
              }}
            >
              {/* â”€â”€ Standalone Listing Markers (no building) â”€â”€ */}
              {standaloneProperties.map((property, index) => {
                

                const isHighlighted = highlightedPropertyId === property.id
                const highlightStyle = isHighlighted
                  ? 'transform: scale(1.15) translateY(-5px); filter: drop-shadow(0 0 10px rgba(59, 130, 246, 0.9));'
                  : 'filter: drop-shadow(0 3px 5px rgba(0, 0, 0, 0.3));'

                // â”€â”€ Type-based color + icon from LISTING_TYPE_CONFIG â”€â”€â”€â”€â”€â”€â”€â”€
                const typeConfig = getTypeConfig(property.type)
                const baseColor = isHighlighted ? '#3B82F6' : typeConfig.color
                const iconPath = typeConfig.iconPath

                // Custom Map Marker HTML (Modern Rounded Teardrop shape)
                const customMarkerHtml = `
                <div style="transition: all 0.3s ease; transform-origin: bottom center; ${highlightStyle}">
                  <svg width="36" height="42" viewBox="0 0 36 42" fill="none" xmlns="http://www.w3.org/2000/svg" class="hover:scale-110 transition-transform cursor-pointer origin-bottom">
                    <defs>
                      <filter id="shadow-${property.id}" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="4" stdDeviation="3" flood-opacity="0.3"/>
                      </filter>
                    </defs>
                    <path d="M18 0C8.06 0 0 8.06 0 18C0 30.5 16.5 41 17.2 41.5C17.43 41.67 17.72 41.77 18 41.77C18.28 41.77 18.57 41.67 18.8 41.5C19.5 41 36 30.5 36 18C36 8.06 27.94 0 18 0Z" 
                          fill="${baseColor}" stroke="white" stroke-width="2.5" filter="${isHighlighted ? '' : `url(#shadow-${property.id})`}"/>
                    ${iconPath}
                  </svg>
                </div>
              `

                const customIcon = L?.divIcon({
                  className: 'bg-transparent border-0',
                  html: customMarkerHtml,
                  iconSize: [36, 42],
                  iconAnchor: [18, 42], // Anchor at the very bottom tip
                  popupAnchor: [0, -42]
                })

                return (
                  <Marker
                    key={property.id}
                    position={[property.lat, property.lng]}
                    icon={customIcon}
                    eventHandlers={{
                      click: () => flyToProperty(property),
                      add: (event) => {
                        // Store reference to the leaflet marker for programmatic popup opening
                        markerRefsObj.current[property.id] = event.target
                      }
                    }}
                  >
                    <Popup
                      className="custom-popup"
                      maxWidth={320}
                      minWidth={280}
                      closeOnClick={false}
                      autoClose={true}
                      closeButton={false}
                    >
                      <PropertyCard
                        property={property}
                        user={user}
                        isFavorite={isFavorite}
                        onToggleFavorite={(id) => toggleFavorite(id, user?.id)}
                        onOpenGallery={(id, idx) => handleOpenImageGallery(id, idx)}
                        onViewOnMap={null}
                        onEdit={property.addedBy === user?.id ? handleEditClick : null}
                        onDelete={null}
                        onContract={property.addedBy === user?.id ? (prop) => handleArchiveClick(prop.id, prop.status) : null}
                        onArchive={null}
                        onShowApartments={null}
                        onCreateListing={property.type === 'Building' && (user?.role === 'admin' || can?.('create_listings')) ? handleCreateListingInStandalone : null}
                        onViewListings={property.type === 'Building' ? handleViewStandaloneListings : null}
                        onViewDetails={property.type !== 'Building' ? handleViewListingDetail : null}
                        getCardImageIndex={getPopupImageIndex}
                        nextCardImage={nextPopupImage}
                        prevCardImage={prevPopupImage}
                        adminMap={adminMap}
                        t={t}
                        can={can}
                        isRtl={isRtl}
                      />
                    </Popup>
                  </Marker>
                )
              })}

              {/* â”€â”€ Building Markers (one marker per building, shows all listings inside) â”€â”€ */}
              {buildings.filter(b => (b.listings || []).length > 0).map((building) => {
                

                const listingsCount = (building.listings || []).length

                const buildingMarkerHtml = `
                <div style="position: relative; width: 50px; height: 70px; transition: all 0.3s ease; transform-origin: bottom center;" class="hover:scale-110">
                  <svg width="50" height="70" viewBox="0 0 50 70" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.25));">
                    <defs>
                      <linearGradient id="buildingGrad-${building.id}" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" style="stop-color:#FB923C;stop-opacity:1" />
                        <stop offset="100%" style="stop-color:#F97316;stop-opacity:1" />
                      </linearGradient>
                      <linearGradient id="roofGrad-${building.id}" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" style="stop-color:#FDBA74;stop-opacity:1" />
                        <stop offset="100%" style="stop-color:#FB923C;stop-opacity:1" />
                      </linearGradient>
                    </defs>
                    
                    <!-- Base pin shape with gradient -->
                    <path d="M25 2 C15 2 7 10 7 20 C7 32 23 48 24.2 48.8 C24.5 49 24.7 49.1 25 49.1 C25.3 49.1 25.5 49 25.8 48.8 C27 48 43 32 43 20 C43 10 35 2 25 2 Z" 
                          fill="url(#buildingGrad-${building.id})" 
                          stroke="white" 
                          stroke-width="2.5"/>
                    
                    <!-- Inner building structure -->
                    <g transform="translate(25, 20)">
                      <!-- Main building body -->
                      <rect x="-10" y="-12" width="20" height="22" fill="white" rx="1"/>
                      
                      <!-- Roof/top accent -->
                      <path d="M-11 -12 L0 -17 L11 -12 Z" fill="url(#roofGrad-${building.id})" stroke="white" stroke-width="0.5"/>
                      
                      <!-- Windows - 3x3 grid -->
                      <rect x="-8" y="-9" width="4" height="3" fill="#1E40AF" rx="0.5"/>
                      <rect x="-2" y="-9" width="4" height="3" fill="#1E40AF" rx="0.5"/>
                      <rect x="4" y="-9" width="4" height="3" fill="#1E40AF" rx="0.5"/>
                      
                      <rect x="-8" y="-4" width="4" height="3" fill="#1E40AF" rx="0.5"/>
                      <rect x="-2" y="-4" width="4" height="3" fill="#1E40AF" rx="0.5"/>
                      <rect x="4" y="-4" width="4" height="3" fill="#1E40AF" rx="0.5"/>
                      
                      <rect x="-8" y="1" width="4" height="3" fill="#1E40AF" rx="0.5"/>
                      <rect x="-2" y="1" width="4" height="3" fill="#1E40AF" rx="0.5"/>
                      <rect x="4" y="1" width="4" height="3" fill="#1E40AF" rx="0.5"/>
                      
                      <!-- Door -->
                      <rect x="-3" y="6" width="6" height="4" fill="#1E40AF" rx="0.5"/>
                    </g>
                    
                    <!-- Listing count badge -->
                    ${listingsCount > 0 ? `
                      <circle cx="40" cy="10" r="9" fill="#EF4444" stroke="white" stroke-width="2.5"/>
                      <text x="40" y="14.5" text-anchor="middle" fill="white" font-size="11" font-weight="bold" font-family="Arial, sans-serif">${listingsCount}</text>
                    ` : ''}
                  </svg>
                </div>
              `

                const buildingIcon = L?.divIcon({
                  className: 'bg-transparent border-0',
                  html: buildingMarkerHtml,
                  iconSize: [50, 70],
                  iconAnchor: [25, 49],
                  popupAnchor: [0, -49],
                })

                return (
                  <Marker
                    key={`building-${building.id}`}
                    position={[building.lat, building.lng]}
                    icon={buildingIcon}
                  >
                    <Popup
                      className="custom-popup"
                      maxWidth={360}
                      minWidth={300}
                      closeOnClick={true}
                      autoClose={true}
                      closeButton={true}
                    >
                      <div className="p-0" style={{ maxWidth: '340px' }}>
                        {/* Building Header Image */}
                        {building.images && building.images.length > 0 && (
                          <img
                            src={building.images[0]}
                            alt={building.name}
                            className="w-full h-32 object-cover rounded-t-lg"
                          />
                        )}
                        <div className="p-3 space-y-2">
                          {/* Building Title */}
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="font-bold text-base text-text flex items-center gap-1.5">
                                <Building size={16} className="text-orange-500" />
                                {building.name}
                              </h3>
                              {building.city && (
                                <p className="text-xs text-gray-500 mt-0.5">{building.city}{building.district ? `, ${building.district}` : ''}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              {/* View All Listings Button */}
                              <button
                                onClick={(e) => { e.stopPropagation(); handleViewBuildingListings(building) }}
                                className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors shadow-sm"
                                title={t('map.viewAllListings')}
                              >
                                <LayoutGrid size={12} />
                                {t('map.viewAllListings')}
                              </button>
                              {/* Add Listing Button */}
                              {(user?.role === 'admin' || can?.('create_listings')) && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleStartAddListingToBuilding(building.id) }}
                                  className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors shadow-sm"
                                  title={t('map.addListingToBuilding')}
                                >
                                  <Plus size={12} />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Building Info */}
                          <div className="flex flex-wrap gap-2 text-xs">
                            {building.totalFloors && (
                              <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-medium">{building.totalFloors} {t('property.floors')}</span>
                            )}
                            {building.yearBuilt && (
                              <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{t('property.built')}: {building.yearBuilt}</span>
                            )}
                            <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded font-medium">{listingsCount} {t('property.listings')}</span>
                          </div>

                          <BuildingListingsPaginated
                            building={building}
                            expandedBuildingListing={expandedBuildingListing}
                            setExpandedBuildingListing={setExpandedBuildingListing}
                            handleArchiveClick={handleArchiveClick}
                            user={user}
                            can={can}
                            onAddListing={handleStartAddListingToBuilding}
                          />
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                )
              })}
            </MarkerClusterGroup >

            {/* New Marker Preview */}
            {
              newMarkerPosition && (() => {
                

                const previewIcon = L?.divIcon({
                  className: 'custom-marker-preview',
                  html: `<div class="w-8 h-8 rounded-full border-3 border-white flex items-center justify-center cursor-pointer hover:scale-110 transition-all duration-300 opacity-70" style="background:#EF4444; box-shadow: 0 4px 14px rgba(239, 68, 68, 0.3);">
                       <svg class="w-4 h-4 text-white fill-current" viewBox="0 0 24 24">
                         <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                       </svg>
                     </div>`,
                  iconSize: [32, 32],
                  iconAnchor: [16, 32]
                })

                return (
                  <Marker position={newMarkerPosition} icon={previewIcon}>
                    <Popup closeOnClick={false} autoClose={false}>
                      <div className="text-center p-3 space-y-2">
                        <MapPin className="mx-auto text-primary" size={20} />
                        <p className="text-sm font-semibold">{t('map.newLocation')}</p>
                        <p className="text-xs text-gray-500">
                          {newMarkerPosition[0].toFixed(4)}, {newMarkerPosition[1].toFixed(4)}
                        </p>
                        <div className="flex flex-col gap-2 pt-1">
                          <button
                            onClick={() => setShowAddModal(true)}
                            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-primary hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors"
                          >
                            <Home size={14} /> {t('map.addStandaloneListing')}
                          </button>
                          <button
                            onClick={() => {
                              if (detectedLocation) {
                                setBuildingFormData(prev => ({
                                  ...prev,
                                  city: detectedLocation.city || '',
                                  country: detectedLocation.country || '',
                                  district: detectedLocation.district || '',
                                  fullAddress: detectedLocation.fullAddress || '',
                                }))
                              }
                              setShowBuildingModal(true)
                            }}
                            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-lg transition-colors"
                          >
                            <Building size={14} /> {t('map.addBuilding')}
                          </button>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                )
              })()
            }

              {/* â”€â”€ Project Markers (one marker per project) â”€â”€ */}
              {projects.filter(p => p.lat && p.lng).map((project) => {
                

                const projectMarkerHtml = `
                <div style="position: relative; width: 52px; height: 72px; transition: all 0.3s ease; transform-origin: bottom center;">
                  <svg width="52" height="72" viewBox="0 0 52 72" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 4px 8px rgba(99,102,241,0.4));">
                    <defs>
                      <linearGradient id="projectGrad-${project.id}" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" style="stop-color:#818CF8;stop-opacity:1" />
                        <stop offset="100%" style="stop-color:#4F46E5;stop-opacity:1" />
                      </linearGradient>
                    </defs>
                    <path d="M26 2C15.5 2 7 10.5 7 21C7 35 26 70 26 70C26 70 45 35 45 21C45 10.5 36.5 2 26 2Z" fill="url(#projectGrad-${project.id})" stroke="white" stroke-width="2"/>
                    <circle cx="26" cy="21" r="12" fill="white" fill-opacity="0.97"/>
                    <rect x="20" y="15" width="5" height="11" fill="#4F46E5" rx="0.8"/>
                    <rect x="26" y="12" width="5" height="14" fill="#4F46E5" rx="0.8"/>
                    <rect x="32" y="17" width="4" height="9" fill="#818CF8" rx="0.8"/>
                    <rect x="17" y="19" width="3" height="7" fill="#818CF8" rx="0.8"/>
                    <rect x="21.5" y="17" width="1.5" height="1.5" fill="white" rx="0.2"/>
                    <rect x="23.5" y="17" width="1.5" height="1.5" fill="white" rx="0.2"/>
                    <rect x="27" y="14" width="1.5" height="1.5" fill="white" rx="0.2"/>
                    <rect x="29" y="14" width="1.5" height="1.5" fill="white" rx="0.2"/>
                    <rect x="27" y="17" width="1.5" height="1.5" fill="white" rx="0.2"/>
                    <rect x="29" y="17" width="1.5" height="1.5" fill="white" rx="0.2"/>
                    <rect x="27" y="20" width="1.5" height="1.5" fill="white" rx="0.2"/>
                    <rect x="29" y="20" width="1.5" height="1.5" fill="white" rx="0.2"/>
                  </svg>
                </div>`

                const projectIcon = L?.divIcon({
                  className: 'bg-transparent border-0',
                  html: projectMarkerHtml,
                  iconSize: [52, 72],
                  iconAnchor: [26, 70],
                  popupAnchor: [0, -70],
                })

                return (
                  <Marker
                    key={`project-${project.id}`}
                    position={[project.lat, project.lng]}
                    icon={projectIcon}
                  >
                    <Popup
                      className="custom-popup"
                      maxWidth={300}
                      minWidth={240}
                      closeOnClick={true}
                      autoClose={true}
                      closeButton={true}
                    >
                      <div className="p-0" style={{ maxWidth: '280px' }}>
                        {project.images && project.images.length > 0 && (
                          <img
                            src={project.images[0]}
                            alt={project.name}
                            className="w-full h-28 object-cover rounded-t-lg"
                          />
                        )}
                        <div className="p-3 space-y-2">
                          <div>
                            <h3 className="font-bold text-base text-text">{project.name}</h3>
                            {project.developerName && (
                              <p className="text-xs text-gray-500 mt-0.5">{project.developerName}</p>
                            )}
                            {project.city && (
                              <p className="text-xs text-gray-500">{project.city}{project.country ? `, ${project.country}` : ''}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-medium">{project.listingsCount || 0} {t('projects.listings') || 'Listings'}</span>
                            <span className={`px-2 py-0.5 rounded font-medium ${project.status === 'completed' ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700'}`}>
                              {project.status === 'completed' ? (t('projects.completed') || 'Completed') : (t('projects.active') || 'Active')}
                            </span>
                          </div>
                          <a
                            href={`/projects/${project.id}`}
                            className="block w-full text-center px-3 py-2 bg-indigo-600 hover:bg-indigo-700  text-sm font-semibold rounded-lg transition-colors"
                           
                        >
                            {t('projects.viewProject') || 'View Project'}
                          </a>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                )
              })}

          </MapContainer >
        </div >

        {/* Marker List Sidebar (Super Admin Only) */}
        {
          user?.role === 'super_admin' && showMarkerList && (
            <div className="bg-white rounded-2xl shadow-lg p-4 flex flex-col" style={{ width: '350px', height: 'calc(100vh - 200px)', minHeight: '400px' }}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <ListIcon size={18} className="text-primary" />
                  <h3 className="font-semibold text-text">{t('map.allMarkers')}</h3>
                </div>
                <span className="bg-primary text-white text-xs font-bold px-2 py-1 rounded-full">
                  {properties.length}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2">
                {properties.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center py-8">
                    <MapPin size={32} className="text-gray-300 mb-2" />
                    <p className="text-sm text-gray-500">{t('map.noMarkersFound')}</p>
                  </div>
                ) : (
                  properties.map((property) => (
                    <div
                      key={property.id}
                      onClick={() => {
                        if (mapRef.current) {
                          mapRef.current.setView([property.lat, property.lng], 15)
                          setHighlightedPropertyId(property.id)
                        }
                      }}
                      className={`p-3 rounded-lg cursor-pointer transition-all border-2 hover:shadow-md ${highlightedPropertyId === property.id
                        ? 'border-primary bg-blue-50'
                        : 'border-gray-200 bg-gray-50 hover:bg-white'
                        }`}
                    >
                      <div className="flex items-start justify-between mb-1">
                        <p className="text-xs font-medium text-gray-500">ID: {property.id}</p>
                        <span className="text-xs px-2 py-0.5 bg-gray-200 rounded text-gray-700">
                          {t(`property.${property.type?.toLowerCase()}`)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-text truncate">{property.title}</p>
                      <div className="mt-1 space-y-1">
                        <p className="text-xs text-gray-600">
                           ${property.price.toLocaleString()}
                        </p>
                        {adminMap[property.addedBy] && (
                          <p className="text-xs text-blue-600 font-medium">
                             {adminMap[property.addedBy]}
                          </p>
                        )}
                        <p className="text-xs text-gray-500 flex items-center space-x-1">
                          <Calendar size={10} />
                          <span>{property.dateAdded || 'N/A'}</span>
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )
        }
      </div >

      {/* Add Property Modal */}
      {
        showAddModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-2 sm:p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[95vh] overflow-y-auto">
              <div className="p-4 sm:p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-4 sm:mb-6">
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-text">{t('forms.addNewProperty')}</h2>
                    {newMarkerPosition && (
                      <p className="text-xs text-gray-500 flex items-center mt-1">
                        <MapPin size={12} className="mr-1" />
                        {newMarkerPosition[0].toFixed(6)}, {newMarkerPosition[1].toFixed(6)}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={closeModal}
                    className="p-2 hover:bg-gray-100 rounded-xl transition-colors touch-manipulation"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Detected Location Banner */}
                {geocodingLoading && (
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm text-blue-700">{t('status.detectingLocation')}</span>
                  </div>
                )}
                {!geocodingLoading && detectedLocation && (
                  <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <div className="flex items-start space-x-2">
                      <MapPin size={16} className="text-emerald-600 mt-0.5 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-emerald-800"> {t('status.locationDetected')}</p>
                        <p className="text-xs text-emerald-700 mt-0.5 break-words">{detectedLocation.displayName}</p>
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {detectedLocation.city && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                               {detectedLocation.city}
                            </span>
                          )}
                          {detectedLocation.district && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                               {detectedLocation.district}
                            </span>
                          )}
                          {detectedLocation.country && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                               {detectedLocation.country}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    {/* Type */}
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-text mb-1">{t('forms.type')} *</label>
                      <TypeSelect
                        value={formData.type}
                        onChange={(name) => {
                          const clearedForm = clearIrrelevantFields(name, formData)
                          setFormData(clearedForm)
                        }}
                        required
                        excludeSubunits={true}
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary touch-manipulation font-medium bg-gray-50 text-gray-800"
                      />
                    </div>

                    {/* Title */}
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-text mb-1">
                        {t('forms.propertyTitle')} *
                      </label>
                      <input
                        type="text"
                        required
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent touch-manipulation"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder={t('forms.titlePlaceholder')}
                      />
                    </div>

                    {/* Image Upload Section */}
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-text mb-2">
                        {t('forms.propertyImages')} * <span className="text-gray-400 font-normal">(1-25 {t('forms.images')})</span>
                      </label>

                      {/* Hidden File Input */}
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleImageSelect}
                      />

                      {/* Upload Button */}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full flex items-center justify-center space-x-2 py-4 px-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-primary hover:bg-primary/5 transition-colors touch-manipulation"
                      >
                        <Upload size={20} className="text-gray-400" />
                        <span className="text-gray-600">
                          {selectedImages.length === 0
                            ? t('forms.selectImages')
                            : t('forms.addMoreImages')}
                        </span>
                      </button>

                      {/* Image Error */}
                      {imageError && (
                        <p className="text-red-500 text-sm mt-2">{imageError}</p>
                      )}

                      {/* Image Counter */}
                      <p className="text-sm text-gray-500 mt-2">
                        {selectedImages.length}/10 {t('forms.imagesSelected')}
                      </p>

                      {/* Image Thumbnails Preview */}
                      {selectedImages.length > 0 && (
                        <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-48 overflow-y-auto p-1">
                          {selectedImages.map((img, index) => (
                            <div key={img.id} className="relative group aspect-square">
                              <img
                                src={img.url}
                                alt={`Selected ${index + 1}`}
                                className="w-full h-full object-cover rounded-lg"
                              />
                              {index === 0 && (
                                <span className="absolute top-1 left-1 px-1.5 py-0.5 bg-primary text-white text-xs rounded">
                                  Cover
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => removeImage(img.id)}
                                className="absolute top-1 right-1 p-1 bg-red-500 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity touch-manipulation"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Address details are auto-collected silently via map click (city, country, district). */}

                    {/* Full Address (auto-filled, spanning full width) */}
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-text mb-1">
                        {t('forms.fullAddress')} {formData.fullAddress && <span className="text-emerald-600 text-xs">({t('status.autoDetected')})</span>}
                      </label>
                      <input
                        type="text"
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary touch-manipulation"
                        value={formData.fullAddress}
                        onChange={(e) => setFormData({ ...formData, fullAddress: e.target.value })}
                        placeholder={t('placeholders.autoDetected')}
                      />
                    </div>

                    {/* Status */}
                    {typeAllows(formData.type, 'price') && (
                      <div>
                        <label className="block text-sm font-medium text-text mb-1">{t('forms.status')}</label>
                        <select
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary touch-manipulation"
                          value={formData.status}
                          onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        >
                          <option value="Sale">{t('property.forSale')}</option>
                          <option value="Rent">{t('property.forRent')}</option>
                        </select>
                      </div>
                    )}

                    {/* Price */}
                    {typeAllows(formData.type, 'price') && (
                      <div>
                        <label className="block text-sm font-medium text-text mb-1">
                          {t('forms.price')} (${formData.status === 'Rent' ? '/' + t('property.month') : ''}) *
                        </label>
                        <input
                          type="number"
                          required
                          min="0"
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary touch-manipulation"
                          value={formData.price}
                          onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                          placeholder="250000"
                        />
                      </div>
                    )}

                    {/* Area */}
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('forms.area')} (mÂ²) *</label>
                      <input
                        type="number"
                        required
                        min="0"
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary touch-manipulation"
                        value={formData.area}
                        onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                        placeholder="300"
                      />
                    </div>

                    {/* Area Number */}
                    {typeAllows(formData.type, 'area_number') && (
                      <div>
                        <label className="block text-sm font-medium text-text mb-1">{t('forms.areaNumber')}</label>
                        <input
                          type="text"
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary touch-manipulation"
                          value={formData.areaNumber}
                          onChange={(e) => setFormData({ ...formData, areaNumber: e.target.value })}
                          placeholder={t('forms.unitNumberPlaceholder') || 'A-1'}
                        />
                      </div>
                    )}

                    {/* Rooms */}
                    {typeAllows(formData.type, 'rooms') && (
                      <div>
                        <label className="block text-sm font-medium text-text mb-1">{t('forms.totalRooms')}</label>
                        <input
                          type="number"
                          min="0"
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary touch-manipulation"
                          value={formData.rooms}
                          onChange={(e) => setFormData({ ...formData, rooms: e.target.value })}
                          placeholder="5"
                        />
                      </div>
                    )}

                    {/* Bedrooms */}
                    {typeAllows(formData.type, 'bedrooms') && (
                      <div>
                        <label className="block text-sm font-medium text-text mb-1">{t('forms.bedrooms')}</label>
                        <input
                          type="number"
                          min="0"
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary touch-manipulation"
                          value={formData.bedrooms}
                          onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })}
                          placeholder="3"
                        />
                      </div>
                    )}

                    {/* Bathrooms */}
                    {typeAllows(formData.type, 'bathrooms') && (
                      <div>
                        <label className="block text-sm font-medium text-text mb-1">{t('forms.bathrooms')}</label>
                        <input
                          type="number"
                          min="0"
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary touch-manipulation"
                          value={formData.bathrooms}
                          onChange={(e) => setFormData({ ...formData, bathrooms: e.target.value })}
                          placeholder="2"
                        />
                      </div>
                    )}

                    {/* Floors */}
                    {typeAllows(formData.type, 'floors') && (
                      <div>
                        <label className="block text-sm font-medium text-text mb-1">{t('forms.floors')}</label>
                        <input
                          type="number"
                          min="0"
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary touch-manipulation"
                          value={formData.floors}
                          onChange={(e) => setFormData({ ...formData, floors: e.target.value })}
                          placeholder="2"
                        />
                      </div>
                    )}

                    {/* Year Built */}
                    {typeAllows(formData.type, 'year_built') && (
                      <div>
                        <label className="block text-sm font-medium text-text mb-1">{t('forms.yearBuilt')}</label>
                        <input
                          type="number"
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary touch-manipulation"
                          value={formData.yearBuilt}
                          onChange={(e) => setFormData({ ...formData, yearBuilt: e.target.value })}
                          placeholder="2020"
                        />
                      </div>
                    )}

                    {/* Facing */}
                    {typeAllows(formData.type, 'facing') && (
                      <div>
                        <label className="block text-sm font-medium text-text mb-1">{t('property.facing')}</label>
                        <select
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary touch-manipulation"
                          value={formData.facing}
                          onChange={(e) => setFormData({ ...formData, facing: e.target.value })}
                        >
                          <option value="North">{t('property.north')}</option>
                          <option value="South">{t('property.south')}</option>
                          <option value="East">{t('property.east')}</option>
                          <option value="West">{t('property.west')}</option>
                          <option value="Northeast">{t('property.northeast')}</option>
                          <option value="Northwest">{t('property.northwest')}</option>
                          <option value="Southeast">{t('property.southeast')}</option>
                          <option value="Southwest">{t('property.southwest')}</option>
                        </select>
                      </div>
                    )}

                    {/* Owner Profile Badge (selected in previous step) */}
                    {selectedOwner && (
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-text mb-1">{t('property.owner') || 'Owner'}</label>
                        <div className="flex items-center gap-3 p-3 bg-primary/5 border border-primary/20 rounded-xl">
                          <div className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center flex-shrink-0">
                            <User size={16} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900 truncate">{selectedOwner.name}</p>
                            {selectedOwner.phone && <p className="text-xs text-gray-500">{selectedOwner.phone}</p>}
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowOwnerModal(true)}
                            className="text-xs text-primary hover:underline font-medium"
                          >
                            {t('actions.change') || 'Change'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Buttons */}
                  <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 pt-6 border-t">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors touch-manipulation"
                    >
                      {t('actions.cancel')}
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-4 py-3 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors flex items-center justify-center space-x-2 touch-manipulation"
                    >
                      <Save size={16} />
                      <span>{t('actions.saveProperty')}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )
      }

      {/* Owner Selection Modal (Add form) */}
      <OwnerSelectionModal
        open={showOwnerModal}
        onClose={closeModal}
        onSelect={(owner) => {
          setSelectedOwner(owner)
          setFormData(f => ({
            ...f,
            ownerName: owner?.name || '',
            ownerPhone: owner?.phone || '',
          }))
          setShowOwnerModal(false)
          setShowAddModal(true)
        }}
        t={t}
        preSelected={selectedOwner}
      />

      {/* Owner Selection Modal (Edit form) */}
      <OwnerSelectionModal
        open={showEditOwnerModal}
        onClose={() => setShowEditOwnerModal(false)}
        onSelect={(owner) => {
          setSelectedEditOwner(owner)
          setEditProperty(p => ({
            ...p,
            ownerName: owner?.name || '',
            ownerPhone: owner?.phone || '',
          }))
          setShowEditOwnerModal(false)
        }}
        t={t}
        preSelected={selectedEditOwner}
      />

      <OwnerSelectionModal
        open={showContractOwnerModal}
        onClose={() => setShowContractOwnerModal(false)}
        onSelect={(owner) => {
          setSelectedContractOwner(owner)
          setShowContractOwnerModal(false)
          goToContractWithOwner(owner?.id)
        }}
        t={t}
        preSelected={selectedContractOwner}
      />

      {/* Owner Selection Modal (Add Apartment form) â€” Opens FIRST, then auto-opens form */}
      <OwnerSelectionModal
        open={showOwnerModalApartment}
        onClose={() => setShowOwnerModalApartment(false)}
        onSelect={(owner) => {
          setSelectedApartmentOwner(owner)
          setShowOwnerModalApartment(false)
          // After owner is selected, automatically open the apartment form
          setShowApartmentModal(true)
        }}
        t={t}
        preSelected={selectedApartmentOwner}
      />

      {/* NEW: Owner Selection Modal (Add Listing to Building) - Opens FIRST */}
      <OwnerSelectionModal
        open={showOwnerModalBuildingListing}
        onClose={() => {
          setShowOwnerModalBuildingListing(false)
          setSelectedBuildingId(null)
          setSelectedBuildingListingOwner(null)
        }}
        onSelect={(owner) => {
          setSelectedBuildingListingOwner(owner)
          setShowOwnerModalBuildingListing(false)
          // After owner selected, automatically open the listing form
          setShowAddListingToBuildingModal(true)
        }}
        t={t}
        preSelected={selectedBuildingListingOwner}
      />

      {/* Archive Property Modal */}
      {
        showArchiveModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
            <div className="bg-white rounded-2xl max-w-md w-full mx-4 overflow-hidden">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-text">{t('property.saleContract')}</h2>
                  <button
                    onClick={closeArchiveModal}
                    className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <p className="text-gray-600 mb-4">
                  {t('property.enterNewOwnerInfo')}
                </p>

                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-text mb-2">
                      {t('forms.newOwnerName')} *
                    </label>
                    <input
                      type="text"
                      value={archiveData.ownerName}
                      onChange={(e) => setArchiveData({ ...archiveData, ownerName: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent touch-manipulation"
                      placeholder={t('placeholders.ownerName')}
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-2">
                      {t('forms.newOwnerPhone')} *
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
                      {t('forms.finalSoldPrice')} ($) *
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
                    {t('actions.cancel')}
                  </button>
                  <button
                    onClick={handleArchiveSubmit}
                    disabled={!archiveData.ownerName || !archiveData.ownerPhone || !archiveData.soldPrice}
                    className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2 touch-manipulation"
                  >
                    <Building size={16} />
                    <span>{t('property.saleContract')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }

      {
        galleryView && (() => {
          let images = []
          if (galleryView.propertyId) {
            const property = properties.find(p => p.id === galleryView.propertyId)
            images = property?.images || [property?.image]
          } else if (galleryView.apartmentId) {
            const apartment = properties
              .flatMap(p => (p.apartmentListings || []).map(apt => ({ ...apt, buildingId: p.id })))
              .find(apt => apt.id === galleryView.apartmentId)
            images = apartment?.images || []
          }
          const currentImage = images[galleryView.imageIndex]

          return (
            <div
              className="fixed inset-0 bg-black/95 flex items-center justify-center z-[9999999] p-4"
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
                    className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 p-3 bg-white/20 hover:bg-white/40 text-white rounded-full transition-colors touch-manipulation z-40`}
                  >
                    <ChevronLeft size={28} className={isRtl ? 'transform rotate-180' : ''} />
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
                      handleNextImageGallery()
                    }}
                    className={`absolute ${isRtl ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 p-3 bg-white/20 hover:bg-white/40 text-white rounded-full transition-colors touch-manipulation z-40`}
                  >
                    <ChevronRight size={28} className={isRtl ? 'transform rotate-180' : ''} />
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
        })()
      }

      {/* City Land Properties Modal */}
      {
        showCityModal && selectedCity && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-2 sm:p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-4 sm:p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-4 sm:mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-text">{selectedCity.name}</h2>
                    <p className="text-gray-600 text-sm mt-1">
                      {cityLands.length === 1 ? t('map.landPropertyCount').replace('{count}', cityLands.length) : t('map.landPropertiesCount').replace('{count}', cityLands.length)}
                    </p>
                  </div>
                  <button
                    onClick={() => setShowCityModal(false)}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <X size={24} className="text-gray-500" />
                  </button>
                </div>

                {/* Land Properties List */}
                <div className="space-y-3">
                  {cityLands.length === 0 ? (
                    <div className="text-center py-8">
                      <MapPin className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500">{t('map.noLandProperties')}</p>
                    </div>
                  ) : (
                    cityLands.map(land => (
                      <div
                        key={land.id}
                        onClick={() => {
                          flyToProperty(land)
                          setShowCityModal(false)
                        }}
                        className="p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all cursor-pointer hover:border-primary"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <h3 className="font-bold text-text mb-1">{land.title}</h3>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                              <div className="flex items-center text-gray-600">
                                <DollarSign size={14} className="mr-1" />
                                <span className="font-medium">{land.price.toLocaleString()}</span>
                              </div>
                              <div className="flex items-center text-gray-600">
                                <Building size={14} className="mr-1" />
                                <span>{land.area.toLocaleString()} mÂ²</span>
                              </div>
                              <div className="flex items-center text-gray-600">
                                <span className={`inline-block px-2 py-1 rounded text-xs font-semibold ${land.status === 'Sale'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-blue-100 text-blue-700'
                                  }`}>
                                  {land.status}
                                </span>
                              </div>
                              <div className="flex items-center text-gray-600">
                                <Phone size={14} className="mr-1" />
                                <span className="text-xs">{land.ownerPhone}</span>
                              </div>
                            </div>
                          </div>
                          {land.images && land.images[0] && (
                            <div className="flex-shrink-0">
                              <img
                                src={land.images[0]}
                                alt={land.title}
                                className="w-20 h-20 rounded-lg object-cover"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Footer Buttons */}
                <div className="flex gap-3 mt-6 pt-6 border-t">
                  <button
                    onClick={() => setShowCityModal(false)}
                    className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors touch-manipulation"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => {
                      if (mapRef.current) {
                        mapRef.current.flyTo([selectedCity.lat, selectedCity.lng], 14, {
                          animate: true,
                          duration: 1
                        })
                      }
                    }}
                    className="flex-1 px-4 py-3 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors flex items-center justify-center space-x-2 touch-manipulation"
                  >
                    <Navigation size={16} />
                    <span>{t('map.zoomToCity')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }

      {/* â”€â”€ Add Apartment Modal â”€â”€ */}
      {
        showApartmentModal && (() => {
          const aptType = apartmentFormData.type || 'Apartment'
          const showLiving = typeAllows(aptType, 'bedrooms')
          const showStudioBath = typeAllows(aptType, 'bathrooms') && !typeAllows(aptType, 'bedrooms')
          const showFloorFacing = typeAllows(aptType, 'floors')
          return (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-[99999] p-0 sm:p-4" onClick={() => { setShowApartmentModal(false); setApartmentImages([]) }}>
              <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full sm:max-w-2xl max-h-[95vh] flex flex-col" onClick={(e) => e.stopPropagation()}>

                {/* Header */}
                <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-gray-100 flex-shrink-0">
                  <div>
                    <h2 className="text-xl font-black text-text flex items-center gap-2">
                      <span className="w-8 h-8 rounded-xl bg-blue-100 flex items-center justify-center">
                        <Building size={18} className="text-blue-600" />
                      </span>
                      {t('actions.addApartment') || 'Add Unit'}
                    </h2>
                    <p className="text-xs text-gray-400 mt-0.5">{t('map.fillDetails')}</p>
                  </div>
                  <button onClick={() => { setShowApartmentModal(false); setApartmentImages([]); setSelectedApartmentOwner(null) }} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                    <X size={20} />
                  </button>
                </div>

                {/* Scrollable body */}
                <div className="overflow-y-auto flex-1 px-5 py-4">
                  <form onSubmit={handleAddApartment} className="space-y-5" id="apartment-form">

                    {/* Step 1: Type + Status â€” most important, shown first */}
                    <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2.5">{t('forms.unitType') || 'UNIT TYPE & LISTING'}</p>
                      {(() => {
                        const TYPE_ICONS = { Apartment:'🏠', Studio:'🎭', Penthouse:'🏙️', Office:'🏢', Shop:'🏪', House:'🏡', Villa:'🏰', Land:'🗺️', Building:'🏗️', Farm:'🌾', Chalet:'⛺', Clinic:'🏥', Restaurant:'🍽️', Salon:'✂️', Gym:'💪', Storage:'📦' }
                        // Only show sub-unit types (Apartment, Studio, Office, Shop, etc.) - not main listings
                        const items = getSubunitTypes().length > 0 ? getSubunitTypes() : [
                          { name: 'Apartment' }, { name: 'Studio' }, { name: 'Penthouse' }, { name: 'Office' }, { name: 'Shop' }
                        ]
                        const colsStyle = { display: 'grid', gridTemplateColumns: `repeat(${Math.min(items.length, 5)}, minmax(0, 1fr))`, gap: '0.5rem', marginBottom: '0.75rem' }
                        return (
                          <div style={colsStyle}>
                            {items.map((typeItem) => {
                              const v = typeItem.name
                              const icon = TYPE_ICONS[v] || ''
                              return (
                                <button key={v} type="button"
                                  onClick={() => setApartmentFormData(p => ({ ...p, type: v }))}
                                  className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl border-2 transition-all text-center ${
                                    aptType === v
                                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                                      : 'border-gray-200 bg-white text-gray-500 hover:border-emerald-300'
                                  }`}>
                                  <span className="text-lg leading-none">{icon}</span>
                                              <span className="text-[10px] font-bold leading-none">{t(`property.${v.toLowerCase()}`) || v}</span>
                                </button>
                              )
                            })}
                          </div>
                        )
                      })()}
                      <div className="grid grid-cols-2 gap-2">
                        {['Sale', 'Rent'].map(s => (
                          <button key={s} type="button"
                            onClick={() => setApartmentFormData(p => ({ ...p, status: s }))}
                            className={`py-2 rounded-lg text-xs font-bold transition-all border-2 ${
                              apartmentFormData.status === s
                                ? s === 'Sale' ? 'bg-green-500 border-green-500 text-white' : 'bg-blue-500 border-blue-500 text-white'
                                : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                            }`}>
                            {s === 'Sale' ? (t('property.forSale') || 'For Sale') : (t('property.forRent') || 'For Rent')}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">{t('forms.unitType') || 'Unit Details'}</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-gray-600 mb-1 block">{t('property.unitNumber')} *</label>
                          <input type="text" placeholder="101, A2, etc." required value={apartmentFormData.unitNumber}
                            onChange={(e) => setApartmentFormData(prev => ({ ...prev, unitNumber: e.target.value }))}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-gray-600 mb-1 block">{t('building.floorNumber')}</label>
                          <input type="number" min="0" placeholder="1" value={apartmentFormData.floor}
                            onChange={(e) => setApartmentFormData(prev => ({ ...prev, floor: e.target.value }))}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                        </div>
                      </div>
                    </div>

                    {/* â”€â”€ Section: Price & Area â”€â”€ */}
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">{t('map.priceAndArea')}</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-gray-600 mb-1 block">
                            {t('property.price') || 'Price'} *
                            {apartmentFormData.status === 'Rent' && <span className={`${isRtl ? 'mr-1' : 'ml-1'} text-gray-400 font-normal`}>{t('map.perMonth')}</span>}
                          </label>
                          <div className="relative">
                            <span className={`absolute ${isRtl ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-gray-400 text-sm`}>$</span>
                            <input type="number" placeholder="0" required value={apartmentFormData.price}
                              onChange={(e) => setApartmentFormData(prev => ({ ...prev, price: e.target.value }))}
                              min="0"
                              className={`w-full ${isRtl ? 'pr-7 pl-3' : 'pl-7 pr-3'} py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none`} />
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-gray-600 mb-1 block">{t('forms.unitAreaLabel')} *</label>
                          <input type="number" placeholder="0" required value={apartmentFormData.area}
                            onChange={(e) => setApartmentFormData(prev => ({ ...prev, area: e.target.value }))}
                            min="0"
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                        </div>
                      </div>
                    </div>

                    {/* Floor + Facing â€” conditional */}
                    {showFloorFacing && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-gray-600 mb-1 block">{t('property.facing')}</label>
                          <select value={apartmentFormData.facing}
                            onChange={(e) => setApartmentFormData(prev => ({ ...prev, facing: e.target.value }))}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white">
                            <option value="North">{t('property.north') || 'North'}</option>
                            <option value="South">{t('property.south') || 'South'}</option>
                            <option value="East">{t('property.east') || 'East'}</option>
                            <option value="West">{t('property.west') || 'West'}</option>
                            <option value="Northeast">{t('property.northeast')}</option>
                            <option value="Northwest">{t('property.northwest')}</option>
                            <option value="Southeast">{t('property.southeast')}</option>
                            <option value="Southwest">{t('property.southwest')}</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* â”€â”€ Section: Features â”€â”€ */}
                    <div className="flex gap-6 py-2">
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input type="checkbox" checked={apartmentFormData.balcony}
                          onChange={(e) => setApartmentFormData(prev => ({ ...prev, balcony: e.target.checked }))}
                          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                        <span className="text-sm font-semibold text-gray-700 group-hover:text-blue-600 transition-colors">{t('property.hasBalcony')}</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input type="checkbox" checked={apartmentFormData.furnished}
                          onChange={(e) => setApartmentFormData(prev => ({ ...prev, furnished: e.target.checked }))}
                          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                        <span className="text-sm font-semibold text-gray-700 group-hover:text-blue-600 transition-colors">{t('property.furnished')}</span>
                      </label>
                    </div>

                    {/* â”€â”€ Section: Room Details - Conditional for Apartment/Penthouse â”€â”€ */}
                    {showLiving && (
                      <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">{t('map.rooms') || 'Rooms'}</p>
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">{t('forms.totalRooms')}</label>
                            <input type="number" placeholder="0" min="0" value={apartmentFormData.rooms}
                              onChange={(e) => setApartmentFormData(prev => ({ ...prev, rooms: e.target.value }))}
                              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">{t('property.bedrooms')}</label>
                            <input type="number" placeholder="0" min="0" value={apartmentFormData.bedrooms}
                              onChange={(e) => setApartmentFormData(prev => ({ ...prev, bedrooms: e.target.value }))}
                              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">{t('property.bathrooms')}</label>
                            <input type="number" placeholder="0" min="0" value={apartmentFormData.bathrooms}
                              onChange={(e) => setApartmentFormData(prev => ({ ...prev, bathrooms: e.target.value }))}
                              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Bathroom only â€” Studio */}
                    {showStudioBath && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-gray-600 mb-1 block">{t('property.bathrooms') || 'Bathrooms'}</label>
                          <input type="number" min="0" placeholder="0" value={apartmentFormData.bathrooms}
                            onChange={(e) => setApartmentFormData(prev => ({ ...prev, bathrooms: e.target.value }))}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                        </div>
                      </div>
                    )}

                    {/* â”€â”€ Section: Owner Profile (Required) â”€â”€ */}
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">
                        {t('property.owner') || 'Owner Profile'} <span className="text-red-500">*</span>
                      </p>
                      {selectedApartmentOwner ? (
                        <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-blue-50 to-blue-100/50 rounded-xl border border-blue-200">
                          <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                            <User size={16} className="text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-900 truncate">{selectedApartmentOwner.name}</p>
                            <p className="text-xs text-gray-500">{selectedApartmentOwner.phone}</p>
                          </div>
                          <button type="button" onClick={() => setShowOwnerModalApartment(true)}
                            className="px-2.5 py-1 text-xs font-semibold text-blue-600 border border-blue-300 rounded-md hover:bg-blue-50 transition-colors shrink-0">
                            {t('actions.change') || 'Change'}
                          </button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => setShowOwnerModalApartment(true)}
                          className="w-full py-3 border-2 border-dashed border-red-300 rounded-xl text-sm text-red-500 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/50 transition-colors flex items-center justify-center gap-2">
                          <User size={14} /> {t('property.chooseOwner') || 'Choose Owner Profile (Required)'}
                        </button>
                      )}
                    </div>

                    {/* â”€â”€ Section: Description â”€â”€ */}
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">{t('property.description')}</p>
                      <textarea placeholder={t('forms.descriptionPlaceholder')} value={apartmentFormData.description}
                        onChange={(e) => setApartmentFormData(prev => ({ ...prev, description: e.target.value }))}
                        rows={3}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none" />
                    </div>

                    {/* â”€â”€ Section: Images â”€â”€ */}
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">
                        {t('property.images')} <span className="normal-case font-normal text-gray-400">({apartmentImages.length})</span>
                      </p>
                      {true && (
                        <label className="flex flex-col items-center justify-center gap-2 w-full py-5 border-2 border-dashed border-blue-200 rounded-2xl hover:border-blue-400 hover:bg-blue-50 cursor-pointer transition-all">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <Upload size={18} className="text-blue-500" />
                          </div>
                          <div className="text-center">
                            <p className="text-sm font-semibold text-blue-600">{t('map.clickUploadPhotos')}</p>
                            <p className="text-xs text-gray-400 mt-0.5">JPG, PNG, WEBP</p>
                          </div>
                          <input type="file" multiple accept="image/*" className="hidden"
                            onChange={(e) => {
                              const files = Array.from(e.target.files)
                              files.forEach(file => {
                                const reader = new FileReader()
                                reader.onload = (ev) => {
                                  setApartmentImages(prev => prev.length < 25 ? [...prev, { id: Date.now() + Math.random(), url: ev.target.result, file }] : prev)
                                }
                                reader.readAsDataURL(file)
                              })
                            }}
                          />
                        </label>
                      )}
                      {apartmentImages.length > 0 && (
                        <div className="mt-3 grid grid-cols-4 sm:grid-cols-5 gap-2">
                          {apartmentImages.map((img, idx) => (
                            <div key={img.id} className="relative group aspect-square">
                              <img src={img.url} alt="" className="w-full h-full object-cover rounded-xl" />
                              {idx === 0 && (
                                <span className="absolute top-1 left-1 bg-blue-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md">{t('map.coverLabel')}</span>
                              )}
                              <button type="button"
                                onClick={() => setApartmentImages(prev => prev.filter(i => i.id !== img.id))}
                                className="absolute top-1 right-1 w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow">
                                <X size={10} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  </form>
                </div>

                {/* Sticky footer */}
                <div className="flex gap-3 px-5 py-4 border-t border-gray-100 flex-shrink-0">
                  <button type="button" onClick={() => { setShowApartmentModal(false); setApartmentImages([]); setSelectedApartmentOwner(null) }}
                    className="flex-1 px-4 py-3 border border-gray-200 text-gray-600 rounded-2xl text-sm font-semibold hover:bg-gray-50 transition-colors">
                    {t('actions.cancel')}
                  </button>
                  <button type="submit" form="apartment-form"
                    disabled={!selectedApartmentOwner}
                    className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-2xl text-sm font-bold transition-all active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-blue-100">
                    <Plus size={16} />
                    {t('actions.addProperty') || 'Add Unit'}
                  </button>
                </div>
              </div>
            </div>
          )
        })()
      }

      {/* â”€â”€ Apartment Detail Modal â”€â”€ */}
      {
        selectedApartment && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4" onClick={() => setSelectedApartment(null)}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="p-4">
                {/* Header */}
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-base font-bold text-text flex items-center gap-2">
                      <span className={`w-3 h-3 rounded-full inline-block ${selectedApartment.listingStatus === 'archived' ? 'bg-red-500' :
                        selectedApartment.status === 'Sale' ? 'bg-orange-500' :
                          selectedApartment.status === 'Rent' ? 'bg-blue-500' : 'bg-green-500'
                        }`}></span>
                      {t('map.unit')} {selectedApartment.unit_number || selectedApartment.aptIndex || selectedApartment.id}
                      {selectedApartment.title ? <span className="text-xs font-normal text-gray-400">â€” {selectedApartment.title}</span> : null}
                    </h2>
                    <p className="text-[10px] text-gray-500 mt-0.5">
                      {t('map.inBuilding').replace('{building}', selectedApartment.buildingTitle || (selectedApartment.parentListing?.title))}
                    </p>
                  </div>
                  <button onClick={() => setSelectedApartment(null)} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                    <X size={16} />
                  </button>
                </div>

                {/* Status Badge */}
                <div className="mb-3 flex gap-2">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${selectedApartment.status === 'Sale' ? 'bg-orange-100 text-orange-700' :
                    selectedApartment.status === 'Rent' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                    }`}>
                    {selectedApartment.status === 'Sale' ? t('property.sale') : selectedApartment.status === 'Rent' ? t('property.rent') : selectedApartment.status}
                  </span>
                  {selectedApartment.balcony && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700">
                      {t('property.balcony')}
                    </span>
                  )}
                  {selectedApartment.furnished && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700">
                      {t('property.furnished')}
                    </span>
                  )}
                  {selectedApartment.listingStatus === 'archived' && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
                      {t('property.sold')}
                    </span>
                  )}
                </div>

                {/* Apartment Images */}
                {selectedApartment.images && selectedApartment.images.length > 0 && (
                  <div className="mb-3 rounded-lg overflow-hidden bg-gray-100 cursor-pointer" onClick={() => handleOpenApartmentImageGallery(selectedApartment.id, 0)}>
                    <img src={selectedApartment.images[0]} alt={selectedApartment.title} className="w-full h-36 object-cover" />
                    {selectedApartment.images && selectedApartment.images.length > 1 && (
                      <span className="text-xs text-gray-500 px-2 py-1">+{selectedApartment.images.length - 1} {t('map.morePhotos').replace('+{count} ', '')}</span>
                    )}
                  </div>
                )}

                {/* Details Grid */}
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {selectedApartment.floors > 0 && (
                    <div className="text-center p-1.5 bg-gray-50 rounded-lg">
                      <p className="text-[9px] text-gray-500 uppercase">{t('map.floor')}</p>
                      <p className="text-xs font-bold text-text">{selectedApartment.floors}</p>
                    </div>
                  )}
                  <div className="text-center p-1.5 bg-gray-50 rounded-lg">
                    <p className="text-[9px] text-gray-500 uppercase">{t('property.price')}</p>
                    <p className="text-xs font-bold text-primary">${(selectedApartment.price || 0).toLocaleString()}</p>
                  </div>
                  <div className="text-center p-1.5 bg-gray-50 rounded-lg">
                    <p className="text-[9px] text-gray-500 uppercase">{t('map.area')}</p>
                    <p className="text-xs font-bold text-text">{selectedApartment.area || 0}mÂ²</p>
                  </div>
                  <div className="text-center p-1.5 bg-gray-50 rounded-lg">
                    <p className="text-[9px] text-gray-500 uppercase">{t('property.rooms')}</p>
                    <p className="text-xs font-bold text-text">{selectedApartment.rooms || 0}</p>
                  </div>
                  <div className="text-center p-1.5 bg-gray-50 rounded-lg">
                    <p className="text-[9px] text-gray-500 uppercase">{t('property.beds')}</p>
                    <p className="text-xs font-bold text-text">{selectedApartment.bedrooms || 0}</p>
                  </div>
                  <div className="text-center p-1.5 bg-gray-50 rounded-lg">
                    <p className="text-[9px] text-gray-500 uppercase">{t('property.baths')}</p>
                    <p className="text-xs font-bold text-text">{selectedApartment.bathrooms || 0}</p>
                  </div>
                </div>

                {/* Owner Info */}
                {(selectedApartment.ownerName || selectedApartment.ownerPhone) && (
                  <div className="border-t pt-2 mb-3 space-y-1">
                    {selectedApartment.ownerName && (
                      <div className="flex items-center gap-2 text-xs">
                        <Phone size={10} className="text-gray-400" />
                        <span className="font-medium text-text">{selectedApartment.ownerName}</span>
                      </div>
                    )}
                    {selectedApartment.ownerPhone && (
                      <p className="text-[11px] text-primary font-medium ml-4">{selectedApartment.ownerPhone}</p>
                    )}
                  </div>
                )}

                {/* Description */}
                {selectedApartment.description && (
                  <div className="border-t pt-2 mb-3">
                    <p className="text-[11px] text-gray-600">{selectedApartment.description}</p>
                  </div>
                )}

                {/* Actions (for admin or property owner) */}
                {(user?.role === 'admin' || selectedApartment.addedBy === user?.id) && (
                  <div className="border-t pt-3 space-y-2">
                    {/* Mark as Sold/Rented or Archive */}
                    {selectedApartment.listingStatus !== 'archived' && (
                      <button
                        onClick={() => handleArchiveApartment(selectedApartment)}
                        className={`w-full px-4 py-2.5 ${can('create_contracts')
                          ? (selectedApartment.status === 'Rent'
                            ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-100'
                            : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-100')
                          : 'bg-orange-600 hover:bg-orange-700 shadow-orange-100'
                          } text-white rounded-xl text-sm font-bold transition-all active:scale-95 flex items-center justify-center gap-2 shadow-md`}
                      >
                        {can('create_contracts')
                          ? <>{selectedApartment.status === 'Rent' ? <Home size={14} /> : <ShoppingBag size={14} />}
                              {selectedApartment.status === 'Rent' ? t('actions.markAsRentedOrCreateRentContract') : t('actions.markAsSoldOrCreateContract')}</>
                          : <><Archive size={14} /> {t('actions.archiveProperty')}</>
                        }
                      </button>
                    )}

                  </div>
                )}
              </div>
            </div>
          </div>
        )
      }

      {/* â”€â”€ Create Building Modal â”€â”€ */}
      {
        showBuildingModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[99999] p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-text flex items-center gap-2">
                    <Building size={20} className="text-indigo-600" />
                    {t('actions.createBuilding')}
                  </h2>
                  <button onClick={() => { setShowBuildingModal(false); setBuildingImages([]); setImageError('') }} className="p-2 hover:bg-gray-100 rounded-full"><X size={18} /></button>
                </div>
                <form onSubmit={handleCreateBuilding} className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.title')}</label>
                    <input type="text" required value={buildingFormData.name} onChange={e => setBuildingFormData(p => ({ ...p, name: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.city')}</label>
                      <input type="text" required value={buildingFormData.city} onChange={e => setBuildingFormData(p => ({ ...p, city: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('projects.country')}</label>
                      <input type="text" value={buildingFormData.country} onChange={e => setBuildingFormData(p => ({ ...p, country: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('contracts.district')}</label>
                      <input type="text" value={buildingFormData.district} onChange={e => setBuildingFormData(p => ({ ...p, district: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.areaNumber')}</label>
                      <input type="text" value={buildingFormData.areaNumber} onChange={e => setBuildingFormData(p => ({ ...p, areaNumber: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('forms.fullAddress')}</label>
                    <input type="text" value={buildingFormData.fullAddress} onChange={e => setBuildingFormData(p => ({ ...p, fullAddress: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.owner')}</label>
                      <input type="text" value={buildingFormData.ownerName} onChange={e => setBuildingFormData(p => ({ ...p, ownerName: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" placeholder={t('forms.ownerName')} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.phone')}</label>
                      <input type="text" value={buildingFormData.ownerPhone} onChange={e => setBuildingFormData(p => ({ ...p, ownerPhone: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" placeholder="+964..." />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.totalFloors')}</label>
                      <input type="number" min="1" value={buildingFormData.totalFloors} onChange={e => setBuildingFormData(p => ({ ...p, totalFloors: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.yearBuilt')}</label>
                      <input type="number" value={buildingFormData.yearBuilt} onChange={e => setBuildingFormData(p => ({ ...p, yearBuilt: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.description')}</label>
                    <textarea value={buildingFormData.description} onChange={e => setBuildingFormData(p => ({ ...p, description: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" rows={2} />
                  </div>
                  {/* Building Images */}
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.images')}</label>
                    <input type="file" accept="image/*" multiple className="w-full mt-1 text-sm" onChange={e => {
                      Array.from(e.target.files).forEach(file => {
                        const reader = new FileReader()
                        reader.onload = ev => setBuildingImages(prev => prev.length < 25 ? [...prev, { id: Date.now() + Math.random(), url: ev.target.result, name: file.name, file }] : prev)
                        reader.readAsDataURL(file)
                      })
                      e.target.value = ''
                    }} />
                    {imageError && <p className="text-xs text-red-500 mt-1">{imageError}</p>}
                    {buildingImages.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {buildingImages.map(img => (
                          <div key={img.id} className="relative">
                            <img src={img.url} alt="" className="w-14 h-14 rounded-lg object-cover" />
                            <button type="button" onClick={() => setBuildingImages(prev => prev.filter(i => i.id !== img.id))} className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px]">&times;</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button type="button" onClick={() => { setShowBuildingModal(false); setBuildingImages([]); setImageError('') }} className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors text-sm">{t('actions.cancel')}</button>
                    <button type="submit" className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors text-sm font-semibold flex items-center justify-center gap-1">
                      <Building size={14} /> {t('actions.createBuilding')}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )
      }

      {/* â”€â”€ Add Listing to Building Modal â”€â”€ */}
      {
        showAddListingToBuildingModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[99999] p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-text flex items-center gap-2">
                    <Plus size={20} className="text-emerald-600" />
                    {t('map.addListingToBuilding')}
                  </h2>
                  <button onClick={() => { setShowAddListingToBuildingModal(false); setBuildingListingImages([]) }} className="p-2 hover:bg-gray-100 rounded-full"><X size={18} /></button>
                </div>
                {selectedBuildingId && (() => {
                  const bld = buildings.find(b => b.id === selectedBuildingId)
                  return bld ? (
                    <div className="flex items-center gap-2 mb-4 p-2 bg-indigo-50 rounded-lg">
                      <Building size={16} className="text-indigo-600" />
                      <span className="text-sm font-semibold text-indigo-800">{bld.name}</span>
                      <span className="text-xs text-indigo-600">({(bld.listings || []).length} {t('property.listings')})</span>
                    </div>
                  ) : null
                })()}

                {/* NEW: Show selected owner with option to change */}
                <div className="mb-4 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <User size={16} className="text-emerald-600" />
                      <div>
                        <p className="text-xs font-semibold text-gray-600">{t('property.owner')}</p>
                        {selectedBuildingListingOwner ? (
                          <div className="flex items-center gap-2 mt-1">
                            <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-xs font-medium px-2 py-1 rounded-full">
                              ✓ {selectedBuildingListingOwner.name}
                            </span>
                            {selectedBuildingListingOwner.phone && (
                              <span className="text-xs text-emerald-700">{selectedBuildingListingOwner.phone}</span>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-red-600 font-semibold mt-1">⚠ {t('errors.ownerRequired')}</p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddListingToBuildingModal(false)
                        setShowOwnerModalBuildingListing(true)
                      }}
                      className="text-xs px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded transition-colors font-medium"
                    >
                      {selectedBuildingListingOwner ? t('actions.changeOwner') : t('actions.selectOwner')}
                    </button>
                  </div>
                </div>

                <form onSubmit={handleAddListingToBuilding} className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('forms.propertyTitle')} *</label>
                    <input type="text" required value={buildingListingFormData.title} onChange={e => setBuildingListingFormData(p => ({ ...p, title: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" placeholder={t('forms.titlePlaceholder')} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.unitNumber')} *</label>
                      <input type="text" required value={buildingListingFormData.unitNumber} onChange={e => setBuildingListingFormData(p => ({ ...p, unitNumber: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" placeholder={t('forms.unitNumberPlaceholder')} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('forms.type')} *</label>
                      <TypeSelect
                        value={buildingListingFormData.type}
                        onChange={(name) => setBuildingListingFormData(p => ({ ...p, type: name }))}
                        required
                        onlySubunits={true}
                        className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('forms.status')} *</label>
                    <select required value={buildingListingFormData.status} onChange={e => setBuildingListingFormData(p => ({ ...p, status: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500">
                      <option value="Sale">{t('property.forSale')}</option>
                      <option value="Rent">{t('property.forRent')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.price')} *</label>
                    <input type="number" required min="0" step="any" value={buildingListingFormData.price} onChange={e => setBuildingListingFormData(p => ({ ...p, price: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" placeholder={t('forms.pricePlaceholder') || '150000'} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('forms.area')} *</label>
                      <input type="number" required value={buildingListingFormData.area} onChange={e => setBuildingListingFormData(p => ({ ...p, area: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.facing')}</label>
                      <select value={buildingListingFormData.facing} onChange={e => setBuildingListingFormData(p => ({ ...p, facing: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500">
                        <option value="North">{t('property.north')}</option>
                        <option value="South">{t('property.south')}</option>
                        <option value="East">{t('property.east')}</option>
                        <option value="West">{t('property.west')}</option>
                        <option value="Northeast">{t('property.northeast')}</option>
                        <option value="Northwest">{t('property.northwest')}</option>
                        <option value="Southeast">{t('property.southeast')}</option>
                        <option value="Southwest">{t('property.southwest')}</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.rooms')}</label>
                      <input type="number" min="0" value={buildingListingFormData.rooms} onChange={e => setBuildingListingFormData(p => ({ ...p, rooms: e.target.value }))} className="w-full mt-1 px-2 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.beds')}</label>
                      <input type="number" min="0" value={buildingListingFormData.bedrooms} onChange={e => setBuildingListingFormData(p => ({ ...p, bedrooms: e.target.value }))} className="w-full mt-1 px-2 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.baths')}</label>
                      <input type="number" min="0" value={buildingListingFormData.bathrooms} onChange={e => setBuildingListingFormData(p => ({ ...p, bathrooms: e.target.value }))} className="w-full mt-1 px-2 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.floor')}</label>
                      <input type="number" min="0" value={buildingListingFormData.floors} onChange={e => setBuildingListingFormData(p => ({ ...p, floors: e.target.value }))} className="w-full mt-1 px-2 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                    </div>
                  </div>
                  <div className="flex gap-6 py-2">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input type="checkbox" checked={buildingListingFormData.balcony}
                        onChange={(e) => setBuildingListingFormData(prev => ({ ...prev, balcony: e.target.checked }))}
                        className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
                      <span className="text-sm font-semibold text-gray-700 group-hover:text-emerald-600 transition-colors">{t('property.hasBalcony')}</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input type="checkbox" checked={buildingListingFormData.furnished}
                        onChange={(e) => setBuildingListingFormData(prev => ({ ...prev, furnished: e.target.checked }))}
                        className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
                      <span className="text-sm font-semibold text-gray-700 group-hover:text-emerald-600 transition-colors">{t('property.furnished')}</span>
                    </label>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('forms.description')}</label>
                    <textarea value={buildingListingFormData.description} onChange={e => setBuildingListingFormData(p => ({ ...p, description: e.target.value }))} rows={2} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  {/* Listing Images */}
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.images')}</label>
                    <input type="file" multiple accept="image/*" onChange={e => handleBuildingImageSelect(e, setBuildingListingImages)} className="w-full mt-1 text-sm" />
                    {buildingListingImages.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {buildingListingImages.map(img => (
                          <div key={img.id} className="relative">
                            <img src={img.url} alt="" className="w-14 h-14 rounded-lg object-cover" />
                            <button type="button" onClick={() => setBuildingListingImages(prev => prev.filter(i => i.id !== img.id))} className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px]">&times;</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button type="button" onClick={() => { setShowAddListingToBuildingModal(false); setBuildingListingImages([]); setSelectedBuildingListingOwner(null) }} className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors text-sm">{t('actions.cancel')}</button>
                    <button 
                      type="submit" 
                      disabled={!selectedBuildingListingOwner}
                      className={`flex-1 px-4 py-2.5 rounded-xl transition-colors text-sm font-semibold flex items-center justify-center gap-1 ${
                        selectedBuildingListingOwner
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      }`}
                      title={!selectedBuildingListingOwner ? t('errors.ownerRequired') : ''}
                    >
                      <Save size={14} /> {t('actions.addListing')}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )
      }

      {/* â”€â”€ Edit Listing Modal â”€â”€ */}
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.status')}</label>
                  <select className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white" value={editProperty.status || 'Sale'} onChange={(e) => setEditProperty({ ...editProperty, status: e.target.value })}>
                    <option value="Sale">{t('property.forSale')}</option>
                    <option value="Rent">{t('property.forRent')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.owner')} *</label>
                  {selectedEditOwner ? (
                    <div className="flex items-center gap-3 p-3 bg-primary/5 border border-primary/20 rounded-xl">
                      <div className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center flex-shrink-0">
                        <User size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{selectedEditOwner.name}</p>
                        {selectedEditOwner.phone && <p className="text-xs text-gray-500">{selectedEditOwner.phone}</p>}
                      </div>
                      <button type="button" onClick={() => setShowEditOwnerModal(true)} className="text-xs text-primary hover:underline font-medium">
                        {t('actions.change') || 'Change'}
                      </button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setShowEditOwnerModal(true)} className="w-full px-3 py-2.5 border-2 border-dashed border-gray-300 rounded-xl text-sm text-gray-500 hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-2">
                      <Plus size={16} />
                      {t('owners.selectProfile') || 'Choose Owner Profile'}
                    </button>
                  )}
                </div>

                {editProperty.type !== 'Building' && editProperty.type !== 'Land' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.bedrooms')}</label>
                      <input type="number" min="0" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.bedrooms || 0} onChange={(e) => setEditProperty({ ...editProperty, bedrooms: e.target.value })} />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.bathrooms')}</label>
                      <input type="number" min="0" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.bathrooms || 0} onChange={(e) => setEditProperty({ ...editProperty, bathrooms: e.target.value })} />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.rooms')}</label>
                      <input type="number" min="0" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.rooms || 0} onChange={(e) => setEditProperty({ ...editProperty, rooms: e.target.value })} />
                    </div>
                  </>
                )}

                {editProperty.type !== 'Land' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.floors')}</label>
                    <input type="number" min="0" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.floors || 0} onChange={(e) => setEditProperty({ ...editProperty, floors: e.target.value })} />
                  </div>
                )}

                {editProperty.type !== 'Land' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.yearBuilt')}</label>
                    <input type="number" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.yearBuilt || ''} onChange={(e) => setEditProperty({ ...editProperty, yearBuilt: e.target.value })} />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.facing')}</label>
                  <select className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white" value={editProperty.facing || 'North'} onChange={(e) => setEditProperty({ ...editProperty, facing: e.target.value })}>
                    <option value="North">{t('property.north')}</option>
                    <option value="South">{t('property.south')}</option>
                    <option value="East">{t('property.east')}</option>
                    <option value="West">{t('property.west')}</option>
                    <option value="Northeast">{t('property.northeast')}</option>
                    <option value="Northwest">{t('property.northwest')}</option>
                    <option value="Southeast">{t('property.southeast')}</option>
                    <option value="Southwest">{t('property.southwest')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.areaNumber')}</label>
                  <input type="text" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.areaNumber || ''} onChange={(e) => setEditProperty({ ...editProperty, areaNumber: e.target.value })} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('map.latitude')}</label>
                  <input type="number" step="0.0001" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.lat || ''} onChange={(e) => setEditProperty({ ...editProperty, lat: parseFloat(e.target.value) })} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('map.longitude')}</label>
                  <input type="number" step="0.0001" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.lng || ''} onChange={(e) => setEditProperty({ ...editProperty, lng: parseFloat(e.target.value) })} />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('property.description')}
                    <span className="ml-2 text-xs text-gray-400 font-normal">(max 4 lines)</span>
                  </label>
                  <textarea
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none"
                    value={editProperty.description || ''}
                    onChange={(e) => {
                      const lines = e.target.value.split('\n')
                      if (lines.length > 4) return
                      setEditProperty({ ...editProperty, description: e.target.value })
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const lines = (editProperty.description || '').split('\n')
                        if (lines.length >= 4) e.preventDefault()
                      }
                    }}
                  />
                  <div className="flex justify-end mt-0.5">
                    <span className={`text-xs ${(editProperty.description || '').split('\n').length >= 4 ? 'text-red-400 font-semibold' : 'text-gray-400'}`}>
                      {(editProperty.description || '').split('\n').length} / 4 lines
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">{t('property.images')}</label>
                  <input ref={editFileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleEditImageSelect} />
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => editFileInputRef.current?.click()} className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                      {t('actions.add')} Images
                    </button>
                    <span className="text-sm text-gray-500">{editImages.length}/{editProperty?.type?.toLowerCase() === 'building' ? 1 : 25} images</span>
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
                  {t('actions.cancel')}
                </button>
                <button type="submit" className="flex-1 px-4 py-2.5 bg-primary text-white rounded-lg hover:bg-primary-700 transition-colors font-medium">
                  {t('actions.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Building Listings Full-Screen Modal */}
      {showBuildingListingsModal && selectedBuildingForListings && (
        <BuildingListingsFullPanel
          building={selectedBuildingForListings}
          onClose={() => { setShowBuildingListingsModal(false); setSelectedBuildingForListings(null) }}
          onAddListing={(buildingId) => {
            setShowBuildingListingsModal(false)
            handleStartAddListingToBuilding(buildingId)
          }}
          user={user}
          can={can}
          t={t}
          isFavorite={isFavorite}
          toggleFavorite={toggleFavorite}
          adminMap={adminMap}
          handleArchiveClick={handleArchiveClick}
          refreshListings={refreshListings}
          isRtl={isRtl}
        />
      )}

      {/* Standalone Building Listings Full-Screen Modal (for type=Building standalone listings) */}
      {showStandaloneListingsPanel && selectedStandaloneProperty && (
        <BuildingListingsFullPanel
          building={{
            id: selectedStandaloneProperty.id,
            name: selectedStandaloneProperty.title,
            city: selectedStandaloneProperty.city,
            district: selectedStandaloneProperty.district,
            listings_count: selectedStandaloneProperty.activeApartmentCount || 0,
            images: selectedStandaloneProperty.images || [],
          }}
          isPhysicalBuilding={false}
          isRtl={isRtl}
          onClose={() => { setShowStandaloneListingsPanel(false); setSelectedStandaloneProperty(null) }}
          onAddListing={(listingId) => {
            setShowStandaloneListingsPanel(false)
            setApartmentBuildingId(listingId)
            setApartmentFormData({
              name: '', unitNumber: '', type: 'Apartment', floor: '', price: '', area: '',
              rooms: '', bedrooms: '', bathrooms: '', status: 'Sale', facing: 'North',
              yearBuilt: '', description: '', balcony: false, furnished: false
            })
            setApartmentImages([])
            setSelectedApartmentOwner(null)
            setShowOwnerModalApartment(true)
          }}
          user={user}
          can={can}
          t={t}
          isFavorite={isFavorite}
          toggleFavorite={toggleFavorite}
          adminMap={adminMap}
          handleArchiveClick={handleArchiveClick}
          refreshListings={refreshListings}
        />
      )}

      {/* ── Lifted Map Listing Detail Modal ─────────────────────────────────── */}
      {selectedMapDetail && createPortal(
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4"
          onClick={(e) => { e.stopPropagation(); setSelectedMapDetail(null) }}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Image header */}
            <div className="relative aspect-[16/9] overflow-hidden bg-gray-100">
              {(() => {
                const imgs = Array.isArray(selectedMapDetail.images) && selectedMapDetail.images.length > 0
                  ? selectedMapDetail.images
                  : selectedMapDetail.image ? [selectedMapDetail.image] : []
                const img = imgs[0]
                return img
                  ? <img src={img} alt={selectedMapDetail.title} className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center"><Building size={32} className="text-gray-200" /></div>
              })()}
              <div className="absolute top-2.5 start-2.5 flex flex-col gap-1">
                {selectedMapDetail.type !== 'Building' && (
                  <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full shadow-sm ${selectedMapDetail.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                    {selectedMapDetail.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
                  </span>
                )}
                {selectedMapDetail.listingStatus === 'rented' && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-700 text-white shadow-sm">🏠 {t('status.rented')}</span>
                )}
                {selectedMapDetail.listingStatus === 'archived' && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-600 text-white shadow-sm">🏷️ {t('status.sold')}</span>
                )}
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setSelectedMapDetail(null) }}
                className="absolute top-2.5 end-2.5 w-7 h-7 flex items-center justify-center bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors"
              >
                <X size={14} />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 space-y-3">
              {/* Title + type */}
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-bold text-gray-900 leading-snug flex-1">{selectedMapDetail.title}</h3>
                <span
                  className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight flex-shrink-0"
                  style={{
                    color: getTypeColor(selectedMapDetail.type),
                    backgroundColor: hexToRgba(getTypeColor(selectedMapDetail.type), 0.08),
                    borderColor: hexToRgba(getTypeColor(selectedMapDetail.type), 0.25)
                  }}
                >
                  {t(`property.${selectedMapDetail.type?.toLowerCase()}`) || selectedMapDetail.type}
                </span>
              </div>

              {/* Price */}
              {selectedMapDetail.type !== 'Building' && (
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-bold text-gray-900">${selectedMapDetail.price?.toLocaleString()}</span>
                  {selectedMapDetail.status === 'Rent' && (
                    <span className="text-xs text-gray-400">/{t('listings.monthAbbr')}</span>
                  )}
                </div>
              )}

              {/* Stats grid */}
              <div className="grid grid-cols-3 gap-2">
                {selectedMapDetail.type !== 'Building' && selectedMapDetail.bedrooms > 0 && (
                  <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                    <Bed size={16} className="text-gray-400 mb-1" />
                    <span className="text-sm font-bold text-gray-900">{selectedMapDetail.bedrooms}</span>
                    <span className="text-[10px] text-gray-500">{t('property.beds')}</span>
                  </div>
                )}
                {selectedMapDetail.type !== 'Building' && selectedMapDetail.bathrooms > 0 && (
                  <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                    <Bath size={16} className="text-gray-400 mb-1" />
                    <span className="text-sm font-bold text-gray-900">{selectedMapDetail.bathrooms}</span>
                    <span className="text-[10px] text-gray-500">{t('property.baths')}</span>
                  </div>
                )}
                {selectedMapDetail.area > 0 && (
                  <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                    <Square size={16} className="text-gray-400 mb-1" />
                    <span className="text-sm font-bold text-gray-900">{selectedMapDetail.area}</span>
                    <span className="text-[10px] text-gray-500">m²</span>
                  </div>
                )}
              </div>

              {/* Location */}
              <div className="space-y-1.5">
                {selectedMapDetail.facing && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Compass size={14} className="text-gray-400 flex-shrink-0" />
                    <span>{t(`property.${selectedMapDetail.facing?.toLowerCase()}`) || selectedMapDetail.facing}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <MapPin size={14} className="text-gray-400 flex-shrink-0" />
                  <span className="truncate">
                    {selectedMapDetail.city || `${selectedMapDetail.lat?.toFixed(4)}, ${selectedMapDetail.lng?.toFixed(4)}`}
                  </span>
                </div>
              </div>

              {/* Owner */}
              <div className="bg-gradient-to-r from-slate-50 to-blue-50/40 rounded-xl border border-gray-100 p-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Users size={16} className="text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-gray-900 truncate">{selectedMapDetail.ownerName || '—'}</p>
                  {selectedMapDetail.ownerPhone && (
                    <a
                      href={`tel:${selectedMapDetail.ownerPhone}`}
                      className="text-xs text-primary font-medium flex items-center gap-1 mt-0.5 hover:underline"
                      onClick={e => e.stopPropagation()}
                    >
                      <Phone size={11} /> {selectedMapDetail.ownerPhone}
                    </a>
                  )}
                </div>
                {user?.role === 'super_admin' && adminMap?.[selectedMapDetail.addedBy] && (
                  <div className="flex-shrink-0 text-right">
                    <p className="text-[10px] text-gray-400">{t('property.managedBy') || 'Admin'}</p>
                    <p className="text-[11px] font-bold text-blue-600 truncate max-w-[80px]">{adminMap[selectedMapDetail.addedBy]}</p>
                  </div>
                )}
              </div>

              {/* Contract action */}
              {user?.role !== 'super_admin' && selectedMapDetail.addedBy === user?.id && selectedMapDetail.type !== 'Building' && selectedMapDetail.listingStatus !== 'archived' && selectedMapDetail.listingStatus !== 'rented' && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedMapDetail(null)
                      handleArchiveClick(selectedMapDetail.id, selectedMapDetail.status)
                    }}
                    className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-white text-sm font-semibold transition-colors ${
                      selectedMapDetail.status === 'Rent' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-500 hover:bg-emerald-600'
                    }`}
                  >
                    {selectedMapDetail.status === 'Rent' ? <Home size={15} /> : <ShoppingBag size={15} />}
                    {selectedMapDetail.status === 'Rent' ? t('property.rentContract') : t('property.saleContract')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div >
  )
}