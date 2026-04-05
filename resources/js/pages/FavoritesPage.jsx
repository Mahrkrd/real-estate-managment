import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { usePropertyStore, useLanguageStore } from '../lib/data'
import Pagination from '../components/Pagination'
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
  AlertCircle,
  Home,
  Archive
} from 'lucide-react'

export default function FavoritesPage() {
  const navigate = useNavigate()
  const { user, can } = useAuthStore()
  const { t } = useLanguageStore()
  const { getProperties, deleteProperty, toggleFavorite, isFavorite, archiveProperty, updateProperty, fetchProperties, loadFavorites } = usePropertyStore()
  const [properties, setProperties] = useState([])
  const [filteredProperties, setFilteredProperties] = useState([])
  const [favoriteProperties, setFavoriteProperties] = useState([])
  const [viewMode, setViewMode] = useState('grid')
  const [typeFilter, setTypeFilter] = useState('all') // 'all', 'sold', 'rent'
  const [searchTerm, setSearchTerm] = useState('')
  const [galleryView, setGalleryView] = useState(null) // {propertyId, imageIndex}
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [showArchiveModal, setShowArchiveModal] = useState(false)
  const [showApartmentsModal, setShowApartmentsModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletePropertyId, setDeletePropertyId] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [archivePropertyId, setArchivePropertyId] = useState(null)
  const [archiveData, setArchiveData] = useState({ ownerName: '', ownerPhone: '', soldPrice: '' })
  const [currentPage, setCurrentPage] = useState(1)
  const [showContractOwnerModal, setShowContractOwnerModal] = useState(false)
  const [pendingContractUrl, setPendingContractUrl] = useState('')
  const [selectedContractOwner, setSelectedContractOwner] = useState(null)
  const itemsPerPage = 12

  // Helper: compute favorites list from properties
  const computeFavorites = (userProperties) => {
    // 1) Root listings/buildings directly favorited
    const directFavorites = userProperties.filter(prop => isFavorite(prop.id, user.id)).map(prop => {
      if (prop.type === 'Building' && prop.apartmentListings?.length) {
        const activeApts = prop.apartmentListings.filter(a => a.listingStatus !== 'archived' && a.listingStatus !== 'rented')
        const archivedApts = prop.apartmentListings.filter(a => a.listingStatus === 'archived' || a.listingStatus === 'rented')
        return {
          ...prop,
          apartmentListings: activeApts,
          apartment_listings_count: activeApts.length,
          activeApartmentCount: activeApts.length,
          archivedApartmentCount: archivedApts.length,
          _favoriteMode: 'full',
          _totalActiveListings: activeApts.length,
        }
      }
      return prop
    })

    // 2) Buildings NOT directly favorited but containing individually favorited apartments
    //    → show building card with ONLY the favorited apartments (mirrors ProjectFavoritesTab logic)
    const buildingsWithFavApts = []
    userProperties.forEach(prop => {
      if (isFavorite(prop.id, user.id)) return // already in directFavorites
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

  useEffect(() => {
    if (user) {
      // Load favorites from backend first, then fetch properties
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
    let filtered = favoriteProperties

    // Filter by type (sale vs rent)
    if (typeFilter !== 'all') {
      const typeMap = {
        'sold': 'Sale',
        'rent': 'Rent'
      }
      filtered = filtered.filter(p => {
        if (p.status === typeMap[typeFilter]) return true
        // Directly-favorited buildings: check if any of their apartments match
        if (p.type === 'Building' && p.apartmentListings?.length) {
          return p.apartmentListings.some(apt => apt.status === typeMap[typeFilter])
        }
        return false
      })
    }

    if (searchTerm) {
      filtered = filtered.filter(property =>
        property.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.type.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    setFilteredProperties(filtered)
    setCurrentPage(1) // Reset pagination on filter
  }, [searchTerm, typeFilter, favoriteProperties])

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
    const property = properties.find(p => p.id === galleryView.propertyId)
    if (!property) return
    const images = property.images || [property.image]
    const newIndex = (galleryView.imageIndex - 1 + images.length) % images.length
    setGalleryView({ ...galleryView, imageIndex: newIndex })
  }

  const handleNextImage = () => {
    if (!galleryView) return
    const property = properties.find(p => p.id === galleryView.propertyId)
    if (!property) return
    const images = property.images || [property.image]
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
  const isSuperAdmin = user?.role === 'super_admin'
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
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder={t('favorites.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-colors"
              />
            </div>
            {/* Filter */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl flex-shrink-0">
              {[
                { value: 'all', label: 'هەمی', cls: 'bg-white text-gray-700' },
                { value: 'sold', label: '🏷️ فروتن', cls: 'bg-emerald-500 text-white' },
                { value: 'rent', label: '🏠 کرێ', cls: 'bg-blue-500 text-white' },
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

            {/* Grid View */}
            {viewMode === 'grid' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-4">
                {(() => {
                  const indexOfLastItem = currentPage * itemsPerPage
                  const indexOfFirstItem = indexOfLastItem - itemsPerPage
                  const paginatedProperties = filteredProperties.slice(indexOfFirstItem, indexOfLastItem)
                  return paginatedProperties.map(property => (
                    <div key={property.id} className="relative animate-in fade-in slide-in-from-bottom-3 duration-500 h-full">
                      {property._favoriteMode && (
                        <div className={`absolute top-2 start-2 z-10 flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold shadow pointer-events-none ${
                          property._favoriteMode === 'full' ? 'bg-rose-500 text-white' : 'bg-amber-500 text-white'
                        }`}>
                          <Heart size={8} className="fill-current" />
                          {property._favoriteMode === 'full'
                            ? (t('favorites.fullBuilding') || 'Full Building')
                            : `${property.apartmentListings?.length || 0}/${property._totalActiveListings || 0} ${t('favorites.partial') || 'Selected'}`
                          }
                        </div>
                      )}
                      <PropertyCard property={property} {...cardProps} />
                    </div>
                  ))
                })()}
              </div>
            )}

            {/* List View */}
            {viewMode === 'list' && (
              <div className="space-y-4">
                {(() => {
                  const indexOfLastItem = currentPage * itemsPerPage
                  const indexOfFirstItem = indexOfLastItem - itemsPerPage
                  const paginatedProperties = filteredProperties.slice(indexOfFirstItem, indexOfLastItem)
                  return paginatedProperties.map(property => (
                    <div key={property.id} className="relative animate-in fade-in slide-in-from-bottom-2 duration-500">
                      {property._favoriteMode && (
                        <div className={`absolute top-3 start-3 z-10 flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold shadow pointer-events-none ${
                          property._favoriteMode === 'full' ? 'bg-rose-500 text-white' : 'bg-amber-500 text-white'
                        }`}>
                          <Heart size={8} className="fill-current" />
                          {property._favoriteMode === 'full'
                            ? (t('favorites.fullBuilding') || 'Full Building')
                            : `${property.apartmentListings?.length || 0}/${property._totalActiveListings || 0} ${t('favorites.partial') || 'Selected'}`
                          }
                        </div>
                      )}
                      <PropertyListItem property={property} {...cardProps} />
                    </div>
                  ))
                })()}
              </div>
            )}

            {/* Pagination */}
            {filteredProperties.length > 0 && (
              <div className="sticky bottom-0 bg-white/90 backdrop-blur-sm border-t border-gray-100 mt-6 -mx-4 px-4 sm:-mx-6 sm:px-6">
                <Pagination
                  currentPage={currentPage}
                  totalItems={filteredProperties.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </div>
        )}

        {/* Archive Modal */}
        {showArchiveModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">هەڤبەستا فروتنێ</h3>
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
          const property = properties.find(p => p.id === galleryView.propertyId)
          if (!property) return null
          const images = property.images || [property.image]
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
                      handleNextImage()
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
                    {(selectedBuilding.apartmentListings || []).length} units
                  </span>
                </h2>
                <button onClick={() => setShowApartmentsModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 overflow-y-auto">
                {(selectedBuilding.apartmentListings || []).length === 0 ? (
                  <p className="text-center text-gray-400 py-8">No apartments added yet</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {(selectedBuilding.apartmentListings || []).map((apt) => {
                      const isArchived = apt.listingStatus === 'archived'
                      return (
                        <div key={apt.id} className={`bg-white border rounded-xl p-3 hover:shadow-lg transition-all duration-200 flex flex-col h-full ${isArchived ? 'border-red-100 bg-red-50/20' : 'border-gray-100 hover:border-primary/20'}`}>
                          {apt.images && apt.images.length > 0 && (
                            <div className="relative mb-2.5 rounded-lg overflow-hidden bg-gray-50 aspect-[4/3]">
                              <img src={apt.images[0]} alt={apt.title} className="w-full h-full object-cover" />
                              {apt.images.length > 1 && (
                                <div className="absolute top-1.5 right-1.5 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                                  +{apt.images.length - 1}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex items-start justify-between mb-2 gap-2">
                            <h3 className="text-sm font-bold text-gray-900 leading-snug break-words flex-1">{apt.title}</h3>
                            <div className="flex items-start gap-1.5 shrink-0">
                              {user?.role !== 'super_admin' && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleRemoveFavorite(apt.id) }}
                                  className={`p-1 rounded-full transition-all ${isFavorite(apt.id, user?.id) ? 'text-red-500' : 'text-gray-300 hover:text-red-400'}`}
                                  title={t('tooltips.favorite')}
                                >
                                  <Heart size={13} className={isFavorite(apt.id, user?.id) ? 'fill-current' : ''} />
                                </button>
                              )}
                              <div className="flex flex-col items-end gap-1">
                                <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${apt.status === 'Sale' ? 'bg-orange-500 text-white' : apt.status === 'Rent' ? 'bg-blue-600 text-white' : 'bg-emerald-500 text-white'}`}>
                                  {apt.status === 'Sale' ? t('property.forSale') : apt.status === 'Rent' ? t('property.forRent') : apt.status}
                                </span>
                                {isArchived && (
                                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border bg-red-50 border-red-200 text-red-700">{t('status.sold')}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-x-3 gap-y-1 mb-2.5 bg-gray-50/60 p-2.5 rounded-lg border border-gray-100/50 text-xs">
                            {apt.price > 0 && (
                              <div className="col-span-2">
                                <p className="text-base font-bold text-slate-900">${apt.price.toLocaleString()}</p>
                              </div>
                            )}
                            {apt.area > 0 && <p className="font-semibold text-gray-600">{apt.area}m²</p>}
                            {apt.floors > 0 && <p className="font-semibold text-gray-600">Floor {apt.floors}</p>}
                            <div className="col-span-2 pt-1 mt-0.5 border-t border-gray-100 flex items-center gap-2.5">
                              {apt.bedrooms > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Bed size={12} /> {apt.bedrooms}</span>}
                              {apt.bathrooms > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Bath size={12} /> {apt.bathrooms}</span>}
                              {apt.rooms > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500"><Building size={12} /> {apt.rooms}</span>}
                            </div>
                          </div>

                          <div className="mt-auto">
                            {apt.ownerName && (
                              <div className="pt-2 mb-2.5 border-t border-gray-100">
                                <p className="text-xs font-bold text-gray-900">{apt.ownerName}</p>
                                {apt.ownerPhone && <p className="text-[11px] font-medium text-primary/80">{apt.ownerPhone}</p>}
                              </div>
                            )}
                            {user?.role !== 'super_admin' && !isArchived && (
                              <div className="space-y-1.5">
                                {/* Action Icons Row */}
                                <div className="flex gap-1.5 items-center justify-end">
                                  <button
                                    onClick={() => {
                                      setShowApartmentsModal(false)
                                      navigate(`/map?propertyId=${apt.id}&adminId=${apt.addedBy}`)
                                    }}
                                    className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-all"
                                    title={t('tooltips.viewOnMap')}
                                  >
                                    <Eye size={14} />
                                  </button>
                                  <button
                                    onClick={() => {
                                      setShowApartmentsModal(false)
                                      navigate(`/listings?edit=${apt.id}`)
                                    }}
                                    className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                                    title={t('tooltips.edit')}
                                  >
                                    <Edit size={14} />
                                  </button>
                                  <button
                                    onClick={() => {
                                      setShowApartmentsModal(false)
                                      handleDeleteProperty(apt.id)
                                    }}
                                    className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                    title={t('tooltips.delete')}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                                {/* Contract Button */}
                                <button
                                  onClick={() => {
                                    setShowApartmentsModal(false)
                                    const contractUrl = apt.status === 'Rent'
                                      ? `/listings/rent/${apt.id}`
                                      : `/listings/sale/${apt.id}`
                                    setPendingContractUrl(contractUrl)
                                    setShowContractOwnerModal(true)
                                  }}
                                  className={`w-full px-3 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${apt.status === 'Rent'
                                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/25'
                                    : 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm shadow-emerald-500/25'
                                    }`}
                                >
                                  {apt.status === 'Rent' ? <Home size={15} /> : <ShoppingBag size={15} />}
                                  <span>{apt.status === 'Rent' ? t('property.createRentContract') : t('property.createSaleContract')}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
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
