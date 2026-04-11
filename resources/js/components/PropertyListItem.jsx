import { useState } from 'react'
import { createPortal } from 'react-dom'
import { getTypeColor, hexToRgba } from '../utils/listingTypeColors'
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
  X,
  Phone,
  Plus,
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
  onShowApartments,
  onCreateListing,
  onViewListings,
  getCardImageIndex,
  nextCardImage,
  prevCardImage,
  adminMap,
  t,
  can,
  isRtl = false,
}) {
  const [showModal, setShowModal] = useState(false)

  const typeColor = getTypeColor(property.type)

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

  // Build subunit counts for buildings
  let saleCount = 0, rentCount = 0
  if (property.type === 'Building' && property.apartmentListings?.length > 0) {
    const activeApts = property.apartmentListings.filter(a => a.listingStatus !== 'archived' && a.listingStatus !== 'rented')
    saleCount = activeApts.filter(a => a.status === 'Sale').length
    rentCount = activeApts.filter(a => a.status === 'Rent').length
  }

  const DetailModal = () => createPortal(
    <div
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-[99999] p-4"
      onClick={() => setShowModal(false)}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal header with image */}
        <div className="relative aspect-[16/9] overflow-hidden bg-gray-100">
          <img
            src={currentImage || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" fill="%23d1d5db" viewBox="0 0 24 24"%3E%3Cpath d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/%3E%3C/svg%3E'}
            alt={property.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-2.5 start-2.5 flex flex-col gap-1">
            {property.type !== 'Building' && (
              <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full shadow-sm ${property.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                {property.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
              </span>
            )}
            {property.listingStatus === 'rented' && (
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-700 text-white shadow-sm">🏠 {t('status.rented')}</span>
            )}
            {property.listingStatus === 'archived' && (
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-600 text-white shadow-sm">🏷️ {t('status.sold')}</span>
            )}
          </div>
          <button
            onClick={() => setShowModal(false)}
            className="absolute top-2.5 end-2.5 w-7 h-7 flex items-center justify-center bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors"
          >
            <X size={14} />
          </button>
        </div>

        {/* Modal body */}
        <div className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-bold text-gray-900 leading-snug flex-1">{property.title}</h3>
            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight flex-shrink-0" style={{ color: typeColor, backgroundColor: hexToRgba(typeColor, 0.08), borderColor: hexToRgba(typeColor, 0.25) }}>
              {t(`property.${property.type?.toLowerCase()}`)}
            </span>
          </div>

          {property.parentListing?.title && (
            <div className="flex items-center gap-1 text-[11px] text-blue-600 bg-blue-50 border border-blue-100 rounded-md px-2 py-1 w-fit">
              <Building size={10} className="flex-shrink-0" />
              <span className="font-medium">{property.parentListing.title}</span>
            </div>
          )}

          {/* Price — buildings have no price */}
          {property.type !== 'Building' && (
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-bold text-gray-900">${property.price?.toLocaleString()}</span>
              {property.status === 'Rent' && (
                <span className="text-xs text-gray-400">/{t('listings.monthAbbr')}</span>
              )}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            {property.type !== 'Building' && property.bedrooms > 0 && (
              <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                <Bed size={16} className="text-gray-400 mb-1" />
                <span className="text-sm font-bold text-gray-900">{property.bedrooms}</span>
                <span className="text-[10px] text-gray-500">{t('property.beds')}</span>
              </div>
            )}
            {property.type !== 'Building' && property.bathrooms > 0 && (
              <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                <Bath size={16} className="text-gray-400 mb-1" />
                <span className="text-sm font-bold text-gray-900">{property.bathrooms}</span>
                <span className="text-[10px] text-gray-500">{t('property.baths')}</span>
              </div>
            )}
            {property.area > 0 && (
              <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                <Square size={16} className="text-gray-400 mb-1" />
                <span className="text-sm font-bold text-gray-900">{property.area}</span>
                <span className="text-[10px] text-gray-500">m²</span>
              </div>
            )}
          </div>

          {property.type === 'Building' && (saleCount > 0 || rentCount > 0 || property.archivedApartmentCount > 0) && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {saleCount > 0 && <span className="text-[11px] px-2 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-md font-medium">{saleCount} {t('property.sale')}</span>}
              {rentCount > 0 && <span className="text-[11px] px-2 py-0.5 bg-blue-50 text-blue-600 border border-blue-100 rounded-md font-medium">{rentCount} {t('property.rent')}</span>}
              {property.archivedApartmentCount > 0 && <span className="text-[11px] px-2 py-0.5 bg-rose-50 text-rose-600 border border-rose-100 rounded-md font-medium">{property.archivedApartmentCount} {t('status.sold')?.toLowerCase()}</span>}
            </div>
          )}

          <div className="space-y-1.5">
            {property.facing && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Compass size={14} className="text-gray-400 flex-shrink-0" />
                <span>{property.facing}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <MapPin size={14} className="text-gray-400 flex-shrink-0" />
              <span className="truncate">{property.city || property.parentListing?.city || `${property.lat?.toFixed(4)}, ${property.lng?.toFixed(4)}`}</span>
            </div>
          </div>

          <div className="bg-gradient-to-r from-slate-50 to-blue-50/40 rounded-xl border border-gray-100 p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Users size={16} className="text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-gray-900 truncate">{property.ownerName || '—'}</p>
              {property.ownerPhone && (
                <a href={`tel:${property.ownerPhone}`} className="text-xs text-primary font-medium flex items-center gap-1 mt-0.5 hover:underline">
                  <Phone size={11} /> {property.ownerPhone}
                </a>
              )}
            </div>
            {user?.role === 'super_admin' && adminMap?.[property.addedBy] && (
              <div className="flex-shrink-0 text-right">
                <p className="text-[10px] text-gray-400">{t('property.managedBy') || 'Admin'}</p>
                <p className="text-[11px] font-bold text-blue-600 truncate max-w-[80px]">{adminMap[property.addedBy]}</p>
              </div>
            )}
          </div>

          {/* Modal actions */}
          <div className="flex items-center gap-2 pt-1">
            {onViewOnMap && (
              <button
                onClick={() => { setShowModal(false); onViewOnMap(property); }}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 text-sm font-semibold transition-colors"
              >
                <MapPin size={15} /> {t('tooltips.viewOnMap')}
              </button>
            )}
            {user?.role !== 'super_admin' && onContract && property.type !== 'Building' && (
              <button
                onClick={() => { setShowModal(false); onContract(property); }}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-white text-sm font-semibold transition-colors ${
                  property.status === 'Rent' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-500 hover:bg-emerald-600'
                }`}
              >
                {property.status === 'Rent' ? <Home size={15} /> : <ShoppingBag size={15} />}
                {property.status === 'Rent' ? t('property.rentContract') : t('property.saleContract')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )

  return (
    <>
      {showModal && <DetailModal />}
      <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all border border-gray-100/80" style={{ borderInlineStartColor: typeColor, borderInlineStartWidth: '3px' }}>
        <div className="p-3 flex flex-col sm:flex-row gap-3">
          {/* Image — left side */}
          <div className="relative flex-shrink-0 w-full sm:w-44 h-32 sm:h-auto sm:aspect-[4/3] rounded-lg overflow-hidden bg-gray-100 group">
            <img
              src={currentImage || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" fill="%23d1d5db" viewBox="0 0 24 24"%3E%3Cpath d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/%3E%3C/svg%3E'}
              alt={property.title}
              className="w-full h-full object-cover cursor-pointer"
              onClick={() => onOpenGallery(property.id, currentIndex)}
            />

            {/* Image Navigation */}
            {images.length > 1 && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); prevCardImage(property.id, images.length) }}
                  className={`absolute ${isRtl ? 'right-1' : 'left-1'} top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity`}
                >
                  <ChevronLeft size={13} className={`text-gray-700 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); nextCardImage(property.id, images.length) }}
                  className={`absolute ${isRtl ? 'left-1' : 'right-1'} top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity`}
                >
                  <ChevronRight size={13} className={`text-gray-700 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
                <div className={`absolute bottom-1.5 start-1/2 flex gap-1 ${isRtl ? 'translate-x-1/2' : '-translate-x-1/2'}`}>
                  {images.slice(0, 5).map((_, idx) => (
                    <span key={idx} className={`w-1.5 h-1.5 rounded-full transition-colors ${idx === currentIndex ? 'bg-white' : 'bg-white/40'}`} />
                  ))}
                  {images.length > 5 && <span className="text-white text-[10px] ms-0.5">+{images.length - 5}</span>}
                </div>
              </>
            )}

            {/* Status + rented/sold badges */}
            <div className="absolute top-1.5 start-1.5 flex flex-col gap-1">
              {property.type !== 'Building' && (
                <span className={`px-1.5 py-0.5 text-[10px] font-semibold rounded-full shadow-sm ${property.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                  {property.status === 'Sale' ? t('property.forSale') : t('property.forRent')}
                </span>
              )}
              {property.listingStatus === 'rented' && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-blue-700 text-white shadow-sm">🏠 {t('status.rented')}</span>
              )}
              {property.listingStatus === 'archived' && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-red-600 text-white shadow-sm">🏷️ {t('status.sold')}</span>
              )}
            </div>

            {/* Favorite button — image overlay (only for non-building listings) */}
            {property.type !== 'Building' && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  if (user?.role !== 'super_admin') onToggleFavorite(property.id)
                }}
                className={`absolute top-1.5 end-1.5 w-6 h-6 flex items-center justify-center rounded-full transition-all ${favorited
                  ? 'bg-red-500 text-white'
                  : 'bg-white/90 text-gray-500 hover:bg-white hover:text-red-500'
                }`}
              >
                <Heart size={12} className={favorited ? 'fill-current' : ''} />
              </button>
            )}

            {/* Gallery expand */}
            <button
              onClick={() => onOpenGallery(property.id, currentIndex)}
              className="absolute bottom-1.5 end-1.5 w-6 h-6 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Maximize2 size={11} className="text-gray-700" />
            </button>
          </div>

          {/* Content — right side */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Row 1: Title + type badge */}
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="text-sm font-semibold text-gray-900 line-clamp-1 leading-snug flex-1 min-w-0">{property.title}</h3>
              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight flex-shrink-0 whitespace-nowrap" style={{ color: typeColor, backgroundColor: hexToRgba(typeColor, 0.08), borderColor: hexToRgba(typeColor, 0.25) }}>
                {t(`property.${property.type?.toLowerCase()}`)}
              </span>
            </div>

            {/* Parent Building badge */}
            {property.parentListing?.title && (
              <div className="flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50/80 border border-blue-100 rounded-md px-1.5 py-0.5 mb-1 w-fit max-w-full">
                <Building size={9} className="flex-shrink-0" />
                <span className="truncate font-medium">{property.parentListing.title}</span>
              </div>
            )}

            {/* Price — buildings have no price */}
            {property.type !== 'Building' && (
              <div className="flex items-baseline gap-1 mb-1.5">
                <span className="text-base font-bold text-gray-900 leading-none">${property.price?.toLocaleString()}</span>
                {property.status === 'Rent' && (
                  <span className="text-[10px] text-gray-400">/{t('listings.monthAbbr')}</span>
                )}
              </div>
            )}

            {/* Info chips row */}
            <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5 max-w-[140px]">
                <Users size={10} className="text-gray-400 flex-shrink-0" />
                <span className="truncate font-medium">{property.ownerName || '—'}</span>
              </span>
              {property.facing && (
                <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5">
                  <Compass size={10} className="text-gray-400" />
                  <span className="font-medium">{property.facing}</span>
                </span>
              )}
              {property.type !== 'Building' && property.bedrooms > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5">
                  <Bed size={10} className="text-gray-400" />
                  <span className="font-medium">{property.bedrooms}</span>
                </span>
              )}
              {property.type !== 'Building' && property.bathrooms > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5">
                  <Bath size={10} className="text-gray-400" />
                  <span className="font-medium">{property.bathrooms}</span>
                </span>
              )}
              {property.area > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5">
                  <Square size={10} className="text-gray-400" />
                  <span className="font-medium">{property.area}m²</span>
                </span>
              )}
              {property.type === 'Building' && (property.activeApartmentCount > 0 || property.archivedApartmentCount > 0) && (
                <span className="inline-flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 border border-blue-100 rounded-md px-1.5 py-0.5">
                  <Building size={10} /> {property.activeApartmentCount || 0} {t('status.active').toLowerCase()}
                </span>
              )}
            </div>

            {/* Building unit sale/rent breakdown */}
            {property.type === 'Building' && (saleCount > 0 || rentCount > 0 || property.archivedApartmentCount > 0) && (
              <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                {saleCount > 0 && <span className="text-[10px] px-1.5 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-md font-medium">{saleCount} {t('property.sale')}</span>}
                {rentCount > 0 && <span className="text-[10px] px-1.5 py-0.5 bg-blue-50 text-blue-600 border border-blue-100 rounded-md font-medium">{rentCount} {t('property.rent')}</span>}
                {property.archivedApartmentCount > 0 && <span className="text-[10px] px-1.5 py-0.5 bg-rose-50 text-rose-600 border border-rose-100 rounded-md font-medium">{property.archivedApartmentCount} {t('status.sold')?.toLowerCase()}</span>}
              </div>
            )}

            {/* Managed By (Super Admin ONLY) */}
            {user?.role === 'super_admin' && adminMap && (
              <div className="flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50/60 border border-blue-100/60 rounded-md px-1.5 py-0.5 mb-1.5 w-fit">
                <Users size={10} className="text-blue-400 flex-shrink-0" />
                <span className="font-medium truncate">{adminMap[property.addedBy] || t('messages.system')}</span>
              </div>
            )}

            {/* Actions — identical to PropertyCard */}
            <div className="mt-auto space-y-1.5">
              {/* Building apartments button */}
              {property.type === 'Building' && onShowApartments && (
                <button
                  onClick={(e) => { e.stopPropagation(); onShowApartments(property); }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all flex items-center justify-center gap-1.5 border"
                  style={{ color: typeColor, backgroundColor: hexToRgba(typeColor, 0.07), borderColor: hexToRgba(typeColor, 0.25) }}
                >
                  <Building size={12} />
                  <span>{t('property.viewDepartments')}</span>
                </button>
              )}

              {/* Icon action row */}
              <div className="flex items-center gap-1 justify-end">
                {/* Create Listing (buildings only) */}
                {property.type === 'Building' && onCreateListing && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onCreateListing(property); }}
                    className="w-7 h-7 flex items-center justify-center text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                    title={t('actions.addListing') || 'Add Listing'}
                  >
                    <Plus size={13} />
                  </button>
                )}
                {/* Eye → view listings for buildings, detail modal for others */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    if (property.type === 'Building' && onViewListings) {
                      onViewListings(property)
                    } else {
                      setShowModal(true)
                    }
                  }}
                  className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-100 rounded-lg transition-all"
                  title={property.type === 'Building' ? (t('map.viewAllListings') || 'View Listings') : (t('actions.viewDetails') || 'View details')}
                >
                  <Eye size={13} />
                </button>
                {/* MapPin → view on map */}
                {onViewOnMap && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onViewOnMap(property); }}
                    className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-100 rounded-lg transition-all"
                    title={t('tooltips.viewOnMap')}
                  >
                    <MapPin size={13} />
                  </button>
                )}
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
          </div>
        </div>
      </div>
    </>
  )
}
