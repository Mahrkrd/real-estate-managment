import { useEffect, useState, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { usePropertyStore, useLanguageStore, useAdminStore, useListingTypeStore } from '../lib/data'
import { apiClient } from '../lib/api'
import InfiniteScrollSentinel from '../components/InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'
import OwnerSearchSelect from '../components/OwnerSearchSelect'
import OwnerSelectionModal from '../components/OwnerSelectionModal'
import PropertyCard from '../components/PropertyCard'
import PropertyListItem from '../components/PropertyListItem'
import TypeSelect from '../components/TypeSelect'
import { getTypeColor, hexToRgba } from '../utils/listingTypeColors'
import {
  Building,
  MapPin,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Eye,
  Edit,
  Trash2,
  Plus,
  X,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Users,
  Bed,
  Bath,
  Square,
  ShoppingBag,
  Calendar,
  Home,
  CheckCircle,
  Archive,
  Phone,
} from 'lucide-react'

export default function ListingsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user, can } = useAuthStore()
  const { t, dir } = useLanguageStore()
  const isRtl = dir === 'rtl'
  const { fetchProperties, isLoading, properties: storeProperties, deleteProperty, toggleFavorite, isFavorite, archiveProperty, updateProperty } = usePropertyStore()
  const { fetchAdmins, getAdminById } = useAdminStore()
  const { fetchTypes: fetchListingTypes, typeAllows } = useListingTypeStore()

  useEffect(() => { fetchListingTypes() }, [])
  const [properties, setProperties] = useState([])
  const [filteredProperties, setFilteredProperties] = useState([])
  const [viewMode, setViewMode] = useState('grid')
  const [searchTerm, setSearchTerm] = useState('')
  const [galleryView, setGalleryView] = useState(null)
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [filters, setFilters] = useState({
    type: 'all',
    status: 'all',
    priceRange: 'all'
  })
  const [showFilters, setShowFilters] = useState(false)
  const [adminMap, setAdminMap] = useState({})
  const [showEditModal, setShowEditModal] = useState(false)
  const [editProperty, setEditProperty] = useState(null)
  const [editImages, setEditImages] = useState([])
  const [editImageError, setEditImageError] = useState('')
  const editFileInputRef = useRef(null)
  const [allItems, setAllItems] = useState([])
  const [infinitePage, setInfinitePage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [isFetching, setIsFetching] = useState(false)
  const [totalItems, setTotalItems] = useState(0)
  const itemsPerPage = 12
  const [showApartmentsModal, setShowApartmentsModal] = useState(false)
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [apartmentCount, setApartmentCount] = useState(null)
  const [showArchiveModal, setShowArchiveModal] = useState(false)
  const [archivePropertyId, setArchivePropertyId] = useState(null)
  const [archiveData, setArchiveData] = useState({ ownerName: '', ownerPhone: '', soldPrice: '' })
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletePropertyId, setDeletePropertyId] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [selectedEditOwner, setSelectedEditOwner] = useState(null)
  const [showContractOwnerModal, setShowContractOwnerModal] = useState(false)
  const [pendingContractUrl, setPendingContractUrl] = useState('')
  const [selectedContractOwner, setSelectedContractOwner] = useState(null)
  const [hiddenBuildingIds, setHiddenBuildingIds] = useState(new Set())

  // Handle edit query parameter
  useEffect(() => {
    const editId = searchParams.get('edit')
    if (editId && storeProperties.length > 0) {
      const propertyToEdit = storeProperties.find(p => p.id === parseInt(editId))
      if (propertyToEdit && propertyToEdit.addedBy === user?.id) {
        handleEditClick(propertyToEdit)
      }
    }
  }, [searchParams, storeProperties, user])

  // Reset infinite scroll when filters/search change
  useEffect(() => {
    setAllItems([])
    setInfinitePage(1)
    setHasMore(true)
    setTotalItems(0)
  }, [searchTerm, filters])

  const fetchData = useCallback(async (pageNum = 1) => {
    if (!user || isFetching) return
    setIsFetching(true)

    const params = {
      page: pageNum,
      per_page: itemsPerPage,
      search: searchTerm,
      type: filters.type === 'all' ? undefined : filters.type,
      root_only: true,
      sort_by: 'created_at',
      sort_order: 'desc'
    }

    // Map status filter to backend params
    if (filters.status === 'Sale') {
      params.status = 'Sale'
    } else if (filters.status === 'Rent') {
      params.status = 'Rent'
    }

    // Price range logic
    if (filters.priceRange !== 'all') {
      const ranges = {
        'under-100k': { max_price: 100000 },
        '100k-300k': { min_price: 100000, max_price: 300000 },
        '300k-500k': { min_price: 300000, max_price: 500000 },
        'over-500k': { min_price: 500000 },
      }
      Object.assign(params, ranges[filters.priceRange])
    }

    try {
      const result = await usePropertyStore.getState().fetchPaginatedProperties(params)
      setTotalItems(result.total)
     
      // Safety net: Exclude child listings and project listings on the frontend.
      // Project data must ONLY appear on the Project page, never on the Listings page.
      const visibleItems = (result.data || []).filter(p =>
        !p.parent_listing_id && !p.parentListing && !p.project_id && !p.projectId
      )

      setAllItems(prev => pageNum === 1 ? visibleItems : [...prev, ...visibleItems])
      setFilteredProperties(prev => pageNum === 1 ? visibleItems : [...prev, ...visibleItems])
      setInfinitePage(pageNum)
      setHasMore(pageNum < (result.lastPage || 1) && visibleItems.length > 0)
    } catch (error) {
      console.error('Failed to fetch properties:', error)
    } finally {
      setIsFetching(false)
    }
  }, [user, searchTerm, filters, itemsPerPage, isFetching])

  const fetchMore = useCallback(() => {
    if (!isFetching && hasMore) {
      fetchData(infinitePage + 1)
    }
  }, [isFetching, hasMore, infinitePage, fetchData])

  const { sentinelRef } = useInfiniteScroll({ fetchMore, hasMore, isLoading: isFetching })

  const refreshListings = usePropertyStore(state => state.refreshListings)

  // Initial load & reload on filter/search change
  useEffect(() => {
    setHiddenBuildingIds(new Set())
    fetchData(1)
  }, [user, searchTerm, filters, refreshListings]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (user?.role === 'super_admin') {
      fetchAdmins()
    }
  }, [user, fetchAdmins])

  // NOTE: We intentionally do NOT sync with storeProperties here because storeProperties
  // may contain ALL properties (including archived/rented) from other fetch operations.
  // The filteredProperties are managed exclusively by fetchData() above.

  // Map admin names for Super Admin view
  useEffect(() => {
    if (user?.role === 'super_admin' && storeProperties.length > 0) {
      const adminMapping = {}
      storeProperties.forEach(prop => {
        if (prop.addedBy && !adminMapping[prop.addedBy]) {
          const admin = getAdminById(prop.addedBy)
          if (admin) adminMapping[prop.addedBy] = admin.name
        }
      })
      setAdminMap(adminMapping)
    }
  }, [user, storeProperties, getAdminById])

  const ApartmentsModalContent = ({ building, onCountUpdate }) => {
    const { fetchApartmentsPaginated } = usePropertyStore()
    const [apartments, setApartments] = useState([])
    const [loading, setLoading] = useState(true)
    const [reloadTrigger, setReloadTrigger] = useState(0)

    useEffect(() => {
      const load = async () => {
        setLoading(true)
        try {
          const res = await fetchApartmentsPaginated(building.id, 1, -1, false, true) // activeOnly=true: hide sold/rented
          setApartments(res.data)
          if (onCountUpdate) onCountUpdate(res.total || res.data.length)
        } catch (err) {
          console.error(err)
        } finally {
          setLoading(false)
        }
      }
      load()
    }, [building.id, onCountUpdate, reloadTrigger])

    const handleApartmentDelete = async (aptId) => {
      try {
        await deleteProperty(aptId)
        setReloadTrigger(prev => prev + 1) // Trigger reload
        usePropertyStore.getState().triggerListingsRefresh()
      } catch (error) {
        alert(t('errors.failedDeleteApartment') + ': ' + error.message)
      }
    }

    const handleApartmentImageClick = (apt) => {
      if (apt.images && apt.images.length > 0) {
        setGalleryView({ images: apt.images, imageIndex: 0 })
      }
    }

    const [detailAptId, setDetailAptId] = useState(null)
    const detailApt = apartments.find(a => a.id === detailAptId)

    if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div></div>

    if (apartments.length === 0) return <p className="text-center text-gray-400 py-12">{t('messages.noApartmentsAdded') || 'No apartments added yet'}</p>

    const detailIsArchived = detailApt && (detailApt.listingStatus === 'archived' || detailApt.listingStatus === 'rented')

    return (
      <>
        {detailApt && createPortal(
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[99999] p-4" onClick={() => setDetailAptId(null)}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="relative aspect-[16/9] overflow-hidden bg-gray-100 cursor-pointer" onClick={() => { if (detailApt.images?.length > 0) { setDetailAptId(null); setGalleryView({ images: detailApt.images, imageIndex: 0 }) } }}>
               <button onClick={(e) => { e.stopPropagation(); setDetailAptId(null); }} className="absolute top-2 end-2 w-7 h-7 z-50 flex items-center justify-center bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors">
                  <X size={14} />
                </button>
              
                <img src={detailApt.images?.[0]} alt={detailApt.title} className="w-full h-full object-cover" />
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
               
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-gray-900 flex-1 min-w-0">{detailApt.title}</h3>
                  <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight flex-shrink-0 whitespace-nowrap" style={{ color: getTypeColor(detailApt.type), backgroundColor: hexToRgba(getTypeColor(detailApt.type), 0.08), borderColor: hexToRgba(getTypeColor(detailApt.type), 0.25) }}>{t(`property.${detailApt.type?.toLowerCase()}`) || detailApt.type}</span>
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
                {detailApt.ownerName && (
                  <div className="bg-gradient-to-r from-slate-50 to-blue-50/40 rounded-xl border border-gray-100 p-3 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Users size={16} className="text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-gray-900 truncate">{detailApt.ownerName}</p>
                      {detailApt.ownerPhone && (
                        <a href={`tel:${detailApt.ownerPhone}`} className="text-xs text-primary font-medium flex items-center gap-1 mt-0.5 hover:underline">
                          <Phone size={11} /> {detailApt.ownerPhone}
                        </a>
                      )}
                    </div>
                  </div>
                )}
                {user?.role !== 'super_admin' && !detailIsArchived && (
                  <div className="flex items-center gap-2 pt-1">
                    <button onClick={() => { setDetailAptId(null); const u = detailApt.status === 'Rent' ? `/listings/rent/${detailApt.id}` : `/listings/sale/${detailApt.id}`; setPendingContractUrl(u); setShowContractOwnerModal(true) }}
                      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-white text-sm font-semibold transition-colors ${detailApt.status === 'Rent' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-500 hover:bg-emerald-600'}`}>
                      {detailApt.status === 'Rent' ? <Home size={15} /> : <ShoppingBag size={15} />}
                      {detailApt.status === 'Rent' ? t('property.rentContract') : t('property.saleContract')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {apartments.map((apt) => {
            const isArchived = apt.listingStatus === 'archived' || apt.listingStatus === 'rented'
            return (
              <div key={apt.id} className={`bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md border transition-all duration-200 flex flex-col ${isArchived ? 'border-red-100' : 'border-gray-100/80'}`}>
                <div className="relative aspect-[16/10] overflow-hidden bg-gray-100 cursor-pointer" onClick={() => handleApartmentImageClick(apt)}>
                  {apt.images?.[0] ? (
                    <img src={apt.images[0]} alt={apt.title} className="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><Building size={24} className="text-gray-200" /></div>
                  )}
                  <div className="absolute top-2 start-2 end-2 flex justify-between items-start">
                    <div className="flex flex-col gap-1">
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
                        className={`w-7 h-7 flex items-center justify-center rounded-full transition-all ${isFavorite(apt.id, user?.id) ? 'bg-red-500 text-white' : 'bg-white/90 text-gray-500 hover:bg-white hover:text-red-500'}`}
                      >
                        <Heart size={14} className={isFavorite(apt.id, user?.id) ? 'fill-current' : ''} />
                      </button>
                    )}
                  </div>
                </div>
                <div className="px-3 pt-2.5 pb-3 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="text-sm font-semibold text-gray-900 line-clamp-1 flex-1 min-w-0">{apt.title}</h3>
                    <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight flex-shrink-0 whitespace-nowrap" style={{ color: getTypeColor(apt.type), backgroundColor: hexToRgba(getTypeColor(apt.type), 0.08), borderColor: hexToRgba(getTypeColor(apt.type), 0.25) }}>{t(`property.${apt.type?.toLowerCase()}`) || apt.type}</span>
                  </div>
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className="text-base font-bold text-gray-900">${apt.price?.toLocaleString()}</span>
                    {apt.status === 'Rent' && <span className="text-[10px] text-gray-400">{t('property.perMonth')}</span>}
                  </div>
                  {apt.ownerName && (
                    <div className="flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5 mb-2 w-fit max-w-full">
                      <Users size={10} className="text-gray-400 flex-shrink-0" />
                      <span className="truncate font-medium">{apt.ownerName}</span>
                    </div>
                  )}
                  <div className="mt-auto flex items-center justify-end gap-1">
                    <button onClick={() => setDetailAptId(apt.id)} className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-100 rounded-lg transition-all" title={t('actions.viewDetails') || 'Details'}>
                      <Eye size={13} />
                    </button>
                    {user?.role !== 'super_admin' && !isArchived && (
                      <>
                        <button onClick={() => { setShowApartmentsModal(false); handleEditClick(apt) }} className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all" title={t('actions.edit')}><Edit size={13} /></button>
                        <button onClick={() => handleApartmentDelete(apt.id)} className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all" title={t('actions.delete')}><Trash2 size={13} /></button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </>
    )
  }
  const paginatedProperties = allItems // Content accumulated via infinite scroll

  const handleViewOnMap = (property) => {
    navigate(`/map?propertyId=${property.id}&adminId=${property.addedBy}`)
  }

  const handleOpenImageGallery = (propertyId, imageIndex = 0) => {
    const property = filteredProperties.find(p => p.id === propertyId)
      || storeProperties.find(p => p.id === propertyId)
    const images = property?.images || [property?.image]
    setGalleryView({ images, imageIndex, propertyId })
  }

  const handlePreviousImage = () => {
    if (!galleryView) return
    let images = []
    if (galleryView.images) {
      images = galleryView.images
    } else {
      const property = properties.find(p => p.id === galleryView.propertyId)
      if (!property) return
      images = property.images || [property.image]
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
      const property = properties.find(p => p.id === galleryView.propertyId)
      if (!property) return
      images = property.images || [property.image]
    }
    if (images.length === 0) return
    const newIndex = (galleryView.imageIndex + 1) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const closeGallery = () => {
    setGalleryView(null)
  }

  const handleEditClick = (property) => {
    if (user?.role === 'super_admin') return
    if (property.addedBy !== user?.id) {
      alert(t('errors.notAllowedEdit'))
      return
    }

    setEditProperty({ ...property })
    setEditImages(property.images ? property.images.map(url => ({ url, file: null })) : [])
    setEditImageError('')
    setSelectedEditOwner(property.owner_id ? { id: property.owner_id, name: property.ownerName, phone: property.ownerPhone } : null)
    setShowEditModal(true)
  }

  const handleEditImageSelect = (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return

    const maxImages = 25
    const totalImages = editImages.length + files.length
    if (totalImages > maxImages) {
      setEditImageError(t('errors.maxImagesExceeded'))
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
    } catch (error) {
      alert(t('errors.failedSaveListing') + ': ' + error.message)
    }
  }

  const handleDeleteProperty = (propertyId) => {
    // For buildings with no active apartments but archived ones: just hide from view (no DB delete)
    const prop = allItems.find(p => p.id === propertyId)
    if (prop?.type === 'Building' && prop.activeApartmentCount === 0 && prop.archivedApartmentCount > 0) {
      setHiddenBuildingIds(prev => new Set([...prev, propertyId]))
      setAllItems(prev => prev.filter(p => p.id !== propertyId))
      return
    }
    setDeletePropertyId(propertyId)
    setShowDeleteModal(true)
  }

  const confirmDelete = async () => {
    if (!deletePropertyId) return
    setIsDeleting(true)
    try {
      await deleteProperty(deletePropertyId)
      usePropertyStore.getState().triggerListingsRefresh()
    } catch (error) {
      alert(t('errors.failedDeleteListing') + ': ' + error.message)
    } finally {
      setIsDeleting(false)
      setShowDeleteModal(false)
      setDeletePropertyId(null)
    }
  }

  const closeDeleteModal = () => {
    setShowDeleteModal(false)
    setDeletePropertyId(null)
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

  const handleSaleClick = (property) => {
    const contractUrl = property.status === 'Rent'
      ? `/listings/rent/${property.id}`
      : `/listings/sale/${property.id}`
    setPendingContractUrl(contractUrl)
    setShowContractOwnerModal(true)
  }

  const goToContractWithOwner = (ownerId) => {
    if (!ownerId || !pendingContractUrl) return
    const separator = pendingContractUrl.includes('?') ? '&' : '?'
    navigate(`${pendingContractUrl}${separator}owner_id=${ownerId}`)
    setPendingContractUrl('')
  }

  const handleArchiveDirectClick = (property) => {
    setArchivePropertyId(property.id)
    setShowArchiveModal(true)
  }

  const handleArchiveSubmit = async () => {
    if (archivePropertyId && archiveData.ownerName && archiveData.ownerPhone && archiveData.soldPrice) {
      await archiveProperty(archivePropertyId, archiveData.ownerName, archiveData.ownerPhone, parseFloat(archiveData.soldPrice))
      setShowArchiveModal(false)
      setArchivePropertyId(null)
      setArchiveData({ ownerName: '', ownerPhone: '', soldPrice: '' })
      usePropertyStore.getState().triggerListingsRefresh()
    }
  }

  const closeArchiveModal = () => {
    setShowArchiveModal(false)
    setArchivePropertyId(null)
    setArchiveData({ ownerName: '', ownerPhone: '', soldPrice: '' })
  }

  // Shared prop bundle for PropertyCard/PropertyListItem
  const isSuperAdmin = user?.role === 'super_admin'
  const cardProps = {
    user,
    isFavorite,
    onToggleFavorite: (propertyId) => toggleFavorite(propertyId, user?.id),
    onOpenGallery: handleOpenImageGallery,
    onViewOnMap: handleViewOnMap,
    onEdit: isSuperAdmin ? null : handleEditClick,
    onDelete: isSuperAdmin ? null : handleDeleteProperty,
    onContract: isSuperAdmin ? null : handleSaleClick,
    onArchive: isSuperAdmin ? null : handleArchiveDirectClick,
    onShowApartments: (property) => {
      setSelectedBuilding(property);
      setApartmentCount(property.activeApartmentCount || 0);
      setShowApartmentsModal(true);
    },
    getCardImageIndex,
    nextCardImage,
    prevCardImage,
    adminMap,
    t,
    can,
    isRtl,
  }

  const activeFiltersCount = [filters.type, filters.status, filters.priceRange].filter(f => f !== 'all').length

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-3">
          {/* Super Admin Breadcrumb */}
          {user?.role === 'super_admin' && (
            <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
              <span className="text-primary font-medium">{t('listings.globalView')}</span>
              <span>Â·</span>
              <button
                onClick={() => navigate('/super-admin/admins')}
                className="text-primary hover:underline flex items-center gap-1"
              >
                <Users size={14} />
                {t('admin.adminManagement')}
              </button>
            </div>
          )}

          {/* Title Row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
              <h1 className="text-xl font-bold text-gray-900">{t('listings.title')}</h1>
              <p className="text-sm text-gray-500">
                {filteredProperties.length === 1
                  ? t('listings.singlePropertyCount')
                  : t('listings.countSummary', { count: filteredProperties.length })}
                {filteredProperties.length !== properties.length && ` ${t('pagination.of')} ${properties.length}`}
              </p>
            </div>

            <div className="flex items-center gap-2">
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
                  className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white text-primary shadow-sm ring-1 ring-gray-200' : 'text-gray-400 hover:text-gray-600'}`}
                  title={t('tooltips.listView')}
                >
                  <List size={18} />
                </button>
              </div>

              {/* Add Button - Visible on larger sm and up */}
              {user?.role === 'admin' && (
                <button
                  onClick={() => navigate('/map')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-white text-[11px] font-black uppercase tracking-widest rounded-xl hover:bg-primary-600 transition-all shadow-lg shadow-primary/20 active:scale-95 whitespace-nowrap"
                >
                  <Plus size={18} />
                  <span>{t('actions.addProperty')}</span>
                </button>
              )}
            </div>

          <div className="mt-5 pt-5 border-t border-gray-100">
            <div className="flex flex-col md:flex-row gap-3">
              {/* Search */}
              <div className="relative flex-1 group">
                <Search size={18} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" />
                <input
                  type="text"
                  placeholder={t('listings.searchPlaceholder')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full ps-11 pe-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none transition-all font-medium text-sm placeholder:text-gray-400"
                />
              </div>

              {/* Filter Toggle */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center justify-center gap-2.5 px-6 py-3 rounded-2xl border transition-all font-black text-[11px] uppercase tracking-widest shadow-sm ${showFilters || activeFiltersCount > 0
                  ? 'bg-primary text-white border-primary shadow-primary/20'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
              >
                <SlidersHorizontal size={18} className={showFilters ? 'animate-spin-once' : ''} />
                <span>{t('listings.filters')}</span>
                {activeFiltersCount > 0 && (
                  <span className={`w-5 h-5 flex items-center justify-center text-[10px] rounded-full ring-2 ring-white/20 ${showFilters ? 'bg-white text-primary' : 'bg-primary text-white'}`}>
                    {activeFiltersCount}
                  </span>
                )}
              </button>
            </div>

            {/* Filter Options Panel */}
            {showFilters && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-5 p-5 bg-gray-50/50 rounded-2xl border border-gray-100 animate-in slide-in-from-top-2 duration-300">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ps-1">{t('listings.typeFilter')}</label>
                  <TypeSelect
                    value={filters.type === 'all' ? '' : filters.type}
                    onChange={(name) => setFilters({ ...filters, type: name || 'all' })}
                    showAll
                    allLabel={t('listings.allTypes') || 'All Types'}
                    excludeSubunits
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none text-sm font-bold shadow-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ps-1">{t('listings.statusFilter')}</label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none text-sm font-bold shadow-sm"
                  >
                    <option value="all">{t('listings.allStatus')}</option>
                    <option value="Sale">{t('property.forSale')}</option>
                    <option value="Rent">{t('property.forRent')}</option>
                  </select>
                </div>

                <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ps-1">{t('listings.priceFilter')}</label>
                  <select
                    value={filters.priceRange}
                    onChange={(e) => setFilters({ ...filters, priceRange: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none text-sm font-bold shadow-sm"
                  >
                    <option value="all">{t('listings.allPrices')}</option>
                    <option value="under-100k">{t('listings.under100k')}</option>
                    <option value="100k-300k">{t('listings.100k300k')}</option>
                    <option value="300k-500k">{t('listings.300k500k')}</option>
                    <option value="over-500k">{t('listings.over500k')}</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-4">
        {filteredProperties.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
            <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl border border-gray-100">
              <Building className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2 tracking-tight uppercase">
              {properties.length === 0 ? t('listings.noProperties') : t('pagination.noResults') || 'No listings match those criteria'}
            </h3>
            <p className="text-sm text-gray-500 mb-6 max-w-md mx-auto">
              {properties.length === 0
                ? t('dashboard.noProperties')
                : t('dashboard.tryAgain') || 'Try adjusting your search terms or clearing some filters to expand your search results.'
              }
            </p>
            {properties.length === 0 && user?.role === 'admin' && (
              <button
                onClick={() => navigate('/map')}
                className="inline-flex items-center gap-3 px-8 py-3.5 bg-primary text-white text-xs font-black uppercase tracking-widest rounded-2xl hover:bg-primary-600 transition-all shadow-xl shadow-primary/20 active:scale-95"
              >
                <Plus size={20} />
                {t('actions.addProperty')}
              </button>
            )}
          </div>
        ) : (
          <div className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6 sm:gap-8'
              : 'flex flex-col gap-6 max-w-5xl mx-auto'
          }>
            {paginatedProperties.map(property => (
              viewMode === 'grid' ? (
                <div key={property.id} className="animate-in fade-in slide-in-from-bottom-3 duration-500 h-full">
                  <PropertyCard property={property} {...cardProps} />
                </div>
              ) : (
                <div key={property.id} className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                   <PropertyListItem property={property} {...cardProps} />
                </div>
              )
            ))}
          </div>
        )}

        {/* Infinite Scroll Sentinel */}
        <InfiniteScrollSentinel
          sentinelRef={sentinelRef}
          isLoading={isFetching}
          hasMore={hasMore}
          total={totalItems}
          loadedCount={allItems.length}
        />
      </div>

      {/* Edit Modal */}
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

                {typeAllows(editProperty.type, 'price') && editProperty.type?.toLowerCase() !== 'building' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('property.price')} {editProperty.type?.toLowerCase() !== 'land' ? '($) *' : '*'}
                    </label>
                    <input type="number" min="0" required className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.price} onChange={(e) => setEditProperty({ ...editProperty, price: e.target.value })} />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.area')} *</label>
                  <input type="number" min="0" required className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.area} onChange={(e) => setEditProperty({ ...editProperty, area: e.target.value })} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.city')}</label>
                  <input type="text" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.city || ''} onChange={(e) => setEditProperty({ ...editProperty, city: e.target.value })} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.type') || 'Type'} *</label>
                  <TypeSelect
                    value={editProperty.type || ''}
                    onChange={(name) => setEditProperty({ ...editProperty, type: name })}
                    required
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white"
                  />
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
                  <OwnerSearchSelect
                    value={selectedEditOwner}
                    onChange={(owner) => {
                      setSelectedEditOwner(owner)
                      setEditProperty(p => ({
                        ...p,
                        ownerName: owner?.name || p.ownerName || '',
                        ownerPhone: owner?.phone || p.ownerPhone || '',
                      }))
                    }}
                    t={t}
                    required
                  />
                </div>

                {(typeAllows(editProperty.type, 'bedrooms') || typeAllows(editProperty.type, 'bathrooms') || typeAllows(editProperty.type, 'rooms')) && (
                  <>
                    {typeAllows(editProperty.type, 'bedrooms') && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.bedrooms')}</label>
                      <input type="number" min="0" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.bedrooms || 0} onChange={(e) => setEditProperty({ ...editProperty, bedrooms: e.target.value })} />
                    </div>
                    )}

                    {typeAllows(editProperty.type, 'bathrooms') && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.bathrooms')}</label>
                      <input type="number" min="0" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.bathrooms || 0} onChange={(e) => setEditProperty({ ...editProperty, bathrooms: e.target.value })} />
                    </div>
                    )}

                    {typeAllows(editProperty.type, 'rooms') && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.rooms')}</label>
                      <input type="number" min="0" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.rooms || 0} onChange={(e) => setEditProperty({ ...editProperty, rooms: e.target.value })} />
                    </div>
                    )}
                  </>
                )}

                {typeAllows(editProperty.type, 'floors') && editProperty.type !== 'Land' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.floors')}</label>
                    <input type="number" min="0" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.floors || 0} onChange={(e) => setEditProperty({ ...editProperty, floors: e.target.value })} />
                  </div>
                )}

                {typeAllows(editProperty.type, 'year_built') && editProperty.type !== 'Land' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.yearBuilt')}</label>
                    <input type="number" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.yearBuilt || ''} onChange={(e) => setEditProperty({ ...editProperty, yearBuilt: e.target.value })} />
                  </div>
                )}

                {typeAllows(editProperty.type, 'facing') && (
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
                )}

                {typeAllows(editProperty.type, 'area_number') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.areaNumber')}</label>
                  <input type="text" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" value={editProperty.areaNumber || ''} onChange={(e) => setEditProperty({ ...editProperty, areaNumber: e.target.value })} />
                </div>
                )}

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
                      {t('actions.add')} {t('property.images')}
                    </button>
                    <span className="text-sm text-gray-500">{editImages.length}/{editProperty?.type?.toLowerCase() === 'building' ? 1 : 25} {t('property.images')}</span>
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

      {/* Image Gallery Modal */}
      {galleryView && (() => {
        let images = []
        if (galleryView.images) {
          images = galleryView.images
        } else {
          const property = properties.find(p => p.id === galleryView.propertyId)
          images = property?.images || [property?.image]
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
                  {apartmentCount !== null ? apartmentCount : selectedBuilding.activeApartmentCount} units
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

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[99999] p-4" onClick={closeDeleteModal}>
          <div className="bg-white rounded-2xl max-w-sm w-full mx-4 overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 size={28} className="text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">{t('modals.deleteListing')}</h3>
              <p className="text-sm text-gray-500 mb-6">
                {t('modals.deleteListingDesc')}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={closeDeleteModal}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-semibold"
                >
                  {t('actions.cancel')}
                </button>
                <button
                  onClick={confirmDelete}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:opacity-60 transition-colors font-semibold flex items-center justify-center gap-2"
                >
                  {isDeleting ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                      {t('status.deleting')}
                    </>
                  ) : (
                    <>
                      <Trash2 size={16} />
                      {t('actions.delete')}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Archive Property Modal */}
      {showArchiveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl max-w-md w-full mx-4 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-text">{t('actions.archiveProperty')}</h2>
                <button onClick={closeArchiveModal} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                  <X size={20} />
                </button>
              </div>

              <p className="text-gray-600 mb-4">{t('archive.archiveInstructions')}</p>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-text mb-2">{t('archive.newOwnerNameLabel')}</label>
                  <input
                    type="text"
                    value={archiveData.ownerName}
                    onChange={(e) => setArchiveData({ ...archiveData, ownerName: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder={t('placeholders.ownerName')}
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-2">{t('archive.newOwnerPhoneLabel')}</label>
                  <input
                    type="tel"
                    value={archiveData.ownerPhone}
                    onChange={(e) => setArchiveData({ ...archiveData, ownerPhone: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder={t('placeholders.phone')}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-2">{t('archive.finalSoldPriceLabel')}</label>
                  <input
                    type="number"
                    value={archiveData.soldPrice}
                    onChange={(e) => setArchiveData({ ...archiveData, soldPrice: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder={t('placeholders.price')}
                  />
                </div>
              </div>

              <div className="flex space-x-3">
                <button onClick={closeArchiveModal} className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
                  {t('actions.cancel')}
                </button>
                <button
                  onClick={handleArchiveSubmit}
                  disabled={!archiveData.ownerName || !archiveData.ownerPhone || !archiveData.soldPrice}
                  className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
                >
                  <Archive size={16} />
                  <span>{t('actions.archiveProperty')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
