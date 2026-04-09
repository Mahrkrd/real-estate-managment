import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePropertyStore } from '../lib/data'
import PropertyCard from './PropertyCard'
import PropertyListItem from './PropertyListItem'
import InfiniteScrollSentinel from './InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'
import {
  Heart,
  Search,
  LayoutGrid,
  List,
} from 'lucide-react'

export default function ProjectFavoritesTab({
  project,
  user,
  t,
  can,
  canEdit,
  isFavorite,
  toggleFavorite,
  onEditListing,
  onDeleteListing,
  onContractClick,
  onArchiveListing,
  onShowApartments,
}) {
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [viewMode, setViewMode] = useState('grid')
  const [visibleCount, setVisibleCount] = useState(12)
  const [cardImageIndices, setCardImageIndices] = useState({})
  const itemsPerPage = 12

  // Subscribe directly to the store's reactive favorites state.
  // useMemo deps change whenever favorites are toggled,
  // so allFavorites recomputes immediately — no stale data.
  const _storeFavs = usePropertyStore(s => s.favorites)
  const _userId = user?.id || 'guest'
  const userFavs = _storeFavs[_userId] || []

  // Helper: convert a project building into a PropertyCard-compatible Building object.
  // Shows only the individually favorited apartments.
  const buildingToCard = (building, filteredListings) => {
    const activeApts = filteredListings.filter(l => {
      const ls = l.listingStatus || l.listing_status || 'available'
      return ls !== 'archived' && ls !== 'rented'
    })
    const archivedApts = filteredListings.filter(l => {
      const ls = l.listingStatus || l.listing_status || 'available'
      return ls === 'archived' || ls === 'rented'
    })
    // Total active in the full building (for partial badge counter)
    const totalActive = (building.listings || []).filter(l => {
      const ls = l.listingStatus || l.listing_status || 'available'
      return ls !== 'archived' && ls !== 'rented'
    }).length
    // Derive status from actual listings (Sale if any Sale, else Rent)
    const hasRent = activeApts.some(a => a.status === 'Rent')
    const hasSale = activeApts.some(a => a.status === 'Sale')
    return {
      ...building,
      title: building.name,
      type: 'Building',
      status: hasSale ? 'Sale' : hasRent ? 'Rent' : 'Sale',
      price: 0,
      apartmentListings: activeApts,
      apartment_listings_count: activeApts.length,
      activeApartmentCount: activeApts.length,
      archivedApartmentCount: archivedApts.length,
      listingStatus: 'available',
      _favoriteMode: 'partial',
      _totalActiveListings: totalActive,
    }
  }

  // Compute favorites — three cases:
  // 1) Standalone listings directly favorited (not a Building-type, not a sub-apartment)
  // 2) Building-TYPE listings (in project.listings) with favorited sub-apartments
  // 3) Physical buildings (in project.buildings) with favorited apartments
  const allFavorites = useMemo(() => {
    if (!project) return []

    const allProjectListings = project.listings || []

    // 1) Direct favorited standalone listings
    //    Exclude Building-type listings and sub-apartments (parentListingId set) — those are grouped below
    const directFavListings = allProjectListings.filter(l => {
      if (!userFavs.includes(l.id)) return false
      if (l.type === 'Building') return false         // grouped as buildingTypeCards
      if (l.parentListingId) return false             // sub-apartment → grouped under its parent building
      const ls = l.listingStatus || l.listing_status || 'available'
      return ls !== 'archived' && ls !== 'rented'
    })

    // 2) Building-TYPE LISTINGS (project.listings where type === 'Building')
    //    containing individually favorited sub-apartments
    const buildingTypeCards = allProjectListings
      .filter(l => l.type === 'Building')
      .map(b => {
        const allSubApts = allProjectListings.filter(l => l.parentListingId === b.id)
        const favActive = allSubApts.filter(l => {
          if (!userFavs.includes(l.id)) return false
          const ls = l.listingStatus || l.listing_status || 'available'
          return ls !== 'archived' && ls !== 'rented'
        })
        if (favActive.length === 0) return null
        const totalActive = allSubApts.filter(l => {
          const ls = l.listingStatus || l.listing_status || 'available'
          return ls !== 'archived' && ls !== 'rented'
        }).length
        const hasRent = favActive.some(a => a.status === 'Rent')
        const hasSale = favActive.some(a => a.status === 'Sale')
        return {
          ...b,
          type: 'Building',
          status: hasSale ? 'Sale' : hasRent ? 'Rent' : 'Sale',
          price: 0,
          apartmentListings: favActive,
          apartment_listings_count: favActive.length,
          activeApartmentCount: favActive.length,
          archivedApartmentCount: allSubApts.filter(l => {
            const ls = l.listingStatus || l.listing_status || 'available'
            return ls === 'archived' || ls === 'rented'
          }).length,
          listingStatus: 'available',
          _favoriteMode: 'partial',
          _totalActiveListings: totalActive,
          _isListingBuilding: true,
        }
      }).filter(Boolean)

    // 3) Physical buildings (project.buildings) containing individually favorited apartments
    const buildingsWithFavListings = (project.buildings || [])
      .map(b => {
        const favActive = (b.listings || []).filter(l => {
          if (!userFavs.includes(l.id)) return false
          const ls = l.listingStatus || l.listing_status || 'available'
          return ls !== 'archived' && ls !== 'rented'
        })
        if (favActive.length === 0) return null
        return buildingToCard(b, favActive)
      })
      .filter(Boolean)

    return [...directFavListings, ...buildingTypeCards, ...buildingsWithFavListings]
      .sort((a, b) => new Date(b.createdAt || b.created_at || 0) - new Date(a.createdAt || a.created_at || 0))
  }, [project, user, userFavs])

  // Filter by search + type
  const filteredFavorites = useMemo(() => {
    let filtered = allFavorites

    if (typeFilter !== 'all') {
      const typeMap = { sold: 'Sale', rent: 'Rent' }
      filtered = filtered.filter(p => {
        if (p.status === typeMap[typeFilter]) return true
        // For buildings, check their included apartment listings
        if (p.type === 'Building' && p.apartmentListings?.length) {
          return p.apartmentListings.some(apt => apt.status === typeMap[typeFilter])
        }
        return false
      })
    }

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase()
      filtered = filtered.filter(p =>
        p.title?.toLowerCase().includes(q) ||
        p.name?.toLowerCase().includes(q) ||
        p.ownerName?.toLowerCase().includes(q) ||
        p.type?.toLowerCase().includes(q)
      )
    }

    return filtered
  }, [allFavorites, typeFilter, searchTerm])

  useEffect(() => { setVisibleCount(12) }, [searchTerm, typeFilter])

  const visibleItems = filteredFavorites.slice(0, visibleCount)
  const hasMore = visibleCount < filteredFavorites.length
  const fetchMore = useCallback(() => setVisibleCount(prev => prev + itemsPerPage), [])
  const { sentinelRef } = useInfiniteScroll({ fetchMore, hasMore, isLoading: false })

  const getCardImageIndex = (id) => cardImageIndices[id] || 0
  const nextCardImage = (id, total) => setCardImageIndices(prev => ({ ...prev, [id]: ((prev[id] || 0) + 1) % total }))
  const prevCardImage = (id, total) => setCardImageIndices(prev => ({ ...prev, [id]: ((prev[id] || 0) - 1 + total) % total }))

  // Only individual listing favorites (no building-level favorites)
  const handleRemoveFavorite = (propertyId) => {
    if (user?.role === 'super_admin') return
    toggleFavorite(propertyId, user?.id)
  }

  const cardProps = {
    user,
    isFavorite: (propId) => userFavs.includes(propId),
    onToggleFavorite: handleRemoveFavorite,
    onOpenGallery: () => {},
    onViewOnMap: (p) => navigate(`/map?propertyId=${p.id}`),
    onEdit: canEdit ? onEditListing : () => {},
    onDelete: canEdit ? onDeleteListing : () => {},
    onContract: onContractClick,
    onArchive: onArchiveListing,
    onShowApartments: onShowApartments,
    getCardImageIndex,
    nextCardImage,
    prevCardImage,
    t,
    can,
  }

  return (
    <>
      {/* Header Bar */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 mb-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Title + count */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="p-1.5 bg-red-50 rounded-lg">
            </div>          </div>

          {/* Search */}
          <div className="flex-1 relative w-full">
            <Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder={t('favorites.searchPlaceholder') || 'Search favorites...'}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full ps-9 pe-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
            />
          </div>

          {/* Type Filter */}
          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl shrink-0">
            {[
              { value: 'all', label: t('archive.filterAll') || 'All' },
              { value: 'sold', label: `🏷️ ${t('archive.filterSold') || 'Sale'}` },
              { value: 'rent', label: `🏠 ${t('archive.filterRent') || 'Rent'}` },
            ].map(opt => (
              <button
                key={opt.value}
                onClick={() => setTypeFilter(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  typeFilter === opt.value
                    ? opt.value === 'rent' ? 'bg-blue-500 text-white shadow-sm'
                    : opt.value === 'sold' ? 'bg-emerald-500 text-white shadow-sm'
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
      {allFavorites.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-red-50 rounded-2xl">
            <Heart size={28} className="text-red-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{t('favorites.noFavorites') || 'No Favorites Yet'}</h3>
          <p className="text-sm text-gray-500">{t('favorites.hint') || 'Tap the heart icon on a listing to save it here.'}</p>
        </div>
      ) : filteredFavorites.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl">
            <Search size={28} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{t('actions.noResults') || 'No Results'}</h3>
          <p className="text-sm text-gray-500">{t('favorites.tryDifferentSearch') || 'Try a different search or filter.'}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Grid */}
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

          {/* List */}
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

          <InfiniteScrollSentinel
            sentinelRef={sentinelRef}
            isLoading={false}
            hasMore={hasMore}
            total={filteredFavorites.length}
            loadedCount={visibleItems.length}
          />
        </div>
      )}
    </>
  )
}
