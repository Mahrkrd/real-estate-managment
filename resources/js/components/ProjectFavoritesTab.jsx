import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import PropertyCard from './PropertyCard'
import PropertyListItem from './PropertyListItem'
import Pagination from './Pagination'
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
  const [currentPage, setCurrentPage] = useState(1)
  const [cardImageIndices, setCardImageIndices] = useState({})
  const itemsPerPage = 12

  // Helper: convert a project building into a PropertyCard-compatible Building object
  const buildingToCard = (building, filteredListings) => {
    const activeApts = filteredListings.filter(l => {
      const ls = l.listingStatus || l.listing_status || 'available'
      return ls !== 'archived' && ls !== 'rented'
    })
    const archivedApts = filteredListings.filter(l => {
      const ls = l.listingStatus || l.listing_status || 'available'
      return ls === 'archived' || ls === 'rented'
    })
    return {
      ...building,
      title: building.name,          // PropertyCard reads `title`
      type: 'Building',              // triggers building-specific card layout
      status: 'Sale',                // required non-null for card badge
      price: 0,
      apartmentListings: activeApts, // PropertyCard reads this for unit list
      apartment_listings_count: activeApts.length,
      activeApartmentCount: activeApts.length,
      archivedApartmentCount: archivedApts.length,
      listingStatus: 'available',
    }
  }

  // Compute favorites — mirrors FavoritesPage.computeFavorites() but for project data
  const allFavorites = useMemo(() => {
    if (!project) return []

    // 1) Direct favorited standalone listings (project.listings — not inside a building)
    const directFavListings = (project.listings || [])
      .filter(l => isFavorite(l.id, user?.id))
      .filter(l => {
        const ls = l.listingStatus || l.listing_status || 'available'
        return ls !== 'archived' && ls !== 'rented'
      })

    // 2) Buildings that are directly favorited → show card with ALL their active listings
    const directFavBuildings = (project.buildings || [])
      .filter(b => isFavorite(b.id, user?.id))
      .map(b => buildingToCard(b, b.listings || []))

    // 3) Buildings NOT directly favorited but having favorited listings inside them
    //    → show building card with ONLY the favorited listings
    const buildingsWithFavListings = (project.buildings || [])
      .filter(b => !isFavorite(b.id, user?.id))
      .map(b => {
        const favActive = (b.listings || []).filter(l => {
          if (!isFavorite(l.id, user?.id)) return false
          const ls = l.listingStatus || l.listing_status || 'available'
          return ls !== 'archived' && ls !== 'rented'
        })
        if (favActive.length === 0) return null
        return buildingToCard(b, favActive)
      })
      .filter(Boolean)

    return [...directFavListings, ...directFavBuildings, ...buildingsWithFavListings]
      .sort((a, b) => new Date(b.createdAt || b.created_at || 0) - new Date(a.createdAt || a.created_at || 0))
  }, [project, user, isFavorite])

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

  useEffect(() => { setCurrentPage(1) }, [searchTerm, typeFilter])

  const getCardImageIndex = (id) => cardImageIndices[id] || 0
  const nextCardImage = (id, total) => setCardImageIndices(prev => ({ ...prev, [id]: ((prev[id] || 0) + 1) % total }))
  const prevCardImage = (id, total) => setCardImageIndices(prev => ({ ...prev, [id]: ((prev[id] || 0) - 1 + total) % total }))

  const handleRemoveFavorite = (propertyId) => {
    if (user?.role === 'super_admin') return
    toggleFavorite(propertyId, user?.id)
  }

  const cardProps = {
    user,
    isFavorite,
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

  // Pagination
  const indexOfLast = currentPage * itemsPerPage
  const indexOfFirst = indexOfLast - itemsPerPage
  const paginatedItems = filteredFavorites.slice(indexOfFirst, indexOfLast)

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
              {paginatedItems.map(property => (
                <div key={property.id} className="animate-in fade-in slide-in-from-bottom-3 duration-500 h-full">
                  <PropertyCard property={property} {...cardProps} />
                </div>
              ))}
            </div>
          )}

          {/* List */}
          {viewMode === 'list' && (
            <div className="space-y-4">
              {paginatedItems.map(property => (
                <div key={property.id} className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                  <PropertyListItem property={property} {...cardProps} />
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {filteredFavorites.length > itemsPerPage && (
            <Pagination
              currentPage={currentPage}
              totalItems={filteredFavorites.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          )}
        </div>
      )}
    </>
  )
}
