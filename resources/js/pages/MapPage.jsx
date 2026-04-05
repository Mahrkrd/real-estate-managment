import { useEffect, useState, useRef, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import L from 'leaflet'
import { useAuthStore } from '../lib/auth'
import { usePropertyStore, useLanguageStore, useAdminStore, useBuildingStore, useProjectStore, useOwnerStore, useListingTypeStore, cities } from '../lib/data'
import { apiClient } from '../lib/api'
import Pagination from '../components/Pagination'
import OwnerSelectionModal from '../components/OwnerSelectionModal'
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
import { FileText, Archive } from 'lucide-react'

// Map Controls Component
function MapControls({ onZoomIn, onZoomOut, onLocate, onAddMarker, isAddMode, canAdd }) {
  const { t } = useLanguageStore()

  return (
    <div className="absolute right-4 sm:right-8 top-4 sm:top-8 z-[1000]">
      <div className="flex items-center gap-1.5 bg-white/90 backdrop-blur-md p-1.5 rounded-2xl shadow-2xl border border-white/50">
        {/* Zoom In */}
        <button
          onClick={onZoomIn}
          className="p-2 sm:p-2.5 hover:bg-gray-100 rounded-xl transition-colors text-primary-600 flex items-center justify-center"
          title={t('map.zoomIn')}
        >
          <ZoomIn size={18} className="sm:w-5 sm:h-5" />
        </button>

        {/* Location Button */}
        <button
          onClick={onLocate}
          className="p-2 sm:p-2.5 hover:bg-gray-100 rounded-xl transition-colors text-primary-600 border-x border-gray-100 flex items-center justify-center px-2.5 sm:px-3"
          title={t('map.center')}
        >
          <Crosshair size={18} className="sm:w-5 sm:h-5" />
        </button>

        {/* Add Marker Button */}
        {canAdd && (
          <button
            onClick={onAddMarker}
            className={`p-2 sm:p-2.5 rounded-xl transition-all duration-300 flex items-center justify-center ${isAddMode
              ? 'bg-accent text-white shadow-lg shadow-accent/30 scale-105'
              : 'bg-primary text-white hover:bg-primary-900 shadow-lg shadow-primary/20'
              }`}
            title={isAddMode ? t('map.clickToPlace') : t('map.addMarker')}
          >
            <Plus size={18} className="sm:w-5 sm:h-5" />
          </button>
        )}
      </div>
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
  const [perPage, setPerPage] = useState(16)
  const [total, setTotal] = useState(initialCount || 0)

  useEffect(() => {
    let isMounted = true
    const loadData = async () => {
      setLoading(true)
      try {
        const res = await fetchApartmentsPaginated(buildingId, currentPage, perPage, false, true) // activeOnly=true
        if (isMounted) {
          setApartments(res.data)
          setTotal(res.total)
        }
      } catch (err) {
        console.error('Failed to load apartments:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    loadData()
    return () => { isMounted = false }
  }, [buildingId, currentPage, perPage, fetchApartmentsPaginated, refreshListings])

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage)
  }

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
          const realIndex = perPage === 10000 ? index + 1 : (currentPage - 1) * perPage + index + 1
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

      {/* Pagination Controls */}
      {total > 0 && (
        <div className="mt-4 pt-3 border-t border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <button
              onClick={(e) => {
                e.stopPropagation()
                setPerPage(perPage === 10000 ? 16 : 10000)
                setCurrentPage(1)
              }}
              className="text-[10px] font-bold text-primary hover:bg-primary/5 px-2 py-1 rounded transition-colors"
            >
              {perPage === 10000 ? t('map.showPagination') : t('map.noLimit')}
            </button>
          </div>

          {perPage !== 10000 && (
            <Pagination
              currentPage={currentPage}
              totalItems={total}
              itemsPerPage={perPage}
              onPageChange={handlePageChange}
            />
          )}

          {perPage === 10000 && (
            <div className="text-[10px] text-gray-400 text-center italic py-2">
              نیشاندان {total} / {total}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// Building Listings Paginated List Component
function BuildingListingsPaginated({ building, expandedBuildingListing, setExpandedBuildingListing, handleArchiveClick, user, can, onAddListing }) {
  const { fetchApartmentsPaginated, refreshListings } = usePropertyStore()
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(16)
  const [total, setTotal] = useState(building.listings_count || 0)

  useEffect(() => {
    let isMounted = true
    const loadData = async () => {
      setLoading(true)
      try {
        const res = await fetchApartmentsPaginated(building.id, currentPage, perPage, true, true) // activeOnly=true
        if (isMounted) {
          setListings(res.data)
          setTotal(res.total)
        }
      } catch (err) {
        console.error('Failed to load building listings:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    loadData()
    return () => { isMounted = false }
  }, [building.id, currentPage, perPage, fetchApartmentsPaginated, refreshListings])

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage)
  }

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
              title="Add new listing to this building"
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

      <div className={`space-y-1.5 max-h-60 overflow-y-auto ${loading ? 'opacity-50' : ''}`}>
        {listings.map(listing => {
          const isExpanded = expandedBuildingListing === listing.id
          const statusColor = {
            'Sale': 'bg-green-100 text-green-700',
            'Rent': 'bg-blue-100 text-blue-700',
            'Sold': 'bg-red-100 text-red-700',
            'Rented': 'bg-purple-100 text-purple-700',
          }[listing.status] || 'bg-gray-100 text-gray-700'

          return (
            <div key={listing.id} className="border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setExpandedBuildingListing(isExpanded ? null : listing.id)
                }}
                className="w-full flex items-center justify-between p-2 hover:bg-gray-50 transition-colors text-left"
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {listing.images && listing.images[0] && (
                    <img src={listing.images[0]} alt="" className="w-8 h-8 rounded object-cover flex-shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-text truncate">
                      {listing.unit_number ? t('map.unitLabel', {number: listing.unit_number}) : listing.title}
                    </p>
                    <p className="text-[10px] text-gray-500">{listing.type} · {listing.rooms || 0}{t('property.roomsAbbr')} · {listing.area}m²</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${statusColor}`}>{listing.status}</span>
                  <span className="text-xs font-bold text-primary">${(listing.price || 0).toLocaleString()}</span>
                  <ChevronRight size={12} className={`text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                </div>
              </button>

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
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] text-gray-500 font-medium italic">
              {perPage === 10000 ? `Showing all ${total}` : `Showing ${Math.min(total, (currentPage - 1) * perPage + 1)}-${Math.min(total, currentPage * perPage)} of ${total}`}
            </span>
          </div>

          {perPage !== 10000 && (
            <Pagination
              currentPage={currentPage}
              totalItems={total}
              itemsPerPage={perPage}
              onPageChange={handlePageChange}
            />
          )}
        </div>
      )}
    </div>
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

// ─────────────────────────────────────────────────────────────────────────────
// Listing-Type Color + Icon System
// Each entry: color (hex), emoji, iconPath (inline SVG for 36×42 marker viewBox)
// Icon active area ≈ x:9–27, y:8–25 (centered ~18,16)
// ─────────────────────────────────────────────────────────────────────────────
const LISTING_TYPE_CONFIG = {
  // ── Residential ────────────────────────────────────────────────────────────
  'House': {
    color: '#16A34A', emoji: '🏠',
    iconPath: '<path d="M18 9L11 15V23H15V18H21V23H25V15Z" fill="white"/>',
  },
  'Villa': {
    color: '#0D9488', emoji: '🏡',
    iconPath: '<path d="M18 9L11 14V18H25V14L18 9Z" fill="white"/><rect x="12" y="18" width="3" height="5" fill="white"/><rect x="21" y="18" width="3" height="5" fill="white"/><rect x="15" y="18" width="6" height="5" fill="white"/>',
  },
  'Chalet': {
    color: '#0891B2', emoji: '🏕️',
    iconPath: '<path d="M18 8L9 23H27L18 8Z" fill="white"/><rect x="16" y="18" width="4" height="5" fill="white" rx="0.5"/>',
  },
  'Duplex': {
    color: '#6366F1', emoji: '🏘️',
    iconPath: '<rect x="9" y="11" width="7" height="12" fill="white" rx="0.5"/><rect x="20" y="11" width="7" height="12" fill="white" rx="0.5"/><rect x="9" y="23" width="18" height="2" fill="white"/>',
  },
  'Townhouse': {
    color: '#2563EB', emoji: '🏚️',
    iconPath: '<rect x="10" y="14" width="4" height="10" fill="white" rx="0.5"/><rect x="22" y="14" width="4" height="10" fill="white" rx="0.5"/><rect x="16" y="11" width="4" height="13" fill="white" rx="0.5"/>',
  },
  // ── Commercial (standalone) ────────────────────────────────────────────────
  'Building': {
    color: '#F97316', emoji: '🏗️',
    iconPath: '<rect x="11" y="8" width="14" height="16" fill="white" rx="0.5"/><rect x="13" y="10" width="2" height="2" fill="#F97316" rx="0.3"/><rect x="17" y="10" width="2" height="2" fill="#F97316" rx="0.3"/><rect x="21" y="10" width="2" height="2" fill="#F97316" rx="0.3"/><rect x="13" y="14" width="2" height="2" fill="#F97316" rx="0.3"/><rect x="17" y="14" width="2" height="2" fill="#F97316" rx="0.3"/><rect x="21" y="14" width="2" height="2" fill="#F97316" rx="0.3"/><rect x="16" y="21" width="4" height="3" fill="#F97316" rx="0.3"/>',
  },
  'Warehouse': {
    color: '#D97706', emoji: '🏭',
    iconPath: '<path d="M9 15L18 9L27 15V24H9Z" fill="white"/><rect x="14" y="17" width="8" height="7" fill="#D97706" rx="0.5"/>',
  },
  'Hotel': {
    color: '#B45309', emoji: '🏨',
    iconPath: '<rect x="10" y="8" width="4" height="16" fill="white" rx="0.5"/><rect x="22" y="8" width="4" height="16" fill="white" rx="0.5"/><rect x="13" y="15" width="10" height="2" fill="white" rx="0.5"/>',
  },
  'Mall': {
    color: '#CA8A04', emoji: '🛒',
    iconPath: '<path d="M10 24H26V14C26 10 22 8 18 8C14 8 10 10 10 14Z" fill="white"/><rect x="15" y="17" width="6" height="7" fill="#CA8A04" rx="0.5"/>',
  },
  'Garage': {
    color: '#64748B', emoji: '🅿️',
    iconPath: '<rect x="10" y="13" width="16" height="11" fill="white" rx="1"/><path d="M13 10H23L26 13H10Z" fill="white"/><rect x="13" y="16" width="5" height="4" fill="#64748B" rx="0.5"/>',
  },
  // ── Land ───────────────────────────────────────────────────────────────────
  'Land': {
    color: '#A16207', emoji: '🌍',
    iconPath: '<path d="M10 20C12 14 16 11 18 12C20 11 24 14 26 20Z" fill="white"/><rect x="9" y="20" width="18" height="3" fill="white" rx="0.5"/>',
  },
  'Farm': {
    color: '#4D7C0F', emoji: '🌾',
    iconPath: '<line x1="18" y1="23" x2="18" y2="13" stroke="white" stroke-width="1.5"/><path d="M18 19C17 19 14 17 14 14C14 11 16 9 18 9C20 9 22 11 22 14C22 17 19 19 18 19Z" fill="white"/>',
  },
  'Commercial Land': {
    color: '#92400E', emoji: '🏗️',
    iconPath: '<rect x="9" y="11" width="18" height="13" fill="white" rx="0.5"/><line x1="9" y1="18" x2="27" y2="18" stroke="#92400E" stroke-width="1"/><line x1="15" y1="11" x2="15" y2="24" stroke="#92400E" stroke-width="1"/><line x1="21" y1="11" x2="21" y2="24" stroke="#92400E" stroke-width="1"/>',
  },
  'Garden': {
    color: '#166534', emoji: '🌳',
    iconPath: '<circle cx="18" cy="12" r="6" fill="white"/><circle cx="14" cy="16" r="4" fill="white"/><circle cx="22" cy="16" r="4" fill="white"/><rect x="17" y="19" width="2" height="5" fill="white"/>',
  },
  // ── Residential Sub-units ─────────────────────────────────────────────────
  'Apartment': {
    color: '#7C3AED', emoji: '🏢',
    iconPath: '<rect x="13" y="8" width="10" height="16" fill="white" rx="0.5"/><rect x="15" y="10" width="2" height="2" fill="#7C3AED" rx="0.3"/><rect x="19" y="10" width="2" height="2" fill="#7C3AED" rx="0.3"/><rect x="15" y="14" width="2" height="2" fill="#7C3AED" rx="0.3"/><rect x="19" y="14" width="2" height="2" fill="#7C3AED" rx="0.3"/><rect x="16" y="21" width="4" height="3" fill="#7C3AED" rx="0.3"/>',
  },
  'Studio': {
    color: '#9333EA', emoji: '🛋️',
    iconPath: '<rect x="10" y="10" width="16" height="14" fill="white" rx="1"/><rect x="13" y="13" width="10" height="7" fill="#9333EA" rx="0.5"/>',
  },
  'Penthouse': {
    color: '#C026D3', emoji: '🌆',
    iconPath: '<rect x="12" y="13" width="12" height="11" fill="white" rx="0.5"/><rect x="15" y="11" width="6" height="2" fill="white" rx="0.5"/><path d="M18 8L16 11H20Z" fill="white"/><rect x="16" y="21" width="4" height="3" fill="#C026D3" rx="0.3"/>',
  },
  'Loft': {
    color: '#DB2777', emoji: '🪟',
    iconPath: '<rect x="10" y="12" width="16" height="12" fill="white" rx="0.5"/><path d="M10 12L18 17L26 12" stroke="#DB2777" stroke-width="1.5" fill="none"/><rect x="15" y="19" width="6" height="5" fill="#DB2777" rx="0.5"/>',
  },
  // ── Commercial Sub-units ─────────────────────────────────────────────────
  'Office': {
    color: '#0369A1', emoji: '💼',
    iconPath: '<rect x="11" y="14" width="14" height="10" fill="white" rx="1"/><path d="M14 14V12C14 11 15 10 16 10H20C21 10 22 11 22 12V14" fill="none" stroke="white" stroke-width="1.5"/><line x1="11" y1="18" x2="25" y2="18" stroke="#0369A1" stroke-width="1"/>',
  },
  'Shop': {
    color: '#E11D48', emoji: '🏪',
    iconPath: '<rect x="10" y="15" width="16" height="9" fill="white" rx="0.5"/><path d="M10 15L13 9H23L26 15Z" fill="white"/><rect x="15" y="18" width="6" height="6" fill="#E11D48" rx="0.5"/>',
  },
  'Clinic': {
    color: '#DC2626', emoji: '🏥',
    iconPath: '<path d="M16 9H20V13H24V17H20V21H16V17H12V13H16Z" fill="white"/>',
  },
  'Restaurant': {
    color: '#C2410C', emoji: '🍽️',
    iconPath: '<line x1="13" y1="8" x2="13" y2="24" stroke="white" stroke-width="1.5"/><line x1="11" y1="10" x2="13" y2="13" stroke="white" stroke-width="1.2"/><line x1="15" y1="10" x2="13" y2="13" stroke="white" stroke-width="1.2"/><line x1="19" y1="8" x2="19" y2="24" stroke="white" stroke-width="1.5"/><line x1="23" y1="8" x2="23" y2="24" stroke="white" stroke-width="1.5"/><path d="M19 8C19 12 23 12 23 8" fill="none" stroke="white" stroke-width="1.2"/>',
  },
  'Salon': {
    color: '#BE185D', emoji: '💇',
    iconPath: '<path d="M13 8L18 16L23 8" stroke="white" stroke-width="1.5" fill="none"/><path d="M13 23L18 16L23 23" stroke="white" stroke-width="1.5" fill="none"/><circle cx="12.5" cy="9" r="2" fill="white"/><circle cx="12.5" cy="22" r="2" fill="white"/>',
  },
  'Gym': {
    color: '#B91C1C', emoji: '🏋️',
    iconPath: '<rect x="10" y="14" width="3" height="6" fill="white" rx="1"/><rect x="13" y="12" width="2" height="10" fill="white" rx="1"/><rect x="15" y="15" width="6" height="4" fill="white" rx="0.5"/><rect x="21" y="12" width="2" height="10" fill="white" rx="1"/><rect x="23" y="14" width="3" height="6" fill="white" rx="1"/>',
  },
  'Storage': {
    color: '#78716C', emoji: '📦',
    iconPath: '<rect x="10" y="16" width="16" height="8" fill="white" rx="0.5"/><path d="M10 16L18 12L26 16Z" fill="white"/><line x1="18" y1="12" x2="18" y2="24" stroke="#78716C" stroke-width="1"/>',
  },
}
const TYPE_CONFIG_FALLBACK = {
  color: '#10B981', emoji: '🏠',
  iconPath: '<circle cx="18" cy="16" r="5" fill="white"/>',
}
const getTypeConfig = (typeName) =>
  LISTING_TYPE_CONFIG[typeName] || TYPE_CONFIG_FALLBACK

// Legend category metadata
const LEGEND_CATEGORIES = [
  {
    key: 'residential',
    label: { en: 'Residential', ku: 'نیشتەجێبوون', ar: 'سكني' },
    types: ['House', 'Villa', 'Chalet', 'Duplex', 'Townhouse'],
  },
  {
    key: 'commercial',
    label: { en: 'Commercial', ku: 'بازرگانی', ar: 'تجاري' },
    types: ['Building', 'Warehouse', 'Hotel', 'Mall', 'Garage'],
  },
  {
    key: 'land',
    label: { en: 'Land', ku: 'زەوی', ar: 'أراضي' },
    types: ['Land', 'Farm', 'Commercial Land', 'Garden'],
  },
  {
    key: 'subunit',
    label: { en: 'Units (Inside Building)', ku: 'یەکەکان (ناو بینا)', ar: 'وحدات (داخل مبنى)' },
    types: ['Apartment', 'Studio', 'Penthouse', 'Loft', 'Office', 'Shop', 'Clinic', 'Restaurant', 'Salon', 'Gym', 'Storage'],
  },
]

export default function MapPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user, can } = useAuthStore()
  const { t, language } = useLanguageStore()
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
    // Only admins may add markers — super_admin is read-only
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

    const totalImages = selectedImages.length + files.length

    if (totalImages > 10) {
      setImageError(`Maximum 10 images allowed. You tried to add ${files.length} but already have ${selectedImages.length}.`)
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
      // Route to the correct contract page based on property status
      const route = status === 'Rent' ? 'rent' : 'sale'
      navigate(`/listings/${route}/${propertyId}`)
    } else {
      // No contract access — open archive modal directly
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

  // ── Edit Modal Handlers ──────────────────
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

    const totalImages = editImages.length + files.length
    if (totalImages > 10) {
      setEditImageError(`Maximum 10 images allowed. You tried to add ${files.length} but already have ${editImages.length}.`)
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

  // ── Building Apartment Handlers ──────────────────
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
        name: apartmentFormData.name || `Unit ${apartmentFormData.unitNumber || '-'}`,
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
      // No contract access — open archive modal directly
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

  // ── Building Handlers ──────────────────────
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
      await fetchProperties()
      await fetchBuildings()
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
        setter(prev => [...prev, { id: Date.now() + Math.random(), url: event.target.result, name: file.name, file }])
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

    if (selectedImages.length > 10) {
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
      // Owner profile FK — backend will populate owner_name/owner_phone from this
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
          />

          {/* ── Map Legend ── */}
          <div className="absolute left-3 sm:left-6 bottom-3 sm:bottom-6 z-[1000]" style={{ maxWidth: '220px' }}>
            {/* Toggle chip */}
            <button
              type="button"
              onClick={() => setShowLegend(v => !v)}
              className="flex items-center gap-1.5 bg-white/95 backdrop-blur-md rounded-xl shadow-lg border border-white/60 px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-white transition-colors mb-1.5 w-full"
            >
              <span className="text-base leading-none">🗺️</span>
              <span className="flex-1 text-left">{t('map.legend')}</span>
              <span className={`transition-transform duration-200 text-gray-400 text-[10px] ${showLegend ? 'rotate-0' : 'rotate-180'}`}>▲</span>
            </button>

            {showLegend && (
              <div className="bg-white/97 backdrop-blur-md rounded-xl shadow-2xl border border-gray-100 overflow-hidden" style={{ maxHeight: '55vh', overflowY: 'auto' }}>
                {LEGEND_CATEGORIES.map((cat) => {
                  const isExpanded = expandedLegendCats.includes(cat.key)
                  const catLabel = cat.label[language] || cat.label.en
                  return (
                    <div key={cat.key} className="border-b border-gray-50 last:border-b-0">
                      {/* Category header */}
                      <button
                        type="button"
                        onClick={() => setExpandedLegendCats(prev =>
                          prev.includes(cat.key) ? prev.filter(k => k !== cat.key) : [...prev, cat.key]
                        )}
                        className="w-full flex items-center justify-between px-3 py-2 bg-gray-50/80 hover:bg-gray-100/80 transition-colors text-left"
                      >
                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">{catLabel}</span>
                        <span className={`text-gray-400 text-[9px] transition-transform duration-150 ${isExpanded ? '' : 'rotate-180'}`}>▲</span>
                      </button>

                      {/* Type rows */}
                      {isExpanded && (
                        <div className="px-2 py-1.5 space-y-0.5">
                          {cat.types.map((typeName) => {
                            const cfg = LISTING_TYPE_CONFIG[typeName]
                            if (!cfg) return null
                            return (
                              <div key={typeName} className="flex items-center gap-2 px-1 py-0.5 rounded-md hover:bg-gray-50 transition-colors">
                                {/* Mini teardrop marker */}
                                <div className="flex-shrink-0">
                                  <svg width="14" height="18" viewBox="0 0 36 42" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M18 0C8.06 0 0 8.06 0 18C0 30.5 16.5 41 17.2 41.5C17.43 41.67 17.72 41.77 18 41.77C18.28 41.77 18.57 41.67 18.8 41.5C19.5 41 36 30.5 36 18C36 8.06 27.94 0 18 0Z"
                                      fill={cfg.color} stroke="white" strokeWidth="2"/>
                                    {/* Simplified center dot for tiny size */}
                                    <circle cx="18" cy="16" r="5" fill="white" fillOpacity="0.9"/>
                                  </svg>
                                </div>
                                <span className="text-[11px] font-medium text-gray-700 leading-none">{cfg.emoji} {typeName}</span>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}

                {/* Special entries */}
                <div className="border-t border-gray-100 px-3 py-2 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div className="flex-shrink-0">
                      <svg width="14" height="18" viewBox="0 0 52 72" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M26 2C15.5 2 7 10.5 7 21C7 35 26 70 26 70C26 70 45 35 45 21C45 10.5 36.5 2 26 2Z" fill="url(#lgnd-proj)"/>
                        <defs><linearGradient id="lgnd-proj" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stopColor="#818CF8"/><stop offset="100%" stopColor="#4F46E5"/></linearGradient></defs>
                        <circle cx="26" cy="21" r="10" fill="white" fillOpacity="0.9"/>
                      </svg>
                    </div>
                    <span className="text-[11px] font-medium text-gray-700 leading-none">🏘️ {t('projects.project') || 'Project'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3.5 h-3.5 rounded-sm bg-blue-500 border border-white shadow-sm flex-shrink-0"></div>
                    <span className="text-[11px] font-medium text-gray-700 leading-none">🏢 {t('map.buildingMarker') || 'Building Complex'}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Marker List Toggle Button (Super Admin Only) */}
          {user?.role === 'super_admin' && (
            <button
              onClick={() => setShowMarkerList(!showMarkerList)}
              className="absolute top-20 right-4 z-[400] bg-white text-gray-700 p-2 rounded-xl shadow-lg hover:bg-gray-100 transition-colors"
              title={showMarkerList ? t('sidebar.close') : t('sidebar.menu')}
            >
              <ListIcon size={18} />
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
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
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
              {/* ── Standalone Listing Markers (no building) ── */}
              {standaloneProperties.map((property, index) => {
                

                const isHighlighted = highlightedPropertyId === property.id
                const highlightStyle = isHighlighted
                  ? 'transform: scale(1.15) translateY(-5px); filter: drop-shadow(0 0 10px rgba(59, 130, 246, 0.9));'
                  : 'filter: drop-shadow(0 3px 5px rgba(0, 0, 0, 0.3));'

                // ── Type-based color + icon from LISTING_TYPE_CONFIG ────────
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
                      closeOnClick={true}
                      autoClose={true}
                      closeButton={true}
                    >
                      <div className="p-0 max-w-xs">
                        {/* Property Image Carousel */}
                        <div className="relative group">
                          {(() => {
                            const images = property.images || [property.image]
                            const currentIndex = getPopupImageIndex(property.id)
                            const currentImage = images[currentIndex]

                            return (
                              <>
                                <img
                                  src={currentImage}
                                  alt={property.title}
                                  className="w-full h-36 object-cover rounded-t-lg cursor-pointer"
                                  onClick={() => handleOpenImageGallery(property.id, currentIndex)}
                                />

                                {/* Navigation Arrows */}
                                {images.length > 1 && (
                                  <>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        prevPopupImage(property.id, images.length)
                                      }}
                                      className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors touch-manipulation"
                                    >
                                      <ChevronLeft size={16} />
                                    </button>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        nextPopupImage(property.id, images.length)
                                      }}
                                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors touch-manipulation"
                                    >
                                      <ChevronRight size={16} />
                                    </button>

                                    {/* Image Counter */}
                                    <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/60 text-white text-xs rounded-full">
                                      {currentIndex + 1}/{images.length}
                                    </div>
                                  </>
                                )}

                                <button
                                  onClick={() => handleOpenImageGallery(property.id, currentIndex)}
                                  className="absolute top-2 right-2 p-2 bg-black/50 hover:bg-black/70 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity touch-manipulation"
                                >
                                  <Maximize size={16} />
                                </button>
                              </>
                            )
                          })()}
                          <div className="absolute bottom-2 left-2 flex space-x-1">
                            {property.type !== 'Building' && (
                              <span className={`px-2 py-1 rounded-full text-xs font-bold ${property.status === 'Sale'
                                ? 'bg-green-500 text-white'
                                : 'bg-blue-500 text-white'
                                }`}>
                                {property.status === 'Sale' ? t('property.sale') : t('property.rent')}
                              </span>
                            )}
                            <span className="px-2 py-1 rounded-full text-xs font-bold bg-primary text-white">
                              {t(`property.${property.type?.toLowerCase()}`)}
                            </span>
                          </div>
                        </div>

                        {/* Property Details */}
                        <div className="p-3 space-y-3">
                          {/* ── Header: Favorite | Title | Edit ── */}
                          <div className="flex items-center gap-2">
                            {/* Favorite Heart - LEFT */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                if (user?.role === 'super_admin') return
                                toggleFavorite(property.id, user?.id)
                              }}
                              title={user?.role === 'super_admin' ? t('tooltips.readOnly') : t('tooltips.toggleFavorite')}
                              className={`p-1.5 rounded-xl transition-all duration-300 touch-manipulation flex-shrink-0 ${isFavorite(property.id, user?.id) && user?.role !== 'super_admin'
                                ? 'bg-red-50 text-red-500 scale-110'
                                : user?.role === 'super_admin'
                                  ? 'text-gray-300 opacity-70 cursor-not-allowed'
                                  : 'text-gray-400 hover:text-red-500 hover:bg-red-50 hover:scale-110'
                                }`}
                            >
                              <Heart size={16} className={isFavorite(property.id, user?.id) && user?.role !== 'super_admin' ? 'fill-current' : ''} />
                            </button>

                            {/* Contract / Archive Button */}
                            {property.addedBy === user?.id && property.type !== 'Building' && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleArchiveClick(property.id, property.status)
                                }}
                                className={`p-1.5 text-white rounded-xl transition-all duration-300 touch-manipulation flex-shrink-0 ${can('create_contracts') ? 'bg-purple-600 hover:bg-purple-700' : 'bg-orange-600 hover:bg-orange-700'}`}
                                title={can('create_contracts') ? t('tooltips.saleContract') : t('tooltips.archive')}
                              >
                                {can('create_contracts') ? <FileText size={14} /> : <Archive size={14} />}
                              </button>
                            )}

                            {/* Title - CENTER (takes remaining space) */}
                            <div className="flex-1 min-w-0">
                              <h3 className="font-bold text-sm text-gray-900 leading-snug truncate">{property.title}</h3>
                              {user?.role === 'super_admin' && adminMap[property.addedBy] && (
                                <p className="text-[10px] text-blue-600 font-medium truncate flex items-center gap-1 mt-0.5">
                                  <Users size={10} className="flex-shrink-0" /> {adminMap[property.addedBy]}
                                </p>
                              )}
                            </div>

                            {/* Edit Button - RIGHT */}
                            {property.addedBy === user?.id && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleEditClick(property)
                                }}
                                className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-xl transition-all duration-200 touch-manipulation flex-shrink-0"
                                title={t('tooltips.editListing')}
                              >
                                <Edit3 size={14} />
                              </button>
                            )}
                          </div>

                          {property.type !== 'Building' && (
                            <div className="flex items-center justify-between">
                              <div className="flex flex-col">
                                <span className="font-bold text-lg text-primary">
                                  ${(property.price || 0).toLocaleString()}
                                  {property.status === 'Rent' && <span className="text-xs">/{ t('property.month')}</span>}
                                </span>
                              </div>
                              <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">{property.area}m²</span>
                            </div>
                          )}

                          {property.type !== 'Building' && (() => {
                            const stats = [
                              { label: t('property.rooms'), value: property.rooms },
                              { label: t('property.beds'), value: property.bedrooms },
                              { label: t('property.baths'), value: property.bathrooms },
                              { label: t('property.floors'), value: property.floors }
                            ].filter(s => s.value > 0);

                            if (stats.length === 0) return null;

                            return (
                              <div className="flex flex-wrap gap-1">
                                {stats.map((stat, idx) => (
                                  <span key={idx} className="inline-flex items-center gap-1 text-[11px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                                    <span className="text-gray-400">{stat.label}</span>
                                    <span className="font-bold text-gray-800">{stat.value}</span>
                                  </span>
                                ))}
                              </div>
                            );
                          })()}

                          {/* ── Apartment Circles (Building type only) ── */}
                          {property.type === 'Building' && (
                            <div className="border-t pt-2">
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="text-xs font-bold text-gray-700 flex items-center gap-1">
                                  <Building size={12} className="text-blue-600" />
                                  {t('property.apartments')} ({property.activeApartmentCount || (property.apartmentListings || []).filter(a => a.listingStatus !== 'archived' && a.listingStatus !== 'rented').length})
                                </h4>
                                {property.addedBy === user?.id && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      // Reset all state before starting the flow
                                      setSelectedApartmentOwner(null)
                                      setApartmentBuildingId(property.id)
                                      setApartmentFormData({
                                        name: '', unitNumber: '', type: 'Apartment', floor: '', price: '', area: '',
                                        rooms: '', bedrooms: '', bathrooms: '', status: 'Sale', facing: 'North',
                                        yearBuilt: '', description: '', balcony: false, furnished: false
                                      })
                                      setApartmentImages([])
                                      // Open OWNER MODAL FIRST — not the form
                                      setShowOwnerModalApartment(true)
                                    }}
                                    className="flex items-center gap-0.5 text-xs bg-emerald-500 hover:bg-emerald-600 text-white px-2 py-0.5 rounded-full transition-colors touch-manipulation"
                                  >
                                    <Plus size={10} /> {t('actions.add')}
                                  </button>
                                )}
                              </div>
                              <ApartmentPaginationGrid
                                buildingId={property.id}
                                buildingTitle={property.title}
                                initialCount={property.apartment_listings_count}
                                onSelectApartment={setSelectedApartment}
                                userRole={user?.role}
                                userId={user?.id}
                              />
                              {/* Legend */}
                              {(property.apartment_listings_count > 0) && (
                                <div className="flex flex-wrap gap-2 mt-2 text-[9px] text-gray-500">
                                  <span className="flex items-center gap-0.5"><span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span>{t('status.active')}</span>
                                  <span className="flex items-center gap-0.5"><span className="w-2 h-2 rounded-full bg-orange-500 inline-block"></span>{t('property.sale')}</span>
                                  <span className="flex items-center gap-0.5"><span className="w-2 h-2 rounded-full bg-blue-500 inline-block"></span>{t('property.rent')}</span>
                                  <span className="flex items-center gap-0.5"><span className="w-2 h-2 rounded-full bg-red-500 inline-block"></span>{t('status.sold')}</span>
                                </div>
                              )}
                            </div>
                          )}

                          {/* ── Owner Info Card ── */}
                          <div className="border-t pt-3">
                            <div className="bg-gradient-to-r from-slate-50 to-blue-50 rounded-xl p-2.5 space-y-2">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                                  <Users size={14} className="text-white" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-bold text-sm text-gray-900 truncate">{property.ownerName}</p>
                                  <a href={`tel:${property.ownerPhone}`} className="flex items-center gap-1 text-xs text-green-600 font-semibold hover:text-green-700 transition-colors">
                                    <Phone size={11} className="flex-shrink-0" />
                                    {property.ownerPhone}
                                  </a>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* ── Location & Meta ── */}
                          <div className="space-y-2">
                            {property.city && (
                              <div className="flex items-center gap-1.5 text-sm text-gray-700">
                                <MapPin size={13} className="text-red-500 flex-shrink-0" />
                                <span className="font-medium truncate">{property.city}</span>
                              </div>
                            )}
                            <div className="flex flex-wrap gap-1.5">
                              {property.areaNumber && (
                                <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-600 px-2 py-0.5 rounded-lg text-[11px] font-medium">
                                  {t('property.area')}: {property.areaNumber}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-600 px-2 py-0.5 rounded-lg text-[11px] font-medium">
                                <Calendar size={10} /> {property.yearBuilt}
                              </span>
                              <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-600 px-2 py-0.5 rounded-lg text-[11px] font-medium">
                                <Compass size={10} /> {t(`property.${property.facing?.toLowerCase()}`)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 text-[10px] text-gray-400">
                              <MapPin size={9} className="flex-shrink-0" />
                              <span className="font-mono">{property.lat.toFixed(4)}, {property.lng.toFixed(4)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                )
              })}

              {/* ── Building Markers (one marker per building, shows all listings inside) ── */}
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
                                <Building size={16} className="text-blue-600" />
                                {building.name}
                              </h3>
                              {building.city && (
                                <p className="text-xs text-gray-500 mt-0.5">📍 {building.city}{building.district ? `, ${building.district}` : ''}</p>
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

              {/* ── Project Markers (one marker per project) ── */}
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
                    <path d="M26 2C15.5 2 7 10.5 7 21C7 35 26 70 26 70C26 70 45 35 45 21C45 10.5 36.5 2 26 2Z" fill="url(#projectGrad-${project.id})"/>
                    <circle cx="26" cy="21" r="12" fill="white" fill-opacity="0.95"/>
                    <text x="26" y="26" text-anchor="middle" font-size="14" fill="#4F46E5">🏘</text>
                  </svg>
                  <div style="position:absolute;top:-6px;right:-6px;background:#4F46E5;color:white;border-radius:50%;width:18px;height:18px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:bold;border:2px solid white;">${(project.listingsCount || 0)}</div>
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
                            <h3 className="font-bold text-base text-text">🏘 {project.name}</h3>
                            {project.developerName && (
                              <p className="text-xs text-gray-500 mt-0.5">{project.developerName}</p>
                            )}
                            {project.city && (
                              <p className="text-xs text-gray-500">📍 {project.city}{project.country ? `, ${project.country}` : ''}</p>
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
                            className="block w-full text-center px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-lg transition-colors"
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
                          💰 ${property.price.toLocaleString()}
                        </p>
                        {adminMap[property.addedBy] && (
                          <p className="text-xs text-blue-600 font-medium">
                            👤 {adminMap[property.addedBy]}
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
                        <p className="text-sm font-semibold text-emerald-800">📍 {t('status.locationDetected')}</p>
                        <p className="text-xs text-emerald-700 mt-0.5 break-words">{detectedLocation.displayName}</p>
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {detectedLocation.city && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                              🏙️ {detectedLocation.city}
                            </span>
                          )}
                          {detectedLocation.district && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              📌 {detectedLocation.district}
                            </span>
                          )}
                          {detectedLocation.country && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                              🌍 {detectedLocation.country}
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
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary touch-manipulation"
                          value={formData.price}
                          onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                          placeholder="250000"
                        />
                      </div>
                    )}

                    {/* Area */}
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('forms.area')} (m²) *</label>
                      <input
                        type="number"
                        required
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
                          placeholder="e.g., A-1, Zone 5"
                        />
                      </div>
                    )}

                    {/* Rooms */}
                    {typeAllows(formData.type, 'rooms') && (
                      <div>
                        <label className="block text-sm font-medium text-text mb-1">{t('forms.totalRooms')}</label>
                        <input
                          type="number"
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

      {/* Owner Selection Modal (Add Apartment form) — Opens FIRST, then auto-opens form */}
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
              className="fixed inset-0 bg-black/95 flex items-center justify-center z-[99999] p-4"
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
                      handleNextImageGallery()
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
                      {cityLands.length} land {cityLands.length === 1 ? 'property' : 'properties'} available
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
                      <p className="text-gray-500">No land properties found in this city</p>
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
                                <span>{land.area.toLocaleString()} m²</span>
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

      {/* ── Add Apartment Modal ── */}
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
                    <p className="text-xs text-gray-400 mt-0.5">Fill in all the details below</p>
                  </div>
                  <button onClick={() => { setShowApartmentModal(false); setApartmentImages([]); setSelectedApartmentOwner(null) }} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                    <X size={20} />
                  </button>
                </div>

                {/* Scrollable body */}
                <div className="overflow-y-auto flex-1 px-5 py-4">
                  <form onSubmit={handleAddApartment} className="space-y-5" id="apartment-form">

                    {/* Step 1: Type + Status — most important, shown first */}
                    <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2.5">{t('forms.unitType') || 'UNIT TYPE & LISTING'}</p>
                      {(() => {
                        const TYPE_ICONS = { Apartment:'🏢', Studio:'🛋️', Penthouse:'🌆', Office:'💼', Shop:'🏪', House:'🏠', Villa:'🏡', Land:'🌍', Building:'🏗️', Farm:'🌾', Chalet:'🏕️' }
                        // Only show sub-unit types (Apartment, Studio, Office, Shop, etc.) - not main listings
                        const items = getSubunitTypes().length > 0 ? getSubunitTypes() : [
                          { name: 'Apartment' }, { name: 'Studio' }, { name: 'Penthouse' }, { name: 'Office' }, { name: 'Shop' }
                        ]
                        const colsStyle = { display: 'grid', gridTemplateColumns: `repeat(${Math.min(items.length, 5)}, minmax(0, 1fr))`, gap: '0.5rem', marginBottom: '0.75rem' }
                        return (
                          <div style={colsStyle}>
                            {items.map((typeItem) => {
                              const v = typeItem.name
                              const icon = TYPE_ICONS[v] || '🏠'
                              return (
                                <button key={v} type="button"
                                  onClick={() => setApartmentFormData(p => ({ ...p, type: v }))}
                                  className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl border-2 transition-all text-center ${
                                    aptType === v
                                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                                      : 'border-gray-200 bg-white text-gray-500 hover:border-emerald-300'
                                  }`}>
                                  <span className="text-lg leading-none">{icon}</span>
                                  <span className="text-[10px] font-bold leading-none">{v}</span>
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
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">Unit Details</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-gray-600 mb-1 block">Unit Number *</label>
                          <input type="text" placeholder="101, A2, etc." required value={apartmentFormData.unitNumber}
                            onChange={(e) => setApartmentFormData(prev => ({ ...prev, unitNumber: e.target.value }))}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-gray-600 mb-1 block">Floor Number</label>
                          <input type="number" placeholder="1" value={apartmentFormData.floor}
                            onChange={(e) => setApartmentFormData(prev => ({ ...prev, floor: e.target.value }))}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                        </div>
                      </div>
                    </div>

                    {/* ── Section: Price & Area ── */}
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">Price & Area</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-gray-600 mb-1 block">
                            {t('property.price') || 'Price'} *
                            {apartmentFormData.status === 'Rent' && <span className="ml-1 text-gray-400 font-normal">/mo</span>}
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                            <input type="number" placeholder="0" required value={apartmentFormData.price}
                              onChange={(e) => setApartmentFormData(prev => ({ ...prev, price: e.target.value }))}
                              className="w-full pl-7 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-gray-600 mb-1 block">Unit Area (m²) *</label>
                          <input type="number" placeholder="0" required value={apartmentFormData.area}
                            onChange={(e) => setApartmentFormData(prev => ({ ...prev, area: e.target.value }))}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                        </div>
                      </div>
                    </div>

                    {/* Floor + Facing — conditional */}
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

                    {/* ── Section: Features ── */}
                    <div className="flex gap-6 py-2">
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input type="checkbox" checked={apartmentFormData.balcony}
                          onChange={(e) => setApartmentFormData(prev => ({ ...prev, balcony: e.target.checked }))}
                          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                        <span className="text-sm font-semibold text-gray-700 group-hover:text-blue-600 transition-colors">Has Balcony</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input type="checkbox" checked={apartmentFormData.furnished}
                          onChange={(e) => setApartmentFormData(prev => ({ ...prev, furnished: e.target.checked }))}
                          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                        <span className="text-sm font-semibold text-gray-700 group-hover:text-blue-600 transition-colors">Furnished</span>
                      </label>
                    </div>

                    {/* ── Section: Room Details - Conditional for Apartment/Penthouse ── */}
                    {showLiving && (
                      <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">Rooms</p>
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Total Rooms</label>
                            <input type="number" placeholder="0" value={apartmentFormData.rooms}
                              onChange={(e) => setApartmentFormData(prev => ({ ...prev, rooms: e.target.value }))}
                              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Bedrooms</label>
                            <input type="number" placeholder="0" value={apartmentFormData.bedrooms}
                              onChange={(e) => setApartmentFormData(prev => ({ ...prev, bedrooms: e.target.value }))}
                              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Bathrooms</label>
                            <input type="number" placeholder="0" value={apartmentFormData.bathrooms}
                              onChange={(e) => setApartmentFormData(prev => ({ ...prev, bathrooms: e.target.value }))}
                              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Bathroom only — Studio */}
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

                    {/* ── Section: Owner Profile (Required) ── */}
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

                    {/* ── Section: Description ── */}
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">Description</p>
                      <textarea placeholder="Add notes, features, or any extra info about this unit..." value={apartmentFormData.description}
                        onChange={(e) => setApartmentFormData(prev => ({ ...prev, description: e.target.value }))}
                        rows={3}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none" />
                    </div>

                    {/* ── Section: Images ── */}
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">
                        Images <span className="normal-case font-normal text-gray-400">({apartmentImages.length})</span>
                      </p>
                      {true && (
                        <label className="flex flex-col items-center justify-center gap-2 w-full py-5 border-2 border-dashed border-blue-200 rounded-2xl hover:border-blue-400 hover:bg-blue-50 cursor-pointer transition-all">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <Upload size={18} className="text-blue-500" />
                          </div>
                          <div className="text-center">
                            <p className="text-sm font-semibold text-blue-600">Click to upload photos</p>
                            <p className="text-xs text-gray-400 mt-0.5">JPG, PNG, WEBP</p>
                          </div>
                          <input type="file" multiple accept="image/*" className="hidden"
                            onChange={(e) => {
                              const files = Array.from(e.target.files)
                              const remaining = 999 - apartmentImages.length
                              files.slice(0, remaining).forEach(file => {
                                const reader = new FileReader()
                                reader.onload = (ev) => {
                                  setApartmentImages(prev => [...prev, { id: Date.now() + Math.random(), url: ev.target.result, file }])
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
                                <span className="absolute top-1 left-1 bg-blue-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md">Cover</span>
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

      {/* ── Apartment Detail Modal ── */}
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
                      Unit {selectedApartment.unit_number || selectedApartment.aptIndex || selectedApartment.id}
                      {selectedApartment.title ? <span className="text-xs font-normal text-gray-400">— {selectedApartment.title}</span> : null}
                    </h2>
                    <p className="text-[10px] text-gray-500 mt-0.5">
                      in {selectedApartment.buildingTitle || (selectedApartment.parentListing?.title)}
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
                      Furnished
                    </span>
                  )}
                  {selectedApartment.listingStatus === 'archived' && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
                      Sold
                    </span>
                  )}
                </div>

                {/* Apartment Images */}
                {selectedApartment.images && selectedApartment.images.length > 0 && (
                  <div className="mb-3 rounded-lg overflow-hidden bg-gray-100 cursor-pointer" onClick={() => handleOpenApartmentImageGallery(selectedApartment.id, 0)}>
                    <img src={selectedApartment.images[0]} alt={selectedApartment.title} className="w-full h-36 object-cover" />
                    {selectedApartment.images.length > 1 && (
                      <span className="text-xs text-gray-500 px-2 py-1">+{selectedApartment.images.length - 1} more</span>
                    )}
                  </div>
                )}

                {/* Details Grid */}
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {selectedApartment.floors > 0 && (
                    <div className="text-center p-1.5 bg-gray-50 rounded-lg">
                      <p className="text-[9px] text-gray-500 uppercase">Floor</p>
                      <p className="text-xs font-bold text-text">{selectedApartment.floors}</p>
                    </div>
                  )}
                  <div className="text-center p-1.5 bg-gray-50 rounded-lg">
                    <p className="text-[9px] text-gray-500 uppercase">Price</p>
                    <p className="text-xs font-bold text-primary">${(selectedApartment.price || 0).toLocaleString()}</p>
                  </div>
                  <div className="text-center p-1.5 bg-gray-50 rounded-lg">
                    <p className="text-[9px] text-gray-500 uppercase">Area</p>
                    <p className="text-xs font-bold text-text">{selectedApartment.area || 0}m²</p>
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

      {/* ── Create Building Modal ── */}
      {
        showBuildingModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[99999] p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-text flex items-center gap-2">
                    <Building size={20} className="text-indigo-600" />
                    Create New Building
                  </h2>
                  <button onClick={() => { setShowBuildingModal(false); setBuildingImages([]); setImageError('') }} className="p-2 hover:bg-gray-100 rounded-full"><X size={18} /></button>
                </div>
                <form onSubmit={handleCreateBuilding} className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Building Name</label>
                    <input type="text" required value={buildingFormData.name} onChange={e => setBuildingFormData(p => ({ ...p, name: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent" placeholder="e.g. Sunrise Tower" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">City</label>
                      <input type="text" required value={buildingFormData.city} onChange={e => setBuildingFormData(p => ({ ...p, city: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">Country</label>
                      <input type="text" value={buildingFormData.country} onChange={e => setBuildingFormData(p => ({ ...p, country: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">District</label>
                      <input type="text" value={buildingFormData.district} onChange={e => setBuildingFormData(p => ({ ...p, district: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.areaNumber')}</label>
                      <input type="text" value={buildingFormData.areaNumber} onChange={e => setBuildingFormData(p => ({ ...p, areaNumber: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Full Address</label>
                    <input type="text" value={buildingFormData.fullAddress} onChange={e => setBuildingFormData(p => ({ ...p, fullAddress: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">Owner Name</label>
                      <input type="text" value={buildingFormData.ownerName} onChange={e => setBuildingFormData(p => ({ ...p, ownerName: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" placeholder="Building Owner" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">Owner Phone</label>
                      <input type="text" value={buildingFormData.ownerPhone} onChange={e => setBuildingFormData(p => ({ ...p, ownerPhone: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" placeholder="+964..." />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">Total Floors</label>
                      <input type="number" min="1" value={buildingFormData.totalFloors} onChange={e => setBuildingFormData(p => ({ ...p, totalFloors: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">Year Built</label>
                      <input type="number" value={buildingFormData.yearBuilt} onChange={e => setBuildingFormData(p => ({ ...p, yearBuilt: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Description</label>
                    <textarea value={buildingFormData.description} onChange={e => setBuildingFormData(p => ({ ...p, description: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" rows={2} />
                  </div>
                  {/* Building Images */}
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.images')}</label>
                    <input type="file" multiple accept="image/*" onChange={e => handleBuildingImageSelect(e, setBuildingImages)} className="w-full mt-1 text-sm" />
                    {imageError && <p className="text-xs text-red-500 mt-1">{imageError}</p>}
                    {buildingImages.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {buildingImages.map(img => (
                          <div key={img.id} className="relative">
                            <img src={img.url} alt="" className="w-14 h-14 rounded-lg object-cover" />
                            <button type="button" onClick={() => setBuildingImages(prev => prev.filter(i => i.id !== img.id))} className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px]">×</button>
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

      {/* ── Add Listing to Building Modal ── */}
      {
        showAddListingToBuildingModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[99999] p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-text flex items-center gap-2">
                    <Plus size={20} className="text-emerald-600" />
                    Add Listing to Building
                  </h2>
                  <button onClick={() => { setShowAddListingToBuildingModal(false); setBuildingListingImages([]) }} className="p-2 hover:bg-gray-100 rounded-full"><X size={18} /></button>
                </div>
                {selectedBuildingId && (() => {
                  const bld = buildings.find(b => b.id === selectedBuildingId)
                  return bld ? (
                    <div className="flex items-center gap-2 mb-4 p-2 bg-indigo-50 rounded-lg">
                      <Building size={16} className="text-indigo-600" />
                      <span className="text-sm font-semibold text-indigo-800">{bld.name}</span>
                      <span className="text-xs text-indigo-600">({(bld.listings || []).length} listings)</span>
                    </div>
                  ) : null
                })()}

                {/* NEW: Show selected owner with option to change */}
                <div className="mb-4 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <User size={16} className="text-emerald-600" />
                      <div>
                        <p className="text-xs font-semibold text-gray-600">Owner Profile</p>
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
                          <p className="text-xs text-red-600 font-semibold mt-1">⚠ No owner selected</p>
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
                      {selectedBuildingListingOwner ? 'Change' : 'Select'}
                    </button>
                  </div>
                </div>

                <form onSubmit={handleAddListingToBuilding} className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Title *</label>
                    <input type="text" required value={buildingListingFormData.title} onChange={e => setBuildingListingFormData(p => ({ ...p, title: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" placeholder="e.g. Apartment 101" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">Unit Number *</label>
                      <input type="text" required value={buildingListingFormData.unitNumber} onChange={e => setBuildingListingFormData(p => ({ ...p, unitNumber: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" placeholder="e.g. 101, A5" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">Type *</label>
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
                    <label className="text-xs font-semibold text-gray-600">Status *</label>
                    <select required value={buildingListingFormData.status} onChange={e => setBuildingListingFormData(p => ({ ...p, status: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500">
                      <option value="Sale">{t('property.forSale')}</option>
                      <option value="Rent">{t('property.forRent')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.price')} *</label>
                    <input type="number" required min="0" step="any" value={buildingListingFormData.price} onChange={e => setBuildingListingFormData(p => ({ ...p, price: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" placeholder="e.g. 150000" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">Area (m²) *</label>
                      <input type="number" required value={buildingListingFormData.area} onChange={e => setBuildingListingFormData(p => ({ ...p, area: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.facing')}</label>
                      <select value={buildingListingFormData.facing} onChange={e => setBuildingListingFormData(p => ({ ...p, facing: e.target.value }))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500">
                        <option value="North">{t('property.north')}</option><option value="South">{t('property.south')}</option><option value="East">{t('property.east')}</option><option value="West">{t('property.west')}</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">Rooms</label>
                      <input type="number" value={buildingListingFormData.rooms} onChange={e => setBuildingListingFormData(p => ({ ...p, rooms: e.target.value }))} className="w-full mt-1 px-2 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">Beds</label>
                      <input type="number" value={buildingListingFormData.bedrooms} onChange={e => setBuildingListingFormData(p => ({ ...p, bedrooms: e.target.value }))} className="w-full mt-1 px-2 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">Baths</label>
                      <input type="number" value={buildingListingFormData.bathrooms} onChange={e => setBuildingListingFormData(p => ({ ...p, bathrooms: e.target.value }))} className="w-full mt-1 px-2 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">Floor</label>
                      <input type="number" value={buildingListingFormData.floors} onChange={e => setBuildingListingFormData(p => ({ ...p, floors: e.target.value }))} className="w-full mt-1 px-2 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                    </div>
                  </div>
                  <div className="flex gap-6 py-2">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input type="checkbox" checked={buildingListingFormData.balcony}
                        onChange={(e) => setBuildingListingFormData(prev => ({ ...prev, balcony: e.target.checked }))}
                        className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
                      <span className="text-sm font-semibold text-gray-700 group-hover:text-emerald-600 transition-colors">Has Balcony</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input type="checkbox" checked={buildingListingFormData.furnished}
                        onChange={(e) => setBuildingListingFormData(prev => ({ ...prev, furnished: e.target.checked }))}
                        className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
                      <span className="text-sm font-semibold text-gray-700 group-hover:text-emerald-600 transition-colors">Furnished</span>
                    </label>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Description</label>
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
                            <button type="button" onClick={() => setBuildingListingImages(prev => prev.filter(i => i.id !== img.id))} className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px]">×</button>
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
                      title={!selectedBuildingListingOwner ? 'Please select an owner first' : ''}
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

      {/* ── Edit Listing Modal ── */}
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
                      <input type="number" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.bedrooms || 0} onChange={(e) => setEditProperty({ ...editProperty, bedrooms: e.target.value })} />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.bathrooms')}</label>
                      <input type="number" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.bathrooms || 0} onChange={(e) => setEditProperty({ ...editProperty, bathrooms: e.target.value })} />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.rooms')}</label>
                      <input type="number" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.rooms || 0} onChange={(e) => setEditProperty({ ...editProperty, rooms: e.target.value })} />
                    </div>
                  </>
                )}

                {editProperty.type !== 'Land' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.floors')}</label>
                    <input type="number" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.floors || 0} onChange={(e) => setEditProperty({ ...editProperty, floors: e.target.value })} />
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.description')}</label>
                  <textarea rows={3} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none" value={editProperty.description || ''} onChange={(e) => setEditProperty({ ...editProperty, description: e.target.value })} />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">{t('property.images')}</label>
                  <input ref={editFileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleEditImageSelect} />
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => editFileInputRef.current?.click()} className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                      {t('actions.add')} Images
                    </button>
                    <span className="text-sm text-gray-500">{editImages.length}/10 images</span>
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
    </div >
  )
}
