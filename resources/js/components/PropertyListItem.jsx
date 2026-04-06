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
  Calendar,
  Eye,
  Edit,
  Trash2,
  ShoppingBag,
  Home,
  Users,
  Compass,
  ChevronDown,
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
  isRtl = false,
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
    <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all p-3 flex flex-col sm:flex-row gap-3 border border-gray-100/80">
      {/* Image — smaller */}
      <div className="relative flex-shrink-0 w-full sm:w-40 h-32 sm:h-28 rounded-lg overflow-hidden bg-gray-100 group">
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
              <ChevronLeft size={14} className={`${isRtl ? 'rotate-180' : ''}`} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); nextCardImage(property.id, images.length) }}
              className="absolute end-1 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-white/90 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronRight size={14} className={`${isRtl ? 'rotate-180' : ''}`} />
            </button>
            <span className={`absolute bottom-1 start-1/2 text-[10px] bg-black/60 text-white px-1.5 py-0.5 rounded-full ${isRtl ? 'translate-x-1/2' : '-translate-x-1/2'}`}>
              {currentIndex + 1}/{images.length}
            </span>
          </>
        )}
        {/* Status badge on image */}
        {property.type !== 'Building' && (
          <span className={`absolute top-1.5 start-1.5 px-1.5 py-0.5 text-[10px] font-semibold rounded-full ${property.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
            {property.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Row 1: Title + type + status badges */}
        <div className="flex flex-wrap items-center gap-1.5 mb-1">
          <h3 className="text-sm font-semibold text-gray-900 line-clamp-1">{property.title}</h3>
          <span className="text-[9px] font-semibold text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded-md border border-gray-100 uppercase tracking-tight">{t(`property.${property.type?.toLowerCase()}`)}</span>
          {property.listingStatus === 'rented' && (
            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-blue-700 text-white">🏠 {t('status.rented')}</span>
          )}
          {property.listingStatus === 'archived' && (
            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-red-600 text-white">🏷️ {t('status.sold')}</span>
          )}
        </div>

        {/* Parent Building badge */}
        {property.parentListing?.title && (
          <div className="flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 border border-blue-100 rounded-md px-1.5 py-0.5 mb-1 w-fit">
            <Building size={9} className="flex-shrink-0" />
            <span className="font-medium">{property.parentListing.title}</span>
          </div>
        )}

        {/* Row 2: Price + owner chip + facing chip */}
        <div className="flex items-center gap-2 flex-wrap mb-1.5">
          <span className="text-base font-bold text-gray-900">${property.price?.toLocaleString()}{property.type !== 'Building' && property.status === 'Rent' ? <span className="text-[10px] font-normal text-gray-400 ms-0.5">/{t('listings.monthAbbr')}</span> : null}</span>

          <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5">
            <Users size={10} className="text-gray-400" />
            <span className="font-medium truncate max-w-[120px]">{property.ownerName || '—'}</span>
          </span>

          {property.facing && (
            <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5">
              <Compass size={10} className="text-gray-400" />
              <span className="font-medium">{property.facing}</span>
            </span>
          )}

          {/* Managed By (Super Admin) */}
          {user?.role === 'super_admin' && adminMap && (
            <span className="inline-flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 border border-blue-100 rounded-md px-1.5 py-0.5">
              <Users size={10} className="text-blue-400" />
              <span className="font-medium">{adminMap[property.addedBy] || t('messages.system')}</span>
            </span>
          )}
        </div>

        {/* Expandable details */}
        {expanded && (
          <div className="border-t border-gray-100 pt-1.5 mb-1.5 space-y-1">
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-500">
              {property.type !== 'Building' && property.bedrooms > 0 && <span className="flex items-center gap-1"><Bed size={13} className="text-gray-400" /> {property.bedrooms} {t('property.beds')}</span>}
              {property.type !== 'Building' && property.bathrooms > 0 && <span className="flex items-center gap-1"><Bath size={13} className="text-gray-400" /> {property.bathrooms} {t('property.baths')}</span>}
              {property.area > 0 && <span className="flex items-center gap-1"><Square size={13} className="text-gray-400" /> {property.area}m²</span>}
              {property.yearBuilt && <span className="flex items-center gap-1"><Calendar size={13} className="text-gray-400" /> {property.yearBuilt}</span>}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-gray-500">
              <MapPin size={11} className="text-gray-300 flex-shrink-0" />
              <span className="truncate">{property.city || property.parentListing?.city || `${property.lat?.toFixed(2)}, ${property.lng?.toFixed(2)}`}</span>
            </div>
            <div className="flex items-center gap-1 text-[11px]">
              <span className="text-gray-400">{t('property.phone')}:</span>
              <span className="font-medium text-primary">{property.ownerPhone}</span>
            </div>
          </div>
        )}

        {/* Actions row */}
        <div className="flex items-center justify-end gap-1 mt-auto">
          <button
            onClick={(e) => { e.stopPropagation(); if (user?.role !== 'super_admin') onToggleFavorite(property.id) }}
            className={`p-1.5 rounded-lg transition-colors ${favorited ? 'text-red-500 bg-red-50' : 'text-gray-400 hover:text-red-500 hover:bg-red-50'}`}
          >
            <Heart size={14} className={favorited ? 'fill-current' : ''} />
          </button>
          {/* Eye → expand details */}
          <button
            onClick={(e) => { e.stopPropagation(); setExpanded(v => !v); }}
            className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all ${expanded ? 'text-primary bg-primary/10' : 'text-gray-400 hover:text-primary hover:bg-gray-100'}`}
            title={t('actions.viewDetails') || 'View details'}
          >
            {expanded ? <ChevronDown size={14} /> : <Eye size={13} />}
          </button>
          {/* MapPin → view on map */}
          <button onClick={() => onViewOnMap(property)} className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-100 rounded-lg transition-all" title={t('tooltips.viewOnMap')}>
            <MapPin size={13} />
          </button>
          {user?.role !== 'super_admin' && (
            <>
              {onEdit && (
                <button onClick={() => onEdit(property)} className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all" title={t('actions.edit')}>
                  <Edit size={13} />
                </button>
              )}
              {onContract && (
                <button
                  onClick={(e) => { e.stopPropagation(); onContract(property) }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all flex items-center gap-1 ${
                    property.status === 'Rent'
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-emerald-500 text-white hover:bg-emerald-600'
                  }`}
                >
                  {property.status === 'Rent' ? <Home size={12} /> : <ShoppingBag size={12} />}
                  <span>{property.status === 'Rent' ? t('property.rent') : t('property.sale')}</span>
                </button>
              )}
              {onDelete && property.type !== 'Building' && (
                <button onClick={() => onDelete(property.id)} className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
                  <Trash2 size={13} />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
