import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { usePropertyStore, useLanguageStore } from '../lib/data'
import InfiniteScrollSentinel from '../components/InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'
import OwnerSearchSelect from '../components/OwnerSearchSelect'
import OwnerSelectionModal from '../components/OwnerSelectionModal'
import {
  CheckCircle,
  DollarSign,
  Calendar,
  Phone,
  Building,
  FileText,
  MapPin,
  Search,
  Grid,
  List,
  X,
  Maximize,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  RotateCcw,
  Loader2,
  Compass
} from 'lucide-react'

export default function SoldPage() {
  const navigate = useNavigate()
  const { user, can } = useAuthStore()
  const { t, dir } = useLanguageStore()
  const isRtl = dir === 'rtl'
  const { properties, getProperties, getSoldData, isSold, archiveProperty, restoreProperty, fetchProperties } = usePropertyStore()
  const [soldProperties, setSoldProperties] = useState([])
  const [filteredProperties, setFilteredProperties] = useState([])
  const [viewMode, setViewMode] = useState('grid')
  const [searchTerm, setSearchTerm] = useState('')
  const [galleryView, setGalleryView] = useState(null) // {propertyId, imageIndex}
  const [cardImageIndices, setCardImageIndices] = useState({})
  const [showArchiveModal, setShowArchiveModal] = useState(false)
  const [archivePropertyId, setArchivePropertyId] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12
  const [archiveData, setArchiveData] = useState({
    ownerName: '',
    ownerPhone: '',
    soldPrice: ''
  })
  const [showContractOwnerModal, setShowContractOwnerModal] = useState(false)
  const [pendingContractUrl, setPendingContractUrl] = useState('')
  const [selectedContractOwner, setSelectedContractOwner] = useState(null)

  // Restore modal state
  const [showRestoreModal, setShowRestoreModal] = useState(false)
  const [restorePropertyId, setRestorePropertyId] = useState(null)
  const [restoreData, setRestoreData] = useState({ price: '', selectedOwner: null })
  const [isRestoring, setIsRestoring] = useState(false)

  // Server-side paginated state
  const [currentSoldPage, setCurrentSoldPage] = useState(1)
  const [hasMoreSold, setHasMoreSold] = useState(true)
  const [isFetchingSold, setIsFetchingSold] = useState(false)
  const [totalSold, setTotalSold] = useState(0)

  const fetchSoldPage = useCallback(async (pageNum = 1) => {
    if (!user || isFetchingSold) return
    setIsFetchingSold(true)
    try {
      const result = await usePropertyStore.getState().fetchArchivedProperties({
        listing_status: 'archived',
        per_page: itemsPerPage,
        page: pageNum,
        search: searchTerm || undefined,
      })
      const archived = result.data || []
      setSoldProperties(prev => pageNum === 1 ? archived : [...prev, ...archived])
      setFilteredProperties(prev => pageNum === 1 ? archived : [...prev, ...archived])
      setTotalSold(result.total || 0)
      setCurrentSoldPage(pageNum)
      const lastPage = result.lastPage || result.last_page || Math.ceil((result.total || 0) / itemsPerPage)
      setHasMoreSold(pageNum < lastPage && archived.length > 0)
    } catch (err) {
      console.error('Failed to fetch sold properties:', err)
    } finally {
      setIsFetchingSold(false)
    }
  }, [user, searchTerm, isFetchingSold])

  const fetchMoreSold = useCallback(() => {
    if (!isFetchingSold && hasMoreSold) {
      fetchSoldPage(currentSoldPage + 1)
    }
  }, [isFetchingSold, hasMoreSold, currentSoldPage, fetchSoldPage])

  const { sentinelRef: soldSentinelRef } = useInfiniteScroll({ fetchMore: fetchMoreSold, hasMore: hasMoreSold, isLoading: isFetchingSold })

  // Reset when search changes
  useEffect(() => {
    setSoldProperties([])
    setFilteredProperties([])
    setCurrentSoldPage(1)
    setHasMoreSold(true)
    setTotalSold(0)
  }, [searchTerm])

  useEffect(() => {
    if (user) fetchSoldPage(1)
  }, [user, searchTerm]) // eslint-disable-line react-hooks/exhaustive-deps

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

  const handleArchiveClick = (propertyId) => {
    const contractUrl = `/listings/sale/${propertyId}`
    setPendingContractUrl(contractUrl)
    setShowContractOwnerModal(true)
  }

  const goToContractWithOwner = (ownerId) => {
    if (!ownerId || !pendingContractUrl) return
    const separator = pendingContractUrl.includes('?') ? '&' : '?'
    navigate(`${pendingContractUrl}${separator}owner_id=${ownerId}`)
    setPendingContractUrl('')
  }

  const handleArchiveSubmit = () => {
    if (archivePropertyId && archiveData.ownerName && archiveData.ownerPhone && archiveData.soldPrice) {
      archiveProperty(
        archivePropertyId,
        archiveData.ownerName,
        archiveData.ownerPhone,
        archiveData.soldPrice
      )
      setShowArchiveModal(false)
      setArchivePropertyId(null)
      setArchiveData({ ownerName: '', ownerPhone: '', soldPrice: '' })
      const allProperties = getProperties(user)
      const soldList = allProperties.filter(property => isSold(property.id))
      setSoldProperties(soldList)
      setFilteredProperties(soldList)
    }
  }

  const closeArchiveModal = () => {
    setShowArchiveModal(false)
    setArchivePropertyId(null)
    setArchiveData({ ownerName: '', ownerPhone: '', soldPrice: '' })
  }

  const handleRestoreClick = (property) => {
    setRestorePropertyId(property.id)
    setRestoreData({
      price: '',
      selectedOwner: null
    })
    setShowRestoreModal(true)
  }

  const handleRestoreSubmit = async () => {
    if (!restorePropertyId || !restoreData.selectedOwner) return
    setIsRestoring(true)
    try {
      const owner = restoreData.selectedOwner
      await restoreProperty(
        restorePropertyId,
        restoreData.price || 0,
        owner.name,
        owner.default_phone || owner.phone,
        owner.id
      )
      setSoldProperties(prev => prev.filter(p => p.id !== restorePropertyId))
      setFilteredProperties(prev => prev.filter(p => p.id !== restorePropertyId))
      setShowRestoreModal(false)
      setRestorePropertyId(null)
      setRestoreData({ price: '', selectedOwner: null })
    } catch (e) {
      alert(t('errors.failedRestoreProperty') || 'Failed to restore property')
    } finally {
      setIsRestoring(false)
    }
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

  // Grid Card Component
  const PropertyCard = ({ property }) => {
    const images = property.images || [property.image]
    const currentIndex = getCardImageIndex(property.id)
    const currentImage = images[currentIndex]
    const soldData = getSoldData(property.id)

    // Get buyer info from the contract linked to this listing
    const lastContract = (property.contracts || []).filter(c => !c.is_hidden).sort((a, b) => b.id - a.id)[0]
    const sellerOwner = lastContract?.owner || null
    const buyerOwner = lastContract?.buyer_owner || null

    return (
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 group">
        {/* Image Section */}
        <div className="relative h-48 bg-gray-200 overflow-hidden">
          <img
            src={currentImage}
            alt={property.title}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300 cursor-pointer"
            onClick={() => handleOpenImageGallery(property.id, currentIndex)}
          />

          {/* Navigation Arrows */}
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  prevCardImage(property.id, images.length)
                }}
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity touch-manipulation"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  nextCardImage(property.id, images.length)
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity touch-manipulation"
              >
                <ChevronRight size={16} />
              </button>
              <div className="absolute top-2 right-2 px-2 py-1 bg-black/60 text-white text-xs rounded-full">
                {currentIndex + 1}/{images.length}
              </div>
            </>
          )}

          {/* Status Badges */}
          <div className="absolute bottom-2 left-2 flex space-x-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold text-white bg-green-600">
              {t('status.sold')}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-primary text-white">
              {property.type}
            </span>
          </div>

          {/* Maximize Button */}
          <button
            onClick={() => handleOpenImageGallery(property.id, currentIndex)}
            className="absolute top-2 right-2 p-2 bg-black/50 hover:bg-black/70 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity touch-manipulation"
          >
            <Maximize size={16} />
          </button>
        </div>

        {/* Content Section */}
        <div className="p-4">
          <h3 className="text-lg font-bold text-text mb-2 line-clamp-2">{property.title}</h3>

          <div className="space-y-3">
            {/* Location */}
            <div className="flex items-center text-gray-600 text-sm">
              <MapPin size={16} className="mr-2 flex-shrink-0" />
              <span>{property.city || t('property.locationNA')}</span>
            </div>

            {/* Price Information */}
            {property.type !== 'Building' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">{t('sold.originalPrice')}:</span>
                  <span className="text-sm text-gray-500 line-through">${property.price.toLocaleString()}</span>
                </div>
                {soldData && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-700">{t('sold.finalPrice')}:</span>
                    <div className="flex items-center space-x-1">
                      <DollarSign size={16} className="text-green-600" />
                      <span className="font-bold text-lg text-green-600">
                        ${soldData.lastPrice.toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex items-center text-gray-600">
                <Building size={14} className="mr-2" />
                <span>{property.area}m²</span>
              </div>
              <div className="flex items-center text-gray-600">
                <Calendar size={14} className="mr-2" />
                <span>{property.yearBuilt || '-'}</span>
              </div>
              {property.facing && (
                <div className="flex items-center text-gray-600 col-span-2">
                  <Compass size={14} className="mr-2 flex-shrink-0" />
                  <span>{t(`property.${property.facing?.toLowerCase()}`) || property.facing}</span>
                </div>
              )}
            </div>

            {/* Seller & Buyer Info */}
            <div className="border-t pt-3 space-y-2 mb-4">
              {/* Seller */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700">
                    {property.listing_status === 'rented' ? t('archive.landlord') : t('archive.seller')}
                  </span>
                  <span className="font-medium text-sm text-text">{sellerOwner?.name || property.ownerName}</span>
                </div>
                <a
                  href={`tel:${sellerOwner?.default_phone || sellerOwner?.phone || property.ownerPhone}`}
                  className="flex items-center space-x-1 text-primary hover:text-primary-600 transition-colors"
                >
                  <Phone size={14} />
                </a>
              </div>
              {/* Buyer */}
              {(buyerOwner || lastContract?.buyer_name) && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-700">
                      {property.listing_status === 'rented' ? t('archive.tenant') : t('archive.buyer')}
                    </span>
                    <span className="font-medium text-sm text-text">{buyerOwner?.name || lastContract?.buyer_name}</span>
                  </div>
                  <a
                    href={`tel:${buyerOwner?.default_phone || buyerOwner?.phone || lastContract?.buyer_phone}`}
                    className="flex items-center space-x-1 text-orange-500 hover:text-orange-600 transition-colors"
                  >
                    <Phone size={14} />
                  </a>
                </div>
              )}

              {soldData && (
                <div className="flex items-center space-x-1 text-xs text-gray-500">
                  <Calendar size={12} />
                  <span>{t('sold.soldDate')}: {new Date(soldData.soldDate).toLocaleDateString()}</span>
                </div>
              )}
            </div>

            {/* Archive Button */}
            {(user?.role === 'super_admin' || property.addedBy === user?.id) && can('create_contracts') && property.type !== 'Building' && (
              <button
                onClick={() => handleArchiveClick(property.id)}
                className="w-full px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors flex items-center justify-center space-x-2 touch-manipulation"
              >
                <FileText size={14} />
                <span>{t('property.saleContract') || 'Sale Contract'}</span>
              </button>
            )}

            {/* Restore Button */}
            {user?.role !== 'super_admin' && property.addedBy === user?.id && (
              <button
                onClick={() => handleRestoreClick(property)}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2 touch-manipulation mt-2"
              >
                <RotateCcw size={14} />
                <span>{t('actions.restore') || 'Restore'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // List Item Component
  const PropertyListItem = ({ property }) => {
    const images = property.images || [property.image]
    const currentImage = images[0]
    const soldData = getSoldData(property.id)

    // Get buyer info from the contract linked to this listing
    const lastContract = (property.contracts || []).filter(c => !c.is_hidden).sort((a, b) => b.id - a.id)[0]
    const sellerOwner = lastContract?.owner || null
    const buyerOwner = lastContract?.buyer_owner || null

    return (
      <div className="bg-white rounded-2xl shadow-lg p-4 hover:shadow-xl transition-shadow group">
        <div className="flex gap-4">
          {/* Image */}
          <div className="relative w-32 h-32 flex-shrink-0 bg-gray-200 rounded-xl overflow-hidden">
            <img
              src={currentImage}
              alt={property.title}
              className="w-full h-full object-cover cursor-pointer group-hover:scale-110 transition-transform"
               onClick={() => handleOpenImageGallery(property.id, 0)}
            />
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
              <CheckCircle className="text-white" size={32} />
            </div>
          </div>

          {/* Content */}
          <div className="flex-1">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="text-lg font-bold text-text">{property.title}</h3>
                <p className="text-sm text-gray-500 flex items-center">
                  <MapPin size={14} className="mr-1" />
                  {property.city || t('property.locationNA')} • {property.area}m²
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold text-white bg-green-600">
                {t('status.sold')}
              </span>
            </div>

            {property.type !== 'Building' && (
              <div className="grid grid-cols-3 gap-4 mb-4 text-sm">
                <div>
                  <p className="text-gray-500">{t('sold.originalPrice')}</p>
                  <p className="font-bold text-text line-through text-sm">${property.price.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-gray-500">{t('sold.finalPrice')}</p>
                  {soldData && (
                    <p className="font-bold text-green-600 text-lg">${soldData.lastPrice.toLocaleString()}</p>
                  )}
                </div>
                <div>
                  <p className="text-gray-500">{property.listing_status === 'rented' ? t('archive.landlord') : t('archive.seller')}</p>
                  <p className="font-bold text-text">{sellerOwner?.name || property.ownerName}</p>
                </div>
              </div>
            )}

            {/* Buyer/Tenant info */}
            {(buyerOwner || lastContract?.buyer_name) && (
              <div className="flex items-center gap-2 mb-2 text-sm">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-700">
                  {property.listing_status === 'rented' ? t('archive.tenant') : t('archive.buyer')}
                </span>
                <span className="font-medium text-text">{buyerOwner?.name || lastContract?.buyer_name}</span>
                {(buyerOwner?.default_phone || buyerOwner?.phone || lastContract?.buyer_phone) && (
                  <span className="text-gray-400">• {buyerOwner?.default_phone || buyerOwner?.phone || lastContract?.buyer_phone}</span>
                )}
              </div>
            )}

            {/* Sold Date */}
            {soldData && (
              <div className="text-xs text-gray-500 flex items-center">
                <Calendar size={12} className="mr-1" />
                {t('sold.soldDate')} {new Date(soldData.soldDate).toLocaleDateString()}
              </div>
            )}

            {/* Archive Button */}
            {(user?.role === 'super_admin' || property.addedBy === user?.id) && can('create_contracts') && property.type !== 'Building' && (
              <button
                onClick={() => handleArchiveClick(property.id)}
                className="mt-3 w-full px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors flex items-center justify-center space-x-2 touch-manipulation"
              >
                <FileText size={14} />
                <span>{t('property.saleContract') || 'Sale Contract'}</span>
              </button>
            )}

            {/* Restore Button */}
            {user?.role !== 'super_admin' && property.addedBy === user?.id && (
              <button
                onClick={() => handleRestoreClick(property)}
                className="mt-2 w-full px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2 touch-manipulation"
              >
                <RotateCcw size={14} />
                <span>{t('actions.restore') || 'Restore'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <CheckCircle className="h-8 w-8 text-green-600 fill-green-600" />
            <div>
              <h1 className="text-3xl font-bold text-text">{t('sold.title')}</h1>
              <p className="text-gray-600">{t('sold.description') || 'Properties that have been successfully sold'}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-green-600">{soldProperties.length}</p>
            <p className="text-sm text-gray-600">{t('sold.totalSold') || 'Total Sold'}</p>
          </div>
        </div>

        {/* Search and Controls */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400`} size={20} />
            <input
              type="text"
              placeholder={t('placeholders.searchSoldProperties')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full ${isRtl ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent`}
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-3 rounded-xl transition-colors ${viewMode === 'grid'
                ? 'bg-primary text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              title={t('tooltips.gridView')}
            >
              <Grid size={20} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-3 rounded-xl transition-colors ${viewMode === 'list'
                ? 'bg-primary text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              title={t('tooltips.listView')}
            >
              <List size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {soldProperties.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
          <AlertCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-text mb-2">{t('sold.noSold')}</h2>
          <p className="text-gray-600 mb-6">
            {t('sold.emptyDescription') || 'Properties marked as sold will appear here with their final sale information.'}
          </p>
        </div>
      ) : filteredProperties.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
          <AlertCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-text mb-2">{t('actions.noResults')}</h2>
          <p className="text-gray-600">
            {t('sold.noSearchResults') || 'No sold properties match your search. Try a different keyword.'}
          </p>
        </div>
      ) : (
        <>

          {/* Grid View */}
          {viewMode === 'grid' && (
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
              {filteredProperties.map(property => (
                  <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}

          {/* List View */}
          {viewMode === 'list' && (
            <div className="space-y-4">
              {filteredProperties.map(property => (
                  <PropertyListItem key={property.id} property={property} />
              ))}
            </div>
          )}

          {/* Infinite Scroll Sentinel */}
          <InfiniteScrollSentinel
            sentinelRef={soldSentinelRef}
            isLoading={isFetchingSold}
            hasMore={hasMoreSold}
            total={totalSold}
            loadedCount={filteredProperties.length}
          />
        </>
      )}

      {/* Archive Property Modal */}
      {showArchiveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl max-w-md w-full mx-4 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-text">{t('contracts.title')}</h2>
                <button
                  onClick={closeArchiveModal}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <p className="text-gray-600 mb-4">
                {t('archive.archiveInstructions')}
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
                  <span>{t('contracts.title')}</span>
                </button>
              </div>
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

      {/* Restore Property Modal */}
      {showRestoreModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl max-w-md w-full mx-4 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-text">{t('actions.restore') || 'Restore Property'}</h2>
                <button
                  onClick={() => { setShowRestoreModal(false); setRestorePropertyId(null) }}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <p className="text-gray-600 mb-4">
                {t('sold.restoreDescription') || 'Restore this property back to available listings.'}
              </p>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-text mb-2">
                    {t('forms.newPrice') || 'New Price'} ($)
                  </label>
                  <input
                    type="number"
                    value={restoreData.price}
                    onChange={(e) => setRestoreData({ ...restoreData, price: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent touch-manipulation"
                    placeholder={t('placeholders.leaveEmptyForZero') || 'Leave empty for 0'}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text mb-2">
                    {t('owners.selectProfile') || 'New Owner Profile'}
                  </label>
                  <OwnerSearchSelect
                    value={restoreData.selectedOwner}
                    onChange={(owner) => setRestoreData({ ...restoreData, selectedOwner: owner })}
                    t={t}
                    required
                    placeholder={t('forms.searchOwner') || 'Search or create owner profile…'}
                  />
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => { setShowRestoreModal(false); setRestorePropertyId(null) }}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors touch-manipulation"
                >
                  {t('actions.cancel') || 'Cancel'}
                </button>
                <button
                  onClick={handleRestoreSubmit}
                  disabled={isRestoring}
                  className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2 touch-manipulation"
                >
                  {isRestoring ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />}
                  <span>{t('actions.restore') || 'Restore'}</span>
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
    </div>
  )
}