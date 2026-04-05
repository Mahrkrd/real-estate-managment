import {
  Building,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Heart,
  Bed,
  Bath,
  Square,
  Eye,
  Edit,
  Trash2,
  ShoppingBag,
  Home,
  CheckCircle,
  Maximize2,
  Users,
  Archive
} from 'lucide-react'

export default function PropertyCard({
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
  onShowApartments,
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
    <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 group flex flex-col h-full">
      {/* Image Section */}
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
        <img
          src={currentImage || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" fill="%23d1d5db" viewBox="0 0 24 24"%3E%3Cpath d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/%3E%3C/svg%3E'}
          alt={property.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
          onClick={() => onOpenGallery(property.id, currentIndex)}
        />

        {/* Image Navigation */}
        {images.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); prevCardImage(property.id, images.length) }}
              className="absolute start-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronLeft size={18} className="text-gray-700" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); nextCardImage(property.id, images.length) }}
              className="absolute end-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronRight size={18} className="text-gray-700" />
            </button>
            {/* Dot Indicators */}
            <div className="absolute bottom-3 start-1/2 -translate-x-1/2 flex gap-1">
              {images.slice(0, 5).map((_, idx) => (
                <span key={idx} className={`w-1.5 h-1.5 rounded-full transition-colors ${idx === currentIndex ? 'bg-white' : 'bg-white/50'}`} />
              ))}
              {images.length > 5 && <span className="text-white text-xs ms-1">+{images.length - 5}</span>}
            </div>
          </>
        )}

        {/* Top Actions */}
        <div className="absolute top-3 start-3 end-3 flex justify-between items-start">
          <div className="flex flex-col gap-1">
            {property.type !== 'Building' && (
              <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${property.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                {property.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
              </span>
            )}
            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-900/70 backdrop-blur-sm text-white flex items-center gap-1">
              <CheckCircle size={10} /> {t('status.active')}
            </span>
            {/* RENTED / SOLD status overlay */}
            {property.listingStatus === 'rented' && (
              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-blue-700 text-white flex items-center gap-1 shadow">
                🏠 {t('status.rented')}
              </span>
            )}
            {property.listingStatus === 'archived' && (
              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-red-600 text-white flex items-center gap-1 shadow">
                🏷️ {t('status.sold')}
              </span>
            )}
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation()
              if (user?.role !== 'super_admin') onToggleFavorite(property.id)
            }}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${favorited
              ? 'bg-red-500 text-white'
              : 'bg-white/90 text-gray-600 hover:bg-white hover:text-red-500'
              }`}
          >
            <Heart size={16} className={favorited ? 'fill-current' : ''} />
          </button>
        </div>

        {/* Expand Button */}
        <button
          onClick={() => onOpenGallery(property.id, currentIndex)}
          className="absolute bottom-3 end-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <Maximize2 size={14} className="text-gray-700" />
        </button>
      </div>

      {/* Content Section */}
      <div className="p-2 sm:p-3 flex flex-col flex-1 bg-white">
        {/* Price & Type */}
        <div className="flex items-baseline justify-between mb-1.5 flex-wrap gap-1">
          <div className="flex items-baseline gap-1">
            {property.type !== 'Building' ? (
              <>
                <span className="text-base sm:text-[17px] 2xl:text-xl font-bold text-gray-900 leading-tight">${property.price.toLocaleString()}</span>
                {property.status === 'Rent' && <span className="text-[10px] 2xl:text-xs text-gray-500">/{t('listings.monthAbbr')}</span>}
              </>
            ) : (
              <span className="text-base sm:text-[17px] 2xl:text-xl font-bold text-gray-900 leading-tight">${property.price.toLocaleString()}</span>
            )}
          </div>
          <span className="text-[9px] 2xl:text-[11px] font-semibold text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100 uppercase tracking-tight">{t(`property.${property.type?.toLowerCase()}`)}</span>
        </div>

        {/* Title */}
        <h3 className="text-[13px] 2xl:text-base font-bold text-gray-900 mb-1 line-clamp-1 leading-tight">{property.title}</h3>

        {/* Parent Building badge — shown when this is an apartment inside a building */}
        {property.parentListing?.title && (
          <div className="flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 border border-blue-100 rounded-md px-1.5 py-0.5 mb-1 truncate">
            <Building size={10} className="flex-shrink-0" />
            <span className="truncate font-medium">{property.parentListing.title}</span>
          </div>
        )}

        {/* Location */}
        <div className="flex items-center text-[11px] 2xl:text-[13px] text-gray-500 mb-2 truncate">
          <MapPin className="me-1 flex-shrink-0 text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
          <span className="truncate">{property.city || property.parentListing?.city || `${property.lat?.toFixed(2)}, ${property.lng?.toFixed(2)}`}</span>
        </div>

        {/* Quick Stats */}
        <div className="flex items-center gap-3 text-[11px] 2xl:text-[13px] text-gray-600 mb-1.5">
          {property.type !== 'Building' && property.bedrooms > 0 && (
            <div className="flex items-center gap-1">
              <Bed className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
              <span>{property.bedrooms}</span>
            </div>
          )}
          {property.type !== 'Building' && property.bathrooms > 0 && (
            <div className="flex items-center gap-1">
              <Bath className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
              <span>{property.bathrooms}</span>
            </div>
          )}
          {property.type === 'Building' && (property.activeApartmentCount > 0 || property.archivedApartmentCount > 0) && (
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1">
                <Building className="text-blue-400 w-3 h-3 2xl:w-4 2xl:h-4" />
                <span className="font-medium">{property.activeApartmentCount || 0} {t('status.active').toLowerCase()}</span>
              </div>
              {property.archivedApartmentCount > 0 && (
                <div className="flex items-center gap-1 text-rose-500">
                  <span className="font-medium">{property.archivedApartmentCount} {t('status.sold').toLowerCase()}</span>
                </div>
              )}
              {property.apartmentListings && property.apartmentListings.length > 0 && (() => {
                const activeApts = property.apartmentListings.filter(a => a.listingStatus !== 'archived' && a.listingStatus !== 'rented')
                const saleCount = activeApts.filter(a => a.status === 'Sale').length
                const rentCount = activeApts.filter(a => a.status === 'Rent').length
                return (
                  <>
                    {saleCount > 0 && <span className="text-[10px] px-1.5 py-0.5 bg-emerald-50 text-emerald-600 rounded font-bold">{saleCount} {t('property.sale')}</span>}
                    {rentCount > 0 && <span className="text-[10px] px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded font-bold">{rentCount} {t('property.rent')}</span>}
                  </>
                )
              })()}
            </div>
          )}
        </div>

        {/* Area Row - Dedicated for clarity */}
        {property.area > 0 && (
          <div className="flex items-center gap-1 text-[11px] 2xl:text-[13px] text-gray-600 mb-2.5 pb-2 border-b border-gray-50">
            <Square className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
            <span className="font-medium">{property.area}m&sup2;</span>
          </div>
        )}

        {/* Managed By Info (Super Admin ONLY) */}
        {user?.role === 'super_admin' && adminMap && (
          <div className="mb-2 px-1.5 py-1 bg-blue-50/50 rounded-lg border border-blue-100/50 flex items-center gap-1.5">
            <span className="text-[10px] 2xl:text-xs font-black text-blue-700 uppercase tracking-tight truncate flex items-center gap-1">
              <Users size={12} className="text-blue-500" />
              {adminMap[property.addedBy] || t('messages.system')}
            </span>
          </div>
        )}

        {/* Owner Info - Full Name Visibility */}
        <div className="mb-3 bg-gray-50/50 p-1.5 rounded-lg border border-gray-100/50">
          <div className="flex items-start gap-1.5 mb-0.5">
            <div className="w-1.5 h-1.5 2xl:w-2 2xl:h-2 rounded-full bg-primary/40 mt-1 flex-shrink-0"></div>
            <p className="text-[11px] 2xl:text-[13px] font-bold text-gray-900 leading-tight break-words">{property.ownerName}</p>
          </div>
          <p className="text-[10px] 2xl:text-xs text-primary font-medium ps-3">{property.ownerPhone}</p>
        </div>

        {/* Actions */}
        <div className="mt-auto space-y-1.5">
          {/* Show Apartments Button */}
          {property.type === 'Building' && onShowApartments && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onShowApartments(property);
              }}
              className="w-full px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
            >
              <Building size={14} />
              <span>{ t('property.viewDepartments')} ({property.activeApartmentCount || 0})</span>
            </button>
          )}

          {/* Icon Row: View, Edit, Delete */}
          <div className="flex gap-1.5 items-center justify-end">
            <button
              onClick={(e) => { e.stopPropagation(); onViewOnMap(property); }}
              className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-all"
              title={t('tooltips.viewOnMap')}
            >
              <Eye size={14} />
            </button>
            {user?.role !== 'super_admin' && (
              <>
                {onEdit && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onEdit(property); }}
                    className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                    title={t('actions.edit')}
                  >
                    <Edit size={14} />
                  </button>
                )}
                {onDelete && property.type !== 'Building' && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onDelete(property.id); }}
                    className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    title={t('actions.delete')}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </>
            )}
          </div>

          {/* Contract / Archive Button — full width, same as department cards */}
          {user?.role !== 'super_admin' && property.type !== 'Building' && onContract && (
            <button
              onClick={(e) => { e.stopPropagation(); onContract(property); }}
              className={`w-full px-3 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                property.status === 'Rent'
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/25'
                  : 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm shadow-emerald-500/25'
              }`}
            >
              {property.status === 'Rent' ? <Home size={15} /> : <ShoppingBag size={15} />}
              <span>{property.status === 'Rent' ? t('property.rentContract') : t('property.saleContract')}</span>
            </button>
          )}
        </div>

        {/* Admin Badge - For Super Admin */}
        {user?.role === 'super_admin' && adminMap && adminMap[property.addedBy] && (
          <button
            onClick={(e) => { e.stopPropagation(); /* router navigation handled by parent */ }}
            className="mt-2 w-full flex items-center justify-center gap-1 text-[9px] py-1 bg-gray-50 text-gray-500 rounded hover:bg-gray-100 transition-colors border border-gray-100"
          >
            <Users size={10} />
            <span className="truncate">{adminMap[property.addedBy]}</span>
          </button>
        )}
      </div>
    </div>
  )
}
