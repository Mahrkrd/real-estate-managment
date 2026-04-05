import { useState } from 'react'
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
  Maximize2,
  Users,
  Compass,
  ChevronDown,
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
  const [expanded, setExpanded] = useState(false)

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
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 group flex flex-col h-full border border-gray-100/80">
      {/* Image — compact 16:10 ratio */}
      <div className="relative aspect-[16/10] overflow-hidden bg-gray-100">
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
              className="absolute start-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronLeft size={15} className="text-gray-700" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); nextCardImage(property.id, images.length) }}
              className="absolute end-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronRight size={15} className="text-gray-700" />
            </button>
            <div className="absolute bottom-2 start-1/2 -translate-x-1/2 flex gap-1">
              {images.slice(0, 5).map((_, idx) => (
                <span key={idx} className={`w-1.5 h-1.5 rounded-full transition-colors ${idx === currentIndex ? 'bg-white' : 'bg-white/40'}`} />
              ))}
              {images.length > 5 && <span className="text-white text-[10px] ms-0.5">+{images.length - 5}</span>}
            </div>
          </>
        )}

        {/* Top overlay badges */}
        <div className="absolute top-2.5 start-2.5 end-2.5 flex justify-between items-start">
          <div className="flex flex-col gap-1">
            {property.type !== 'Building' && (
              <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full shadow-sm ${property.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                {property.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
              </span>
            )}
            {property.listingStatus === 'rented' && (
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-700 text-white shadow-sm">
                🏠 {t('status.rented')}
              </span>
            )}
            {property.listingStatus === 'archived' && (
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-600 text-white shadow-sm">
                🏷️ {t('status.sold')}
              </span>
            )}
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation()
              if (user?.role !== 'super_admin') onToggleFavorite(property.id)
            }}
            className={`w-7 h-7 flex items-center justify-center rounded-full transition-all ${favorited
              ? 'bg-red-500 text-white'
              : 'bg-white/90 text-gray-500 hover:bg-white hover:text-red-500'
              }`}
          >
            <Heart size={14} className={favorited ? 'fill-current' : ''} />
          </button>
        </div>

        {/* Gallery expand */}
        <button
          onClick={() => onOpenGallery(property.id, currentIndex)}
          className="absolute bottom-2 end-2 w-7 h-7 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <Maximize2 size={12} className="text-gray-700" />
        </button>
      </div>

      {/* Content */}
      <div className="px-3 pt-2.5 pb-3 flex flex-col flex-1">
        {/* Row 1: Title + Type badge */}
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <h3 className="text-sm font-semibold text-gray-900 line-clamp-1 leading-snug flex-1 min-w-0">{property.title}</h3>
          <span className="text-[9px] font-semibold text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded-md border border-gray-100 uppercase tracking-tight flex-shrink-0 whitespace-nowrap">
            {t(`property.${property.type?.toLowerCase()}`)}
          </span>
        </div>

        {/* Parent Building badge */}
        {property.parentListing?.title && (
          <div className="flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50/80 border border-blue-100 rounded-md px-1.5 py-0.5 mb-1.5 w-fit max-w-full">
            <Building size={9} className="flex-shrink-0" />
            <span className="truncate font-medium">{property.parentListing.title}</span>
          </div>
        )}

        {/* Row 2: Price */}
        <div className="flex items-baseline gap-1 mb-2">
          <span className="text-base font-bold text-gray-900 leading-none">${property.price?.toLocaleString()}</span>
          {property.type !== 'Building' && property.status === 'Rent' && (
            <span className="text-[10px] text-gray-400">/{t('listings.monthAbbr')}</span>
          )}
        </div>

        {/* Row 3: Key info chips — always visible */}
        <div className="flex items-center gap-1.5 flex-wrap mb-2">
          {/* Owner chip */}
          <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5 max-w-[140px]">
            <Users size={10} className="text-gray-400 flex-shrink-0" />
            <span className="truncate font-medium">{property.ownerName || '—'}</span>
          </span>
          {/* Facing chip */}
          {property.facing && (
            <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5">
              <Compass size={10} className="text-gray-400" />
              <span className="font-medium">{property.facing}</span>
            </span>
          )}
          {/* Building apartment count */}
          {property.type === 'Building' && (property.activeApartmentCount > 0 || property.archivedApartmentCount > 0) && (
            <span className="inline-flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 border border-blue-100 rounded-md px-1.5 py-0.5">
              <Building size={10} /> {property.activeApartmentCount || 0} {t('status.active').toLowerCase()}
            </span>
          )}
        </div>

        {/* Managed By (Super Admin ONLY) */}
        {user?.role === 'super_admin' && adminMap && (
          <div className="flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50/60 border border-blue-100/60 rounded-md px-1.5 py-0.5 mb-2">
            <Users size={10} className="text-blue-400 flex-shrink-0" />
            <span className="font-medium truncate">{adminMap[property.addedBy] || t('messages.system')}</span>
          </div>
        )}

        {/* Expandable detail section */}
        {expanded && (
          <div className="border-t border-gray-100 pt-2 mb-2 space-y-1.5">
            {/* Stats row */}
            <div className="flex items-center gap-2 flex-wrap text-[11px] text-gray-600">
              {property.type !== 'Building' && property.bedrooms > 0 && (
                <span className="flex items-center gap-1"><Bed size={12} className="text-gray-400" /> {property.bedrooms} {t('property.beds')}</span>
              )}
              {property.type !== 'Building' && property.bathrooms > 0 && (
                <span className="flex items-center gap-1"><Bath size={12} className="text-gray-400" /> {property.bathrooms} {t('property.baths')}</span>
              )}
              {property.area > 0 && (
                <span className="flex items-center gap-1"><Square size={12} className="text-gray-400" /> {property.area}m²</span>
              )}
            </div>

            {/* Location */}
            <div className="flex items-center gap-1 text-[11px] text-gray-500">
              <MapPin size={11} className="text-gray-300 flex-shrink-0" />
              <span className="truncate">{property.city || property.parentListing?.city || `${property.lat?.toFixed(2)}, ${property.lng?.toFixed(2)}`}</span>
            </div>

            {/* Owner phone */}
            <div className="flex items-center gap-1 text-[11px]">
              <span className="text-gray-400">{t('property.phone')}:</span>
              <span className="font-medium text-primary">{property.ownerPhone}</span>
            </div>

            {/* Building sub-unit breakdown */}
            {property.type === 'Building' && property.apartmentListings && property.apartmentListings.length > 0 && (() => {
              const activeApts = property.apartmentListings.filter(a => a.listingStatus !== 'archived' && a.listingStatus !== 'rented')
              const saleCount = activeApts.filter(a => a.status === 'Sale').length
              const rentCount = activeApts.filter(a => a.status === 'Rent').length
              return (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {saleCount > 0 && <span className="text-[10px] px-1.5 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded font-medium">{saleCount} {t('property.sale')}</span>}
                  {rentCount > 0 && <span className="text-[10px] px-1.5 py-0.5 bg-blue-50 text-blue-600 border border-blue-100 rounded font-medium">{rentCount} {t('property.rent')}</span>}
                  {property.archivedApartmentCount > 0 && <span className="text-[10px] px-1.5 py-0.5 bg-rose-50 text-rose-600 border border-rose-100 rounded font-medium">{property.archivedApartmentCount} {t('status.sold').toLowerCase()}</span>}
                </div>
              )
            })()}
          </div>
        )}

        {/* Actions — always at bottom */}
        <div className="mt-auto space-y-1.5">
          {/* Building apartments button */}
          {property.type === 'Building' && onShowApartments && (
            <button
              onClick={(e) => { e.stopPropagation(); onShowApartments(property); }}
              className="w-full px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all flex items-center justify-center gap-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
            >
              <Building size={12} />
              <span>{t('property.viewDepartments')} ({property.activeApartmentCount || 0})</span>
            </button>
          )}

          {/* Icon action row */}
          <div className="flex items-center gap-1 justify-end">
            {/* Eye → expand details */}
            <button
              onClick={(e) => { e.stopPropagation(); setExpanded(v => !v); }}
              className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all ${expanded ? 'text-primary bg-primary/10' : 'text-gray-400 hover:text-primary hover:bg-gray-100'}`}
              title={t('actions.viewDetails') || 'View details'}
            >
              {expanded ? <ChevronDown size={14} /> : <Eye size={13} />}
            </button>
            {/* MapPin → view on map */}
            <button
              onClick={(e) => { e.stopPropagation(); onViewOnMap(property); }}
              className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-100 rounded-lg transition-all"
              title={t('tooltips.viewOnMap')}
            >
              <MapPin size={13} />
            </button>
            {user?.role !== 'super_admin' && (
              <>
                {onEdit && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onEdit(property); }}
                    className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                    title={t('actions.edit')}
                  >
                    <Edit size={13} />
                  </button>
                )}
                {onDelete && property.type !== 'Building' && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onDelete(property.id); }}
                    className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    title={t('actions.delete')}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </>
            )}
          </div>

          {/* Contract button */}
          {user?.role !== 'super_admin' && property.type !== 'Building' && onContract && (
            <button
              onClick={(e) => { e.stopPropagation(); onContract(property); }}
              className={`w-full px-3 py-2 rounded-xl text-[11px] font-semibold transition-all flex items-center justify-center gap-1.5 ${
                property.status === 'Rent'
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20'
                  : 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm shadow-emerald-500/20'
              }`}
            >
              {property.status === 'Rent' ? <Home size={13} /> : <ShoppingBag size={13} />}
              <span>{property.status === 'Rent' ? t('property.rentContract') : t('property.saleContract')}</span>
            </button>
          )}
        </div>

        {/* Admin Badge - Super Admin */}
        {user?.role === 'super_admin' && adminMap && adminMap[property.addedBy] && (
          <button
            onClick={(e) => { e.stopPropagation(); }}
            className="mt-1.5 w-full flex items-center justify-center gap-1 text-[10px] py-1 bg-gray-50 text-gray-500 rounded-lg hover:bg-gray-100 transition-colors border border-gray-100"
          >
            <Users size={10} />
            <span className="truncate">{adminMap[property.addedBy]}</span>
          </button>
        )}
      </div>
    </div>
  )
}
