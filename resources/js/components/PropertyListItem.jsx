import {
  Building,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Heart,
  Bed,
  Bath,
  Square,
  Calendar,
  Eye,
  Edit,
  Trash2,
  ShoppingBag,
  Home,
  Users,
  Archive
} from 'lucide-react'

export default function PropertyListItem({
  property,
  user,
  isFavorite,
  onToggleFavorite,
  onOpenGallery,
  onViewOnMap,
  onEdit,
  onDelete,
  onContract,
  onArchive,
  getCardImageIndex,
  nextCardImage,
  prevCardImage,
  adminMap,
  t,
  can,
}) {
  // Ensure images is always an array
  let images = []
  if (Array.isArray(property.images) && property.images.length > 0) {
    images = property.images
  } else if (property.image) {
    images = [property.image]
  }
  const currentIndex = getCardImageIndex(property.id)
  const currentImage = images[currentIndex] || images[0]
  const favorited = isFavorite(property.id, user?.id) && user?.role !== 'super_admin'

  return (
    <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-4 flex flex-col sm:flex-row gap-4">
      {/* Image */}
      <div className="relative flex-shrink-0 w-full sm:w-48 h-40 sm:h-32 rounded-lg overflow-hidden bg-gray-100 group">
        <img
          src={currentImage || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" fill="%23d1d5db" viewBox="0 0 24 24"%3E%3Cpath d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/%3E%3C/svg%3E'}
          alt={property.title}
          className="w-full h-full object-cover cursor-pointer"
          onClick={() => onOpenGallery(property.id, currentIndex)}
        />
        {images.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); prevCardImage(property.id, images.length) }}
              className="absolute start-1 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-white/90 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); nextCardImage(property.id, images.length) }}
              className="absolute end-1 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-white/90 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronRight size={14} />
            </button>
            <span className="absolute bottom-1 start-1/2 -translate-x-1/2 text-xs bg-black/60 text-white px-2 py-0.5 rounded-full">
              {currentIndex + 1}/{images.length}
            </span>
          </>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          {property.type !== 'Building' && (
            <span className={`px-2 py-0.5 text-xs font-medium rounded ${property.status === 'Sale' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
              }`}>
              {property.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
            </span>
          )}
          <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600 rounded">{t(`property.${property.type?.toLowerCase()}`)}</span>
          {/* RENTED / SOLD badge for list view */}
          {property.listingStatus === 'rented' && (
            <span className="px-2 py-0.5 text-xs font-bold rounded bg-blue-700 text-white">🏠 {t('status.rented')}</span>
          )}
          {property.listingStatus === 'archived' && (
            <span className="px-2 py-0.5 text-xs font-bold rounded bg-red-600 text-white">🏷️ {t('status.sold')}</span>
          )}
        </div>

        <h3 className="font-semibold text-gray-900 mb-1 line-clamp-1">{property.title}</h3>

        {/* Parent Building badge — shown when this is an apartment inside a building */}
        {property.parentListing?.title && (
          <div className="flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 border border-blue-100 rounded-md px-1.5 py-0.5 mb-1 w-fit">
            <Building size={10} className="flex-shrink-0" />
            <span className="font-medium">{property.parentListing.title}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mb-2">
          {property.type !== 'Building' && property.bedrooms > 0 && <span className="flex items-center gap-1"><Bed size={14} /> {property.bedrooms} {t('property.beds')}</span>}
          {property.type !== 'Building' && property.bathrooms > 0 && <span className="flex items-center gap-1"><Bath size={14} /> {property.bathrooms} {t('property.baths')}</span>}
          {property.area > 0 && <span className="flex items-center gap-1"><Square size={14} /> {property.area}m²</span>}
          {property.yearBuilt && <span className="flex items-center gap-1"><Calendar size={14} /> {property.yearBuilt}</span>}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-xl font-bold text-gray-900">
              {property.type !== 'Building' ? (
                <>
                  ${property.price.toLocaleString()}
                  {property.status === 'Rent' && <span className="text-sm font-normal text-gray-500">{t('property.month')}</span>}
                </>
              ) : (
                <>${property.price.toLocaleString()}</>
              )}
            </span>

            <div className="flex items-center gap-3 ps-4 border-is border-gray-200">
              <div className="flex flex-col">
                <span className="text-xs text-gray-500 uppercase font-semibold">{t('property.owner')}</span>
                <span className="text-sm font-bold text-gray-900">{property.ownerName}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-gray-500 uppercase font-semibold">{t('property.phone')}</span>
                <span className="text-sm font-bold text-primary">{property.ownerPhone}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={(e) => { e.stopPropagation(); if (user?.role !== 'super_admin') onToggleFavorite(property.id) }}
              className={`p-2 rounded-lg transition-colors ${favorited ? 'text-red-500 bg-red-50' : 'text-gray-400 hover:text-red-500 hover:bg-red-50'}`}
            >
              <Heart size={16} className={favorited ? 'fill-current' : ''} />
            </button>
            <button onClick={() => onViewOnMap(property)} className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-all">
              <Eye size={15} />
            </button>
            {user?.role !== 'super_admin' && (
              <>
                {onEdit && (
                  <button onClick={() => onEdit(property)} className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all" title={t('actions.edit')}>
                    <Edit size={15} />
                  </button>
                )}
                {onContract && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onContract(property) }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      property.status === 'Rent'
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'bg-emerald-500 text-white hover:bg-emerald-600'
                    }`}
                  >
                    {property.status === 'Rent' ? <Home size={14} /> : <ShoppingBag size={14} />}
                    <span>{property.status === 'Rent' ? t('property.rent') : t('property.sale')}</span>
                  </button>
                )}
                {onDelete && property.type !== 'Building' && (
                  <button onClick={() => onDelete(property.id)} className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
                    <Trash2 size={15} />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
