import { useEffect, useState, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { usePropertyStore, useLanguageStore, useAdminStore } from '../lib/data'
import InfiniteScrollSentinel from '../components/InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'
import OwnerSelectionModal from '../components/OwnerSelectionModal'
import PropertyCard from '../components/PropertyCard'
import PropertyListItem from '../components/PropertyListItem'
import {
  Building,
  MapPin,
  Search,
  LayoutGrid,
  List,
  Eye,
  Edit,
  Trash2,  Plus,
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
  AlertCircle,
  Home,
  Archive,
  Phone
} from 'lucide-react'

export default function FavoritesPage() {
  const navigate = useNavigate()
  const { user, can } = useAuthStore()
  const { t, dir } = useLanguageStore()
  const isRtl = dir === 'rtl'
  const isSuperAdmin = user?.role === 'super_admin'
  const { getProperties, deleteProperty, toggleFavorite, isFavorite, archiveProperty, updateProperty, fetchProperties, fetchAllProperties, loadFavorites } = usePropertyStore()
  const { admins, fetchAdmins } = useAdminStore()
  // Subscribe to favorites so the page re-renders immediately when a heart is toggled
  const _storeFavs = usePropertyStore(s => s.favorites)

  const [properties, setProperties] = useState([])
  const [filteredProperties, setFilteredProperties] = useState([])
  const [favoriteProperties, setFavoriteProperties] = useState([])
  const [viewMode, setViewMode] = useState('grid')
  const [typeFilter, setTypeFilter] = useState('all') // 'all', 'sold', 'rent'
  const [searchTerm, setSearchTerm] = useState('')
  const [galleryView, setGalleryView] = useState(null) // {propertyId, imageIndex} or {images, imageIndex}
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [showArchiveModal, setShowArchiveModal] = useState(false)
  const [showApartmentsModal, setShowApartmentsModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletePropertyId, setDeletePropertyId] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [detailAptId, setDetailAptId] = useState(null)
  const [archivePropertyId, setArchivePropertyId] = useState(null)
  const [archiveData, setArchiveData] = useState({ ownerName: '', ownerPhone: '', soldPrice: '' })
  const [currentPage, setCurrentPage] = useState(1)
  const [visibleCount, setVisibleCount] = useState(12)
  const [showContractOwnerModal, setShowContractOwnerModal] = useState(false)
  const [pendingContractUrl, setPendingContractUrl] = useState('')
  const [selectedContractOwner, setSelectedContractOwner] = useState(null)
  const [adminFavGroups, setAdminFavGroups] = useState([]) // super_admin only: [{admin, favorites:[]}] — raw unfiltered
  const [filteredAdminFavGroups, setFilteredAdminFavGroups] = useState([]) // filtered version for rendering
  const itemsPerPage = 12

  // Helper: compute favorites list from properties (uses isFavorite store check)
  const computeFavorites = (userProperties) => {
    // 1) Non-building listings directly favorited
    const directFavorites = userProperties
      .filter(prop => prop.type !== 'Building' && isFavorite(prop.id, user.id))

    // 2) Buildings containing individually favorited apartments
    //    → show building card with ONLY the favorited apartments
    const buildingsWithFavApts = []
    userProperties.forEach(prop => {
      if (prop.type !== 'Building' || !prop.apartmentListings?.length) return
      const favActiveApts = prop.apartmentListings.filter(apt =>
        isFavorite(apt.id, user.id) &&
        apt.listingStatus !== 'archived' &&
        apt.listingStatus !== 'rented'
      )
      if (favActiveApts.length === 0) return
      const totalActive = prop.apartmentListings.filter(a => a.listingStatus !== 'archived' && a.listingStatus !== 'rented').length
      buildingsWithFavApts.push({
        ...prop,
        apartmentListings: favActiveApts,
        apartment_listings_count: favActiveApts.length,
        activeApartmentCount: favActiveApts.length,
        archivedApartmentCount: prop.apartmentListings.filter(a => a.listingStatus === 'archived' || a.listingStatus === 'rented').length,
        _favoriteMode: 'partial',
        _totalActiveListings: totalActive,
      })
    })

    return [...directFavorites, ...buildingsWithFavApts]
      .sort((a, b) => new Date(b.createdAt || b.created_at || 0) - new Date(a.createdAt || a.created_at || 0))
  }

  // Helper for super_admin: compute favorites using an explicit favIds array (per-admin)
  const computeFavoritesForAdmin = (adminProps, favIds) => {
    const idSet = new Set(favIds.map(Number))
    const directFavorites = adminProps.filter(p => p.type !== 'Building' && idSet.has(p.id))
    const buildingsWithFavApts = []
    adminProps.forEach(prop => {
      if (prop.type !== 'Building' || !prop.apartmentListings?.length) return
      const favActiveApts = prop.apartmentListings.filter(apt =>
        idSet.has(apt.id) &&
        apt.listingStatus !== 'archived' &&
        apt.listingStatus !== 'rented'
      )
      if (favActiveApts.length === 0) return
      const totalActive = prop.apartmentListings.filter(a => a.listingStatus !== 'archived' && a.listingStatus !== 'rented').length
      buildingsWithFavApts.push({
        ...prop,
        apartmentListings: favActiveApts,
        apartment_listings_count: favActiveApts.length,
        activeApartmentCount: favActiveApts.length,
        archivedApartmentCount: prop.apartmentListings.filter(a => a.listingStatus === 'archived' || a.listingStatus === 'rented').length,
        _favoriteMode: 'partial',
        _totalActiveListings: totalActive,
      })
    })
    return [...directFavorites, ...buildingsWithFavApts]
      .sort((a, b) => new Date(b.createdAt || b.created_at || 0) - new Date(a.createdAt || a.created_at || 0))
  }

  useEffect(() => {
    if (!user) return

    if (isSuperAdmin) {
      // Super admin: load all admins + all properties + all favorites
      Promise.all([
        loadFavorites(user.id, 'super_admin'),
        fetchAllProperties(),
        fetchAdmins(),
      ]).then(() => {
        const { favorites: favStore, getProperties: getProps } = usePropertyStore.getState()
        const { admins: allAdmins } = useAdminStore.getState()
        const allProps = getProps(user)
        setProperties(allProps)

        // Build per-admin groups
        const groups = allAdmins
          .filter(a => a.role !== 'super_admin')
          .map(admin => {
            const adminFavIds = favStore[admin.id] || []
            if (adminFavIds.length === 0) return null
            const adminProps = allProps.filter(p => String(p.addedBy) === String(admin.id))
            const favProps = computeFavoritesForAdmin(adminProps, adminFavIds)
            if (favProps.length === 0) return null
            return { admin, favorites: favProps }
          })
          .filter(Boolean)

        setAdminFavGroups(groups)
        setFilteredAdminFavGroups(groups)
        // Flatten for counts / search
        const allFavs = groups.flatMap(g => g.favorites)
        setFavoriteProperties(allFavs)
        setFilteredProperties(allFavs)
      })
    } else {
      // Regular admin
      loadFavorites(user.id).then(() => {
        fetchProperties().then(() => {
          const userProperties = getProperties(user)
          setProperties(userProperties)
          const allFavorites = computeFavorites(userProperties)
          setFavoriteProperties(allFavorites)
          setFilteredProperties(allFavorites)
        })
      })
    }
  }, [user])

  // Search and Type Filter for favorites
  useEffect(() => {
    const typeMap = { sold: 'Sale', rent: 'Rent' }

    const filterList = (list) => {
      let filtered = list
      if (typeFilter !== 'all') {
        filtered = filtered.filter(p => {
          if (p.status === typeMap[typeFilter]) return true
          if (p.type === 'Building' && p.apartmentListings?.length) {
            return p.apartmentListings.some(apt => apt.status === typeMap[typeFilter])
          }
          return false
        })
      }
      if (searchTerm) {
        const q = searchTerm.toLowerCase()
        filtered = filtered.filter(p =>
          (p.title || '').toLowerCase().includes(q) ||
          (p.ownerName || '').toLowerCase().includes(q) ||
          (p.type || '').toLowerCase().includes(q)
        )
      }
      return filtered
    }

    if (isSuperAdmin) {
      // Re-filter each admin group using raw groups (not the filtered state)
      const filteredGroups = adminFavGroups
        .map(g => ({ ...g, favorites: filterList(g.favorites) }))
        .filter(g => g.favorites.length > 0)
      setFilteredAdminFavGroups(filteredGroups)
      setFilteredProperties(filteredGroups.flatMap(g => g.favorites))
    } else {
      setFilteredProperties(filterList(favoriteProperties))
    }

    setVisibleCount(12)
  }, [searchTerm, typeFilter, favoriteProperties, adminFavGroups])

  const handleViewProperty = (property) => {
    navigate(`/map?propertyId=${property.id}`)
  }

  const handleDeleteProperty = (propertyId) => {
    setDeletePropertyId(propertyId)
    setShowDeleteModal(true)
  }

  const confirmDelete = async () => {
    if (!deletePropertyId) return
    setIsDeleting(true)
    try {
      await deleteProperty(deletePropertyId)
      const updatedFavorites = favoriteProperties.filter(p => p.id !== deletePropertyId)
      setFavoriteProperties(updatedFavorites)
      setFilteredProperties(updatedFavorites)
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

  const handleRemoveFavorite = (propertyId) => {
    // Super Admins are read-only and cannot modify favorites
    if (user?.role === 'super_admin') return
    toggleFavorite(propertyId, user?.id)
    // Recompute favorites after toggle (store updates synchronously via optimistic update)
    const updated = computeFavorites(properties)
    setFavoriteProperties(updated)
    setFilteredProperties(updated)
  }

  const handleEditClick = (property) => {
    if (user?.role === 'super_admin') return
    if (property.addedBy !== user?.id) {
      alert(t('errors.notAllowedEdit'))
      return
    }
    // Redirect to listings page with edit parameter
    navigate(`/listings?edit=${property.id}`)
  }

  const handleArchiveClick = (property) => {
    if (can('create_contracts')) {
      const contractUrl = property.status === 'Rent'
        ? `/listings/rent/${property.id}`
        : `/listings/sale/${property.id}`
      setPendingContractUrl(contractUrl)
      setShowContractOwnerModal(true)
    } else {
      // No contract access — open archive modal directly
      setArchivePropertyId(property.id)
      setShowArchiveModal(true)
    }
  }

  const goToContractWithOwner = (ownerId) => {
    if (!ownerId || !pendingContractUrl) return
    const separator = pendingContractUrl.includes('?') ? '&' : '?'
    navigate(`${pendingContractUrl}${separator}owner_id=${ownerId}`)
    setPendingContractUrl('')
  }

  const handleArchiveSubmit = () => {
    if (archivePropertyId && archiveData.ownerName && archiveData.ownerPhone && archiveData.soldPrice) {
      archiveProperty(archivePropertyId, archiveData.ownerName, archiveData.ownerPhone, parseFloat(archiveData.soldPrice))
      setShowArchiveModal(false)
      setArchivePropertyId(null)
      setArchiveData({ ownerName: '', ownerPhone: '', soldPrice: '' })
      const updatedFavorites = favoriteProperties.filter(p => p.id !== archivePropertyId)
      setFavoriteProperties(updatedFavorites)
      setFilteredProperties(updatedFavorites)
    }
  }

  const closeArchiveModal = () => {
    setShowArchiveModal(false)
    setArchivePropertyId(null)
    setArchiveData({ ownerName: '', ownerPhone: '', soldPrice: '' })
  }

  const handleOpenImageGallery = (propertyId, imageIndex = 0) => {
    setGalleryView({ propertyId, imageIndex })
  }

  const handlePreviousImage = () => {
    if (!galleryView) return
    let images
    if (galleryView.images) {
      images = galleryView.images
    } else {
      const property = properties.find(p => p.id === galleryView.propertyId)
      if (!property) return
      images = property.images || [property.image]
    }
    const newIndex = (galleryView.imageIndex - 1 + images.length) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const handleNextImage = () => {
    if (!galleryView) return
    let images
    if (galleryView.images) {
      images = galleryView.images
    } else {
      const property = properties.find(p => p.id === galleryView.propertyId)
      if (!property) return
      images = property.images || [property.image]
    }
    const newIndex = (galleryView.imageIndex + 1) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const closeGallery = () => {
    setGalleryView(null)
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

  // Shared prop bundle for PropertyCard/PropertyListItem
  // Infinite scroll for client-side data
  const visibleItems = filteredProperties.slice(0, visibleCount)
  const hasMore = visibleCount < filteredProperties.length
  const fetchMore = useCallback(() => {
    setVisibleCount(prev => Math.min(prev + itemsPerPage, filteredProperties.length))
  }, [filteredProperties.length, itemsPerPage])
  const { sentinelRef } = useInfiniteScroll({ fetchMore, hasMore, isLoading: false })
  const cardProps = {
    user,
    isFavorite,
    onToggleFavorite: (propertyId) => handleRemoveFavorite(propertyId),
    onOpenGallery: handleOpenImageGallery,
    onViewOnMap: handleViewProperty,
    onEdit: isSuperAdmin ? null : handleEditClick,
    onDelete: isSuperAdmin ? null : handleDeleteProperty,
    onContract: isSuperAdmin ? null : handleArchiveClick,
    onArchive: isSuperAdmin ? null : (property) => {
      setArchivePropertyId(property.id)
      setShowArchiveModal(true)
    },
    onShowApartments: (property) => {
      setSelectedBuilding(property);
      setShowApartmentsModal(true);
    },
    getCardImageIndex,
    nextCardImage,
    prevCardImage,
    t,
    can,
    isRtl,
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-3">
          {/* Title Row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-red-50 rounded-xl">
                <Heart className="h-6 w-6 text-red-500 fill-red-500" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{t('favorites.title')}</h1>
                <p className="text-sm text-gray-500">
                  {favoriteProperties.length === 1
                    ? t('listings.singlePropertyCount')
                    : t('listings.countSummary', { count: favoriteProperties.length })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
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
          </div>

          {/* Search */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={18} className={`absolute ${isRtl ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-gray-400`} />
              <input
                type="text"
                placeholder={t('favorites.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full ${isRtl ? 'pr-10 pl-4' : 'pl-10 pr-4'} py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-colors`}
              />
            </div>
            {/* Filter */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl flex-shrink-0">
              {[
                { value: 'all', label: t('archive.filterAll'), cls: 'bg-white text-gray-700' },
                { value: 'sold', label: `🏷️ ${t('archive.filterSold')}`, cls: 'bg-emerald-500 text-white' },
                { value: 'rent', label: `🏠 ${t('archive.filterRent')}`, cls: 'bg-blue-500 text-white' },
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

      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-4">
        {favoriteProperties.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Heart className="h-8 w-8 text-gray-300" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">{t('favorites.emptyHeading')}</h2>
            <p className="text-sm text-gray-500 mb-6 max-w-sm mx-auto">
              {t('favorites.emptyDescription')}
            </p>
            <button
              onClick={() => navigate('/listings')}
              className="px-6 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 transition-all shadow-lg shadow-primary/20 font-bold text-sm"
            >
              {t('actions.browseListings')}
            </button>
          </div>
        ) : (
          <div className="space-y-6">

            {/* ── Super Admin: grouped by admin ── */}
            {isSuperAdmin ? (
              filteredAdminFavGroups.map(({ admin, favorites }) => (
                <div key={admin.id} className="space-y-3">
                  {/* Admin header */}
                  <div className="flex items-center gap-3 px-1">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-sm flex-shrink-0">
                      {(admin.officeName || admin.fullName || admin.email || '?')[0].toUpperCase()}
                    </div>
                    <div>
                      <h2 className="font-semibold text-gray-800 text-sm">{admin.officeName || admin.fullName || admin.email}</h2>
                      <p className="text-xs text-gray-400">{favorites.length} {t('navigation.favorites')}</p>
                    </div>
                    <div className="flex-1 h-px bg-gray-200 mx-2" />
                  </div>

                  {/* Listings for this admin */}
                  {viewMode === 'grid' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-4">
                      {favorites.map(property => (
                        <div key={property.id} className="relative animate-in fade-in slide-in-from-bottom-3 duration-500 h-full">
                          {property._favoriteMode && (
                            <div className="absolute top-2 start-2 z-10 flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold shadow pointer-events-none bg-amber-500 text-white">
                              <Heart size={8} className="fill-current" />
                              {`${property.apartmentListings?.length || 0}/${property._totalActiveListings || 0} ${t('favorites.partial') || 'Selected'}`}
                            </div>
                          )}
                          <PropertyCard property={property} {...cardProps} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {favorites.map(property => (
                        <div key={property.id} className="relative animate-in fade-in slide-in-from-bottom-2 duration-500">
                          {property._favoriteMode && (
                            <div className="absolute top-3 start-3 z-10 flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold shadow pointer-events-none bg-amber-500 text-white">
                              <Heart size={8} className="fill-current" />
                              {`${property.apartmentListings?.length || 0}/${property._totalActiveListings || 0} ${t('favorites.partial') || 'Selected'}`}
                            </div>
                          )}
                          <PropertyListItem property={property} {...cardProps} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <>
            {/* Grid View */}
            {viewMode === 'grid' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-4">
                {visibleItems.map(property => (
                    <div key={property.id} className="relative animate-in fade-in slide-in-from-bottom-3 duration-500 h-full">
                      {property._favoriteMode && (
                        <div className="absolute top-2 start-2 z-10 flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold shadow pointer-events-none bg-amber-500 text-white">
                          <Heart size={8} className="fill-current" />
                          {`${property.apartmentListings?.length || 0}/${property._totalActiveListings || 0} ${t('favorites.partial') || 'Selected'}`}
                        </div>
                      )}
                      <PropertyCard property={property} {...cardProps} />
                    </div>
                ))}
              </div>
            )}

            {/* List View */}
            {viewMode === 'list' && (
              <div className="space-y-4">
                {visibleItems.map(property => (
                    <div key={property.id} className="relative animate-in fade-in slide-in-from-bottom-2 duration-500">
                      {property._favoriteMode && (
                        <div className="absolute top-3 start-3 z-10 flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold shadow pointer-events-none bg-amber-500 text-white">
                          <Heart size={8} className="fill-current" />
                          {`${property.apartmentListings?.length || 0}/${property._totalActiveListings || 0} ${t('favorites.partial') || 'Selected'}`}
                        </div>
                      )}
                      <PropertyListItem property={property} {...cardProps} />
                    </div>
                ))}
              </div>
            )}

            {/* Infinite Scroll Sentinel */}
            <InfiniteScrollSentinel
              sentinelRef={sentinelRef}
              isLoading={false}
              hasMore={hasMore}
              total={filteredProperties.length}
              loadedCount={visibleItems.length}
            />
              </>
            )}
          </div>
        )}

        {/* Archive Modal */}
        {showArchiveModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">{t('contracts.title')}</h3>
                <button
                  onClick={closeArchiveModal}
                  className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X size={20} className="text-gray-500" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('property.owner')}:
                  </label>
                  <input
                    type="text"
                    value={archiveData.ownerName}
                    onChange={(e) => setArchiveData({ ...archiveData, ownerName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={t('placeholders.enterOwnerName')}
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('property.phone')}:
                  </label>
                  <input
                    type="tel"
                    value={archiveData.ownerPhone}
                    onChange={(e) => setArchiveData({ ...archiveData, ownerPhone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={t('placeholders.enterOwnerPhone')}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('contracts.salePrice')}:
                  </label>
                  <input
                    type="number"
                    value={archiveData.soldPrice}
                    onChange={(e) => setArchiveData({ ...archiveData, soldPrice: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={t('placeholders.enterSalePrice')}
                  />
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={closeArchiveModal}
                    className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    {t('actions.cancel')}
                  </button>
                  <button
                    onClick={handleArchiveSubmit}
                    className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition-colors"
                  >
                    {t('navigation.archive')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[99999] p-4" onClick={closeDeleteModal}>
            <div className="bg-white rounded-2xl max-w-sm w-full mx-4 overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="p-6 text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Trash2 size={28} className="text-red-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{t('actions.delete')}</h3>
                <p className="text-sm text-gray-500 mb-6">
                  {t('modals.confirmDelete')}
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
                        {t('status.loading')}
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

        {/* Image Gallery Modal */}
        {galleryView && (() => {
          let images, currentImage
          if (galleryView.images) {
            images = galleryView.images
            currentImage = images[galleryView.imageIndex]
          } else {
            const property = properties.find(p => p.id === galleryView.propertyId)
            if (!property) return null
            images = property.images || [property.image]
            currentImage = images[galleryView.imageIndex]
          }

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
                    <ChevronLeft size={28} className={isRtl ? 'rotate-180' : ''} />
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
                      handleNextImage()
                    }}
                    className={`absolute ${isRtl ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 p-3 bg-white/20 hover:bg-white/40 text-white rounded-full transition-colors touch-manipulation z-40`}
                  >
                    <ChevronRight size={28} className={isRtl ? 'rotate-180' : ''} />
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
        })()}

        {/* Apartments Modal */}
        {showApartmentsModal && selectedBuilding && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4" onClick={() => setShowApartmentsModal(false)}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[85vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <div className="sticky top-0 bg-white border-b px-5 py-3 flex items-center justify-between z-10 shrink-0">
                <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <Building size={20} className="text-blue-600" />
                  {selectedBuilding.title}
                  <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-0.5 rounded-lg">
                    {(selectedBuilding.apartmentListings || []).length} {t('map.unit')}
                  </span>
                </h2>
                <button onClick={() => setShowApartmentsModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 overflow-y-auto">
                {(selectedBuilding.apartmentListings || []).length === 0 ? (
                  <p className="text-center text-gray-400 py-8">{t('messages.noApartmentsAdded')}</p>
                ) : (
                  <>
                    {detailAptId && (() => {
                      const detailApt = (selectedBuilding.apartmentListings || []).find(a => a.id === detailAptId)
                      if (!detailApt) return null
                      const detailIsArchived = detailApt.listingStatus === 'archived' || detailApt.listingStatus === 'rented'
                      return createPortal(
                        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[999999] p-4" onClick={() => setDetailAptId(null)}>
                          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" onClick={e => e.stopPropagation()}>
                            <div className="relative aspect-[16/9] overflow-hidden bg-gray-100 cursor-pointer" onClick={() => { if (detailApt.images?.length > 0) { setDetailAptId(null); setShowApartmentsModal(false); setGalleryView({ images: detailApt.images, imageIndex: 0 }) } }}>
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
                              <h3 className="text-base font-bold text-gray-900">{detailApt.title}</h3>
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
                              {user?.role !== 'super_admin' && (
                                <div className="flex items-center gap-2 pt-1">
                                  <button onClick={() => { setDetailAptId(null); setShowApartmentsModal(false); navigate(`/map?propertyId=${detailApt.id}&adminId=${detailApt.addedBy}`) }} className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-100 rounded-xl transition-all" title={t('tooltips.viewOnMap')}><MapPin size={15} /></button>
                                  {!detailIsArchived && (
                                    <>
                                      <button onClick={() => { setDetailAptId(null); setShowApartmentsModal(false); navigate(`/listings?edit=${detailApt.id}`) }} className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition-all" title={t('tooltips.edit')}><Edit size={15} /></button>
                                      <button onClick={() => { setDetailAptId(null); setShowApartmentsModal(false); handleDeleteProperty(detailApt.id) }} className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all" title={t('tooltips.delete')}><Trash2 size={15} /></button>
                                      <button onClick={() => { setDetailAptId(null); setShowApartmentsModal(false); const u = detailApt.status === 'Rent' ? `/listings/rent/${detailApt.id}` : `/listings/sale/${detailApt.id}`; setPendingContractUrl(u); setShowContractOwnerModal(true) }}
                                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-white text-sm font-semibold transition-colors ${detailApt.status === 'Rent' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-500 hover:bg-emerald-600'}`}>
                                        {detailApt.status === 'Rent' ? <Home size={15} /> : <ShoppingBag size={15} />}
                                        {detailApt.status === 'Rent' ? t('property.rentContract') || t('property.createRentContract') : t('property.saleContract') || t('property.createSaleContract')}
                                      </button>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>,
                        document.body
                      )
                    })()}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                      {(selectedBuilding.apartmentListings || []).map((apt) => {
                        const isArchived = apt.listingStatus === 'archived' || apt.listingStatus === 'rented'
                        return (
                          <div key={apt.id} className={`bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md border transition-all duration-200 flex flex-col ${isArchived ? 'border-red-100' : 'border-gray-100/80'}`}>
                            <div className="relative aspect-[16/10] overflow-hidden bg-gray-100 cursor-pointer" onClick={() => { if (apt.images?.length > 0) { setShowApartmentsModal(false); setGalleryView({ images: apt.images, imageIndex: 0 }) } }}>
                              {apt.images?.[0] ? (
                                <img src={apt.images[0]} alt={apt.title} className="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center"><Building size={24} className="text-gray-200" /></div>
                              )}
                              <div className="absolute top-2 start-2 flex flex-col gap-1">
                                <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full shadow-sm ${apt.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                                  {apt.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
                                </span>
                                {isArchived && (
                                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${apt.listingStatus === 'rented' ? 'bg-blue-700 text-white' : 'bg-red-600 text-white'}`}>
                                    {apt.listingStatus === 'rented' ? t('status.rented') : t('status.sold')}
                                  </span>
                                )}
                              </div>
                              {user?.role !== 'super_admin' && (
                                <button onClick={(e) => { e.stopPropagation(); handleRemoveFavorite(apt.id) }}
                                  className={`absolute top-2 end-2 w-7 h-7 flex items-center justify-center rounded-full transition-all ${isFavorite(apt.id, user?.id) ? 'bg-red-500 text-white' : 'bg-white/90 text-gray-500 hover:bg-white hover:text-red-500'}`}>
                                  <Heart size={13} className={isFavorite(apt.id, user?.id) ? 'fill-current' : ''} />
                                </button>
                              )}
                            </div>
                            <div className="px-3 pt-2.5 pb-3 flex flex-col flex-1">
                              <h3 className="text-sm font-semibold text-gray-900 line-clamp-1 mb-1">{apt.title}</h3>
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
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}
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
      </div>
    </div>
  )
}
