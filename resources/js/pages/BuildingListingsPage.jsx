import { useEffect, useState, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { usePropertyStore, useLanguageStore } from '../lib/data'
import { apiClient } from '../lib/api'
import {
  Building2,
  MapPin,
  ChevronLeft,
  Users,
  Heart,
  Loader2,
  Home,
  Layers,
  Phone,
  Bed,
  Bath,
  Square,
  Eye,
  Edit,
  Trash2,
  ShoppingBag,
  Calendar,
  X,
  Search,
  AlertCircle,
} from 'lucide-react'
import Pagination from '../components/Pagination'

// Normalize a raw listing from the API into the shape the UI expects
function normalizeApt(l) {
  return {
    id: l.id,
    title: l.title || l.name || '',
    unitNumber: l.unit_number || l.unitNumber || '',
    type: l.type || 'Apartment',
    status: l.status || 'Sale',
    price: parseFloat(l.price) || 0,
    area: parseFloat(l.area) || 0,
    bedrooms: parseInt(l.bedrooms) || 0,
    bathrooms: parseInt(l.bathrooms) || 0,
    rooms: parseInt(l.rooms) || 0,
    floors: parseInt(l.floors) || 0,
    facing: l.facing || '',
    ownerName: l.owner_name || l.ownerName || '',
    ownerPhone: l.owner_phone || l.ownerPhone || '',
    ownerId: l.owner_id || l.ownerId || null,
    images: l.images || [],
    description: l.description || '',
    listingStatus: l.listing_status || l.listingStatus || 'available',
    buildingId: l.building_id || l.buildingId || l.parent_listing_id || null,
  }
}

export default function BuildingListingsPage() {
  const navigate = useNavigate()
  const { id: projectId, buildingId } = useParams()
  const [searchParams] = useSearchParams()
  const isListingType = searchParams.get('type') === 'listing'
  const { user } = useAuthStore()
  const { t, dir } = useLanguageStore()
  const isRtl = dir === 'rtl'
  const { toggleFavorite, isFavorite, deleteProperty, updateProperty } = usePropertyStore()

  const [building, setBuilding] = useState(null)
  const [apartments, setApartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [detailAptId, setDetailAptId] = useState(null)
  const [search, setSearch] = useState('')

  // Edit modal state
  const [editApt, setEditApt] = useState(null)
  const [editSaving, setEditSaving] = useState(false)

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 24

  useEffect(() => {
    loadData()
  }, [buildingId, isListingType])

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      if (isListingType) {
        // Building is actually a listing of type "Building" — fetch from listings endpoint
        const [listingData, aptsData] = await Promise.all([
          apiClient.get(`/listings/${buildingId}`),
          apiClient.get('/listings', { params: { parent_listing_id: buildingId, per_page: 10000 } }),
        ])
        setBuilding({
          id: listingData.id,
          name: listingData.title || listingData.name || '',
          city: listingData.city || '',
          total_floors: listingData.floors || 0,
          year_built: listingData.year_built || null,
          admin_id: listingData.admin_id,
        })
        const rawListings = aptsData.data || aptsData || []
        setApartments((Array.isArray(rawListings) ? rawListings : []).map(normalizeApt))
      } else {
        // Physical building from buildings table
        const bldData = await apiClient.get(`/buildings/${buildingId}`)
        setBuilding(bldData)
        const rawListings = bldData.listings || []
        setApartments(rawListings.map(normalizeApt))
      }
    } catch (err) {
      console.error('BuildingListingsPage: load failed', err)
      setError(err.message || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  // Filter apartments by search
  const filteredApartments = useMemo(() => {
    if (!search.trim()) return apartments
    const q = search.toLowerCase()
    return apartments.filter(apt =>
      (apt.title || '').toLowerCase().includes(q) ||
      (apt.ownerName || '').toLowerCase().includes(q) ||
      (apt.unitNumber || '').toLowerCase().includes(q) ||
      String(apt.price || '').includes(q)
    )
  }, [apartments, search])

  // Paginate
  const totalItems = filteredApartments.length
  const paginatedApartments = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage
    return filteredApartments.slice(start, start + itemsPerPage)
  }, [filteredApartments, currentPage])

  const handleDeleteApartment = async (id) => {
    if (!confirm(t('messages.confirmDelete') || 'Are you sure you want to delete this?')) return
    try {
      await deleteProperty(id)
      setApartments(prev => prev.filter(a => a.id !== id))
    } catch (err) {
      console.error('Delete failed:', err)
    }
  }

  const handleContractClick = (listing) => {
    const contractUrl = listing.status === 'Rent'
      ? `/listings/rent/${listing.id}`
      : `/listings/sale/${listing.id}`
    navigate(contractUrl)
  }

  const handleEditOpen = (apt) => {
    setEditApt({ ...apt })
  }

  const handleEditSave = async () => {
    if (!editApt) return
    setEditSaving(true)
    try {
      await updateProperty(editApt.id, {
        title: editApt.title,
        unitNumber: editApt.unitNumber,
        type: editApt.type,
        status: editApt.status,
        price: parseFloat(editApt.price) || 0,
        area: parseFloat(editApt.area) || 0,
        bedrooms: parseInt(editApt.bedrooms) || 0,
        bathrooms: parseInt(editApt.bathrooms) || 0,
        rooms: parseInt(editApt.rooms) || 0,
        floors: parseInt(editApt.floors) || 0,
        facing: editApt.facing || '',
        description: editApt.description || '',
      })
      setEditApt(null)
      await loadData()
    } catch (err) {
      console.error('Edit failed:', err)
      alert(err.message || 'Failed to save')
    } finally {
      setEditSaving(false)
    }
  }

  // canEdit: user owns the building OR is super_admin
  const canEdit = building && (user?.role === 'super_admin' || String(building.admin_id) === String(user?.id))

  // ─── Loading ────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 size={36} className="animate-spin text-indigo-500" />
        <p className="text-sm text-gray-400">{t('messages.loading') || 'Loading...'}</p>
      </div>
    )
  }

  // ─── Error ───────────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4 gap-4">
        <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center">
          <AlertCircle size={32} className="text-red-400" />
        </div>
        <p className="text-gray-700 font-medium">{error}</p>
        <div className="flex gap-3">
          <button onClick={() => loadData()}
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold">
            {t('actions.retry') || 'Retry'}
          </button>
          <button onClick={() => navigate(`/projects/${projectId}`)}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm font-bold">
            {t('actions.back') || 'Back'}
          </button>
        </div>
      </div>                    
    )
  }

  // ─── Render ──────────────────────────────────────────────────
  const bName = building?.name || ''
  const bCity = building?.city || ''
  const bFloors = building?.total_floors || 0
  const bYear = building?.year_built || null

  return (
    <div className="min-h-screen bg-gray-50/80">
      {/* ── Sticky header ──────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/projects/${projectId}`)}
              className="w-10 h-10 flex items-center justify-center bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors flex-shrink-0"
            >
              <ChevronLeft size={20} className={isRtl ? 'rotate-180' : ''} />
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <Building2 size={18} className="text-indigo-600 flex-shrink-0" />
                <h1 className="text-base sm:text-lg font-bold text-gray-900 truncate">{bName}</h1>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500">
                {bCity && (
                  <span className="flex items-center gap-1">
                    <MapPin size={11} className="text-gray-400" /> {bCity}
                  </span>
                )}
                {bFloors > 0 && (
                  <span className="flex items-center gap-1">
                    <Layers size={11} className="text-gray-400" /> {bFloors} {t('property.floors') || 'Floors'}
                  </span>
                )}
                {bYear && (
                  <span className="flex items-center gap-1">
                    <Calendar size={11} className="text-gray-400" /> {bYear}
                  </span>
                )}
                <span className="flex items-center gap-1 font-bold text-indigo-600">
                  <Home size={11} /> {apartments.length} {t('nav.listings') || 'Units'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Content ────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">

        {/* Search bar */}
        <div className="mb-6">
          <div className="relative max-w-sm">
            <Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1) }}
              placeholder={t('actions.search') || 'Search units...'}
              className="w-full ps-9 pe-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-400 outline-none shadow-sm transition-all"
            />
          </div>
        </div>

        {/* Empty state */}
        {paginatedApartments.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-14 text-center border border-gray-100">
            <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Home size={28} className="text-indigo-300" />
            </div>
            <p className="text-gray-600 font-semibold text-base">
              {search
                ? (t('messages.noResults') || 'No matching units found')
                : (t('messages.noApartmentsAdded') || 'No apartments added yet')}
            </p>
            {search && (
              <button onClick={() => setSearch('')} className="mt-3 text-sm text-indigo-600 font-medium hover:underline">
                {t('actions.clearSearch') || 'Clear search'}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Count label */}
            <p className="text-xs text-gray-400 font-medium mb-4">
              {filteredApartments.length} {t('nav.listings') || 'units'}
              {search && ` — "${search}"`}
            </p>

            {/* Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
              {paginatedApartments.map(apt => {
                const isArchived = apt.listingStatus === 'archived' || apt.listingStatus === 'rented'
                const favorited = isFavorite(apt.id, user?.id)
                return (
                  <div
                    key={apt.id}
                    className={`bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md border transition-all duration-200 flex flex-col group ${isArchived ? 'border-red-100 opacity-75' : 'border-gray-100/80'}`}
                  >
                    {/* Image */}
                    <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                      {apt.images?.[0] ? (
                        <img
                          src={apt.images[0]}
                          alt={apt.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-50 to-indigo-100">
                          <Home size={28} className="text-indigo-200" />
                        </div>
                      )}
                      {/* Status badge */}
                      <div className="absolute top-2 start-2 flex flex-col gap-1">
                        {!isArchived && (
                          <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full shadow-sm ${apt.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                            {apt.status === 'Sale' ? (t('property.forSale') || 'For Sale') : (t('property.forRent') || 'For Rent')}
                          </span>
                        )}
                        {isArchived && (
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${apt.listingStatus === 'rented' ? 'bg-blue-700 text-white' : 'bg-red-600 text-white'}`}>
                            {apt.listingStatus === 'rented' ? (t('status.rented') || 'Rented') : (t('status.sold') || 'Sold')}
                          </span>
                        )}
                      </div>
                      {/* Favorite */}
                      {user?.role !== 'super_admin' && (
                        <button
                          onClick={() => toggleFavorite(apt.id, user?.id)}
                          className={`absolute top-2 end-2 w-7 h-7 flex items-center justify-center rounded-full transition-all ${favorited ? 'bg-red-500 text-white' : 'bg-white/90 text-gray-500 hover:bg-white hover:text-red-500'}`}
                        >
                          <Heart size={13} className={favorited ? 'fill-current' : ''} />
                        </button>
                      )}
                    </div>

                    {/* Info */}
                    <div className="px-3 pt-2.5 pb-3 flex flex-col flex-1">
                      <h3 className="text-sm font-semibold text-gray-900 line-clamp-1 mb-0.5">{apt.title}</h3>
                      {apt.unitNumber && (
                        <p className="text-[10px] text-gray-400 mb-1">#{apt.unitNumber}</p>
                      )}
                      <div className="flex items-baseline gap-1 mb-2">
                        <span className="text-base font-bold text-gray-900">${apt.price?.toLocaleString()}</span>
                        {apt.status === 'Rent' && <span className="text-[10px] text-gray-400">/mo</span>}
                      </div>
                      {/* Specs row */}
                      {(apt.bedrooms > 0 || apt.bathrooms > 0 || apt.area > 0) && (
                        <div className="flex items-center gap-2 text-[10px] text-gray-500 mb-2">
                          {apt.bedrooms > 0 && (
                            <span className="flex items-center gap-0.5"><Bed size={10} className="text-gray-400" /> {apt.bedrooms}</span>
                          )}
                          {apt.bathrooms > 0 && (
                            <span className="flex items-center gap-0.5"><Bath size={10} className="text-gray-400" /> {apt.bathrooms}</span>
                          )}
                          {apt.area > 0 && (
                            <span className="flex items-center gap-0.5"><Square size={10} className="text-gray-400" /> {apt.area}m²</span>
                          )}
                        </div>
                      )}
                      {/* Owner */}
                      {apt.ownerName && (
                        <div className="flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5 mb-2 w-fit max-w-full">
                          <Users size={10} className="text-gray-400 flex-shrink-0" />
                          <span className="truncate font-medium">{apt.ownerName}</span>
                        </div>
                      )}
                      {/* Actions */}
                      <div className="mt-auto flex items-center justify-end gap-1 pt-1">
                        <button
                          onClick={() => setDetailAptId(apt.id)}
                          className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                          title={t('actions.viewDetails') || 'Details'}
                        >
                          <Eye size={13} />
                        </button>
                        {canEdit && !isArchived && (
                          <>
                            <button
                              onClick={() => handleEditOpen(apt)}
                              className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                              title={t('actions.edit') || 'Edit'}
                            >
                              <Edit size={13} />
                            </button>
                            <button
                              onClick={() => handleDeleteApartment(apt.id)}
                              className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                              title={t('actions.delete') || 'Delete'}
                            >
                              <Trash2 size={13} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Pagination */}
            {totalItems > itemsPerPage && (
              <div className="mt-8">
                <Pagination
                  currentPage={currentPage}
                  totalItems={totalItems}
                  itemsPerPage={itemsPerPage}
                  onPageChange={(p) => { setCurrentPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Detail modal ────────────────────────────────────── */}
      {detailAptId && (() => {
        const detailApt = apartments.find(a => a.id === detailAptId)
        if (!detailApt) return null
        const detailIsArchived = detailApt.listingStatus === 'archived' || detailApt.listingStatus === 'rented'
        return createPortal(
          <div
            className="fixed inset-0 bg-black/60 flex items-center justify-center z-[99999] p-4"
            onClick={() => setDetailAptId(null)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              {/* Image */}
              <div className="relative aspect-[16/9] overflow-hidden bg-gray-100">
                {detailApt.images?.[0] ? (
                  <img src={detailApt.images[0]} alt={detailApt.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-50 to-indigo-100">
                    <Home size={36} className="text-indigo-200" />
                  </div>
                )}
                <div className="absolute top-2.5 start-2.5 flex flex-col gap-1">
                  {!detailIsArchived && (
                    <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full shadow-sm ${detailApt.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                      {detailApt.status === 'Sale' ? (t('property.forSale') || 'For Sale') : (t('property.forRent') || 'For Rent')}
                    </span>
                  )}
                  {detailIsArchived && (
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${detailApt.listingStatus === 'rented' ? 'bg-blue-700 text-white' : 'bg-red-600 text-white'}`}>
                      {detailApt.listingStatus === 'rented' ? (t('status.rented') || 'Rented') : (t('status.sold') || 'Sold')}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setDetailAptId(null)}
                  className="absolute top-2 end-2 w-7 h-7 flex items-center justify-center bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
              {/* Details */}
              <div className="p-4 space-y-3">
                <div>
                  <h3 className="text-base font-bold text-gray-900">{detailApt.title}</h3>
                  {detailApt.unitNumber && (
                    <p className="text-xs text-gray-400">#{detailApt.unitNumber}</p>
                  )}
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-bold text-gray-900">${detailApt.price?.toLocaleString()}</span>
                  {detailApt.status === 'Rent' && <span className="text-xs text-gray-400">/mo</span>}
                </div>
                {(detailApt.bedrooms > 0 || detailApt.bathrooms > 0 || detailApt.area > 0) && (
                  <div className="grid grid-cols-3 gap-2">
                    {detailApt.bedrooms > 0 && (
                      <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                        <Bed size={16} className="text-gray-400 mb-1" />
                        <span className="text-sm font-bold">{detailApt.bedrooms}</span>
                        <span className="text-[10px] text-gray-500">{t('property.beds') || 'Beds'}</span>
                      </div>
                    )}
                    {detailApt.bathrooms > 0 && (
                      <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                        <Bath size={16} className="text-gray-400 mb-1" />
                        <span className="text-sm font-bold">{detailApt.bathrooms}</span>
                        <span className="text-[10px] text-gray-500">{t('property.baths') || 'Baths'}</span>
                      </div>
                    )}
                    {detailApt.area > 0 && (
                      <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                        <Square size={16} className="text-gray-400 mb-1" />
                        <span className="text-sm font-bold">{detailApt.area}</span>
                        <span className="text-[10px] text-gray-500">m²</span>
                      </div>
                    )}
                  </div>
                )}
                {detailApt.ownerName && (
                  <div className="bg-gradient-to-r from-slate-50 to-blue-50/40 rounded-xl border border-gray-100 p-3 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-indigo-50 flex items-center justify-center flex-shrink-0">
                      <Users size={16} className="text-indigo-500" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-gray-900 truncate">{detailApt.ownerName}</p>
                      {detailApt.ownerPhone && (
                        <a href={`tel:${detailApt.ownerPhone}`} className="text-xs text-indigo-600 font-medium flex items-center gap-1 mt-0.5 hover:underline">
                          <Phone size={11} /> {detailApt.ownerPhone}
                        </a>
                      )}
                    </div>
                  </div>
                )}
                {canEdit && !detailIsArchived && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => { setDetailAptId(null); handleEditOpen(detailApt) }}
                      className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition-all"
                      title={t('actions.edit') || 'Edit'}
                    >
                      <Edit size={15} />
                    </button>
                    <button
                      onClick={() => { setDetailAptId(null); handleDeleteApartment(detailApt.id) }}
                      className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                      title={t('actions.delete') || 'Delete'}
                    >
                      <Trash2 size={15} />
                    </button>
                    <button
                      onClick={() => { setDetailAptId(null); handleContractClick(detailApt) }}
                      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-white text-sm font-semibold transition-colors ${detailApt.status === 'Rent' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-500 hover:bg-emerald-600'}`}
                    >
                      {detailApt.status === 'Rent' ? <Home size={15} /> : <ShoppingBag size={15} />}
                      {detailApt.status === 'Rent' ? (t('property.rentContract') || 'Rent Contract') : (t('property.saleContract') || 'Sale Contract')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )
      })()}

      {/* ── Edit modal ──────────────────────────────────────── */}
      {editApt && createPortal(
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4"
          onClick={() => setEditApt(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Edit size={18} className="text-amber-600" />
                {t('actions.edit') || 'Edit Unit'}
              </h2>
              <button onClick={() => setEditApt(null)} className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors">
                <X size={16} className="text-gray-500" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">{t('property.title') || 'Title'}</label>
                <input type="text" value={editApt.title} onChange={e => setEditApt(p => ({ ...p, title: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{t('property.price') || 'Price'}</label>
                  <input type="number" value={editApt.price} onChange={e => setEditApt(p => ({ ...p, price: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{t('property.area') || 'Area'} (m²)</label>
                  <input type="number" value={editApt.area} onChange={e => setEditApt(p => ({ ...p, area: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{t('property.status') || 'Status'}</label>
                  <select value={editApt.status} onChange={e => setEditApt(p => ({ ...p, status: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none">
                    <option value="Sale">{t('property.forSale') || 'For Sale'}</option>
                    <option value="Rent">{t('property.forRent') || 'For Rent'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{t('property.unitNumber') || 'Unit #'}</label>
                  <input type="text" value={editApt.unitNumber} onChange={e => setEditApt(p => ({ ...p, unitNumber: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{t('property.beds') || 'Beds'}</label>
                  <input type="number" value={editApt.bedrooms} onChange={e => setEditApt(p => ({ ...p, bedrooms: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{t('property.baths') || 'Baths'}</label>
                  <input type="number" value={editApt.bathrooms} onChange={e => setEditApt(p => ({ ...p, bathrooms: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{t('property.floors') || 'Floors'}</label>
                  <input type="number" value={editApt.floors} onChange={e => setEditApt(p => ({ ...p, floors: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none" />
                </div>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button onClick={() => setEditApt(null)}
                  className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-semibold hover:bg-gray-200 transition-colors">
                  {t('actions.cancel') || 'Cancel'}
                </button>
                <button onClick={handleEditSave} disabled={editSaving}
                  className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                  {editSaving && <Loader2 size={14} className="animate-spin" />}
                  {t('actions.save') || 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
