import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import PropertyCard from './PropertyCard'
import Pagination from './Pagination'
import {
  Heart,
  Search,
  LayoutGrid,
  List,
  Home,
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

  // Compute favorites with building grouping (mirrors FavoritesPage logic)
  const allFavorites = useMemo(() => {
    if (!project) return []

    // 1) Direct favorited listings (non-building listings in project)
    const directFavListings = (project.listings || [])
      .filter(l => isFavorite(l.id, user?.id))
      .filter(l => {
        const ls = l.listingStatus || l.listing_status || 'active'
        return ls !== 'archived' && ls !== 'rented'
      })

    // 2) Buildings that are directly favorited → show with only active apartments
    const directFavBuildings = (project.buildings || [])
      .filter(b => isFavorite(b.id, user?.id))
      .map(b => {
        const apts = b.apartmentListings || b.apartment_listings || []
        const activeApts = apts.filter(a => {
          const ls = a.listingStatus || a.listing_status || 'active'
          return ls !== 'archived' && ls !== 'rented'
        })
        return {
          ...b,
          type: 'Building',
          apartmentListings: activeApts,
          apartment_listings_count: activeApts.length,
          activeApartmentCount: activeApts.length,
        }
      })

    // 3) Buildings NOT directly favorited but having favorited apartments
    const buildingsWithFavApts = (project.buildings || [])
      .filter(b => !isFavorite(b.id, user?.id))
      .map(b => {
        const apts = b.apartmentListings || b.apartment_listings || []
        const favActiveApts = apts.filter(apt => {
          if (!isFavorite(apt.id, user?.id)) return false
          const ls = apt.listingStatus || apt.listing_status || 'active'
          return ls !== 'archived' && ls !== 'rented'
        })
        if (favActiveApts.length === 0) return null
        return {
          ...b,
          type: 'Building',
          apartmentListings: favActiveApts,
          apartment_listings_count: favActiveApts.length,
          activeApartmentCount: favActiveApts.length,
        }
      })
      .filter(Boolean)

    return [...directFavListings, ...directFavBuildings, ...buildingsWithFavApts]
      .sort((a, b) => new Date(b.createdAt || b.created_at || 0) - new Date(a.createdAt || a.created_at || 0))
  }, [project, user, isFavorite])

  // Filter by search + type
  const filteredFavorites = useMemo(() => {
    let filtered = allFavorites

    if (typeFilter !== 'all') {
      const typeMap = { sold: 'Sale', rent: 'Rent' }
      filtered = filtered.filter(p => {
        if (p.status === typeMap[typeFilter]) return true
        if (p.type === 'Building' && p.apartmentListings?.length) {
          return p.apartmentListings.some(apt =>
            isFavorite(apt.id, user?.id) && apt.status === typeMap[typeFilter]
          )
        }
        return false
      })
    }

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase()
      filtered = filtered.filter(p =>
        p.title?.toLowerCase().includes(q) ||
        p.ownerName?.toLowerCase().includes(q) ||
        p.name?.toLowerCase().includes(q) ||
        p.type?.toLowerCase().includes(q)
      )
    }

    return filtered
  }, [allFavorites, typeFilter, searchTerm, isFavorite, user])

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
              <Heart size={16} className="text-red-500 fill-red-500" />
            </div>
            <span className="text-sm font-bold text-gray-900">{allFavorites.length}</span>
            <span className="text-xs text-gray-500">{t('favorites.title') || 'Favorites'}</span>
          </div>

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
            <div className="space-y-3">
              {paginatedItems.map(property => {
                const images = property.images || [property.image]
                return (
                  <div key={property.id} className="bg-white rounded-xl p-3 shadow-sm hover:shadow-md transition-shadow flex gap-3 items-center">
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                      {images[0] ? (
                        <img src={images[0]} alt={property.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center"><Home size={20} className="text-gray-300" /></div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-gray-900 truncate">{property.title || property.name}</h4>
                      <p className="text-xs text-gray-500">{property.ownerName} {property.type === 'Building' ? `• ${property.apartmentListings?.length || 0} units` : ''}</p>
                      <p className="text-sm font-bold text-primary">${(property.price || 0).toLocaleString()}</p>
                    </div>
                    <button
                      onClick={() => handleRemoveFavorite(property.id)}
                      className="w-8 h-8 flex items-center justify-center rounded-full bg-red-500 text-white shrink-0"
                    >
                      <Heart size={14} className="fill-current" />
                    </button>
                  </div>
                )
              })}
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
