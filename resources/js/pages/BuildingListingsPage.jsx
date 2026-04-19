import { useEffect, useState, useMemo, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { usePropertyStore, useLanguageStore, useListingTypeStore } from '../lib/data'
import { apiClient } from '../lib/api'
import { getTypeColor, hexToRgba } from '../utils/listingTypeColors'
import {
  Building2,
  Building,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Users,
  Heart,
  Loader2,
  Home,
  Layers,
  Phone,
  Bed,
  Bath,
  Square,
  Eye,
  Edit,
  Trash2,
  ShoppingBag,
  Calendar,
  X,
  Search,
  AlertCircle,
  LayoutGrid,
  List,
  Maximize2,
  Compass,
  Upload,
} from 'lucide-react'
import InfiniteScrollSentinel from '../components/InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'
import OwnerSelectionModal from '../components/OwnerSelectionModal'

// ── Normalize a raw listing API response into a consistent shape ─────────────
function normalizeApt(l) {
  return {
    id: l.id,
    title: l.title || l.name || '',
    unitNumber: l.unit_number || l.unitNumber || '',
    type: l.type || 'Apartment',
    status: l.status || 'Sale',
    price: parseFloat(l.price) || 0,
    area: parseFloat(l.area) || 0,
    bedrooms: parseInt(l.bedrooms) || 0,
    bathrooms: parseInt(l.bathrooms) || 0,
    rooms: parseInt(l.rooms) || 0,
    floors: parseInt(l.floors) || 0,
    facing: l.facing || '',
    city: l.city || '',
    ownerName: l.owner_name || l.ownerName || '',
    ownerPhone: l.owner_phone || l.ownerPhone || '',
    ownerId: l.owner_id || l.ownerId || null,
    adminId: l.admin_id || l.adminId || null,
    images: Array.isArray(l.images) ? l.images : (l.images ? [l.images] : []),
    description: l.description || '',
    listingStatus: l.listing_status || l.listingStatus || 'available',
    parentListingId: l.parent_listing_id || l.parentListingId || null,
    buildingId: l.building_id || l.buildingId || null,
  }
}

// ── Inline Card (Grid view) — matches PropertyCard design exactly ────────────
function AptCard({
  apt, user, canEdit,
  isFav, onFav,
  imgIdx, onNextImg, onPrevImg,
  onView, onEdit, onDelete, onContract,
  onGallery, t, isRtl,
}) {
  const typeColor = getTypeColor(apt.type)
  const imgs = apt.images || []
  const currentImg = imgs[imgIdx] || imgs[0]
  const isArchived = apt.listingStatus === 'archived' || apt.listingStatus === 'rented'
  const favored = isFav && user?.role !== 'super_admin'

  return (
    <div
      className={`bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 group flex flex-col h-full border border-gray-100/80 ${isArchived ? 'opacity-80' : ''}`}
      style={{ borderTopColor: typeColor, borderTopWidth: '3px' }}
    >
      {/* Image */}
      <div className="relative aspect-[16/10] overflow-hidden bg-gray-100">
        <img
          src={currentImg || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" fill="%23d1d5db" viewBox="0 0 24 24"%3E%3Cpath d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/%3E%3C/svg%3E'}
          alt={apt.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
          onClick={() => onGallery(apt.id, imgIdx)}
        />
        {/* Image nav arrows */}
        {imgs.length > 1 && (
          <>
            <button
              onClick={e => { e.stopPropagation(); onPrevImg(apt.id, imgs.length) }}
              className={`absolute ${isRtl ? 'right-2' : 'left-2'} top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity`}
            >
              <ChevronLeft size={15} className={`text-gray-700 ${isRtl ? 'rotate-180' : ''}`} />
            </button>
            <button
              onClick={e => { e.stopPropagation(); onNextImg(apt.id, imgs.length) }}
              className={`absolute ${isRtl ? 'left-2' : 'right-2'} top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity`}
            >
              <ChevronRight size={15} className={`text-gray-700 ${isRtl ? 'rotate-180' : ''}`} />
            </button>
            <div className="absolute bottom-2 start-1/2 -translate-x-1/2 flex gap-1">
              {imgs.slice(0, 5).map((_, i) => (
                <span key={i} className={`w-1.5 h-1.5 rounded-full transition-colors ${i === imgIdx ? 'bg-white' : 'bg-white/40'}`} />
              ))}
            </div>
          </>
        )}
        {/* Status badges */}
        <div className="absolute top-2.5 start-2.5 end-2.5 flex justify-between items-start">
          <div className="flex flex-col gap-1">
            {!isArchived && (
              <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full shadow-sm ${apt.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                {apt.status === 'Sale' ? (t('property.forSale') || 'For Sale') : (t('property.forRent') || 'For Rent')}
              </span>
            )}
            {apt.listingStatus === 'rented' && (
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-700 text-white shadow-sm">🏠 {t('status.rented') || 'Rented'}</span>
            )}
            {apt.listingStatus === 'archived' && (
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-600 text-white shadow-sm">🏷️ {t('status.sold') || 'Sold'}</span>
            )}
          </div>
          <button
            onClick={e => { e.stopPropagation(); if (user?.role !== 'super_admin') onFav(apt.id) }}
            className={`w-7 h-7 flex items-center justify-center rounded-full transition-all ${favored ? 'bg-red-500 text-white' : 'bg-white/90 text-gray-500 hover:bg-white hover:text-red-500'}`}
          >
            <Heart size={14} className={favored ? 'fill-current' : ''} />
          </button>
        </div>
        {/* Gallery expand */}
        <button
          onClick={() => onGallery(apt.id, imgIdx)}
          className="absolute bottom-2 end-2 w-7 h-7 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <Maximize2 size={12} className="text-gray-700" />
        </button>
      </div>

      {/* Content */}
      <div className="px-3 pt-2.5 pb-3 flex flex-col flex-1">
        {/* Title + type badge */}
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <h3 className="text-sm font-semibold text-gray-900 line-clamp-1 leading-snug flex-1 min-w-0">{apt.title}</h3>
          <span
            className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight flex-shrink-0 whitespace-nowrap"
            style={{ color: typeColor, backgroundColor: hexToRgba(typeColor, 0.08), borderColor: hexToRgba(typeColor, 0.25) }}
          >
            {t(`property.${apt.type?.toLowerCase()}`) || apt.type}
          </span>
        </div>
        {/* Unit # */}
        {apt.unitNumber && (
          <p className="text-[10px] text-gray-400 mb-1">#{apt.unitNumber}</p>
        )}
        {/* Price */}
        <div className="flex items-baseline gap-1 mb-2">
          <span className="text-base font-bold text-gray-900 leading-none">${apt.price?.toLocaleString()}</span>
          {apt.status === 'Rent' && <span className="text-[10px] text-gray-400">/{t('listings.monthAbbr') || 'mo'}</span>}
        </div>
        {/* Info chips */}
        <div className="flex items-center gap-1.5 flex-wrap mb-2">
          <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5 max-w-[140px]">
            <Users size={10} className="text-gray-400 flex-shrink-0" />
            <span className="truncate font-medium">{apt.ownerName || '—'}</span>
          </span>
          {apt.facing && (
            <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-1.5 py-0.5">
              <Compass size={10} className="text-gray-400" />
              <span className="font-medium">{t(`property.${apt.facing?.toLowerCase()}`) || apt.facing}</span>
            </span>
          )}
        </div>
        {/* Specs */}
        {(apt.bedrooms > 0 || apt.bathrooms > 0 || apt.area > 0) && (
          <div className="flex items-center gap-2 text-[10px] text-gray-500 mb-2">
            {apt.bedrooms > 0 && <span className="flex items-center gap-0.5"><Bed size={10} className="text-gray-400" /> {apt.bedrooms}</span>}
            {apt.bathrooms > 0 && <span className="flex items-center gap-0.5"><Bath size={10} className="text-gray-400" /> {apt.bathrooms}</span>}
            {apt.area > 0 && <span className="flex items-center gap-0.5"><Square size={10} className="text-gray-400" /> {apt.area}m²</span>}
          </div>
        )}
        {/* Actions */}
        <div className="mt-auto space-y-1.5">
          <div className="flex items-center gap-1 justify-end">
            <button
              onClick={() => onView(apt)}
              className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-100 rounded-lg transition-all"
              title={t('actions.viewDetails') || 'Details'}
            ><Eye size={13} /></button>
            {canEdit && !isArchived && (
              <>
                <button
                  onClick={() => onEdit(apt)}
                  className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                  title={t('actions.edit') || 'Edit'}
                ><Edit size={13} /></button>
                <button
                  onClick={() => onDelete(apt.id)}
                  className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  title={t('actions.delete') || 'Delete'}
                ><Trash2 size={13} /></button>
              </>
            )}
          </div>
          {canEdit && !isArchived && (
            <button
              onClick={() => onContract(apt)}
              className={`w-full px-3 py-2 rounded-xl text-[11px] font-semibold transition-all flex items-center justify-center gap-1.5 ${
                apt.status === 'Rent'
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20'
                  : 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm shadow-emerald-500/20'
              }`}
            >
              {apt.status === 'Rent' ? <Home size={13} /> : <ShoppingBag size={13} />}
              {apt.status === 'Rent' ? (t('property.rentContract') || 'Rent Contract') : (t('property.saleContract') || 'Sale Contract')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Inline List Item (List view) — matches PropertyListItem design ────────────
function AptListItem({
  apt, user, canEdit,
  isFav, onFav,
  imgIdx, onNextImg, onPrevImg,
  onView, onEdit, onDelete, onContract,
  onGallery, t, isRtl,
}) {
  const typeColor = getTypeColor(apt.type)
  const imgs = apt.images || []
  const currentImg = imgs[imgIdx] || imgs[0]
  const isArchived = apt.listingStatus === 'archived' || apt.listingStatus === 'rented'
  const favored = isFav && user?.role !== 'super_admin'

  return (
    <div
      className={`bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 group border border-gray-100/80 flex ${isArchived ? 'opacity-80' : ''}`}
      style={{ borderStartColor: typeColor, borderStartWidth: '4px' }}
    >
      {/* Image — fixed width */}
      <div className="relative w-36 sm:w-48 flex-shrink-0 overflow-hidden bg-gray-100">
        <img
          src={currentImg || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" fill="%23d1d5db" viewBox="0 0 24 24"%3E%3Cpath d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/%3E%3C/svg%3E'}
          alt={apt.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
          style={{ minHeight: '100%' }}
          onClick={() => onGallery(apt.id, imgIdx)}
        />
        {/* Status badge */}
        <div className="absolute top-2 start-2">
          {!isArchived && (
            <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full shadow-sm ${apt.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
              {apt.status === 'Sale' ? (t('property.forSale') || 'Sale') : (t('property.forRent') || 'Rent')}
            </span>
          )}
          {apt.listingStatus === 'rented' && (
            <span className="px-2 py-0.5 text-[9px] font-bold rounded-full bg-blue-700 text-white shadow-sm">🏠</span>
          )}
          {apt.listingStatus === 'archived' && (
            <span className="px-2 py-0.5 text-[9px] font-bold rounded-full bg-red-600 text-white shadow-sm">🏷️</span>
          )}
        </div>
        {/* Fav */}
        <button
          onClick={e => { e.stopPropagation(); if (user?.role !== 'super_admin') onFav(apt.id) }}
          className={`absolute top-2 end-2 w-6 h-6 flex items-center justify-center rounded-full transition-all ${favored ? 'bg-red-500 text-white' : 'bg-white/90 text-gray-500 hover:bg-white hover:text-red-500'}`}
        >
          <Heart size={11} className={favored ? 'fill-current' : ''} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 px-4 py-3 flex flex-col justify-between">
        <div>
          {/* Row 1: Title + type badge */}
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="text-sm font-bold text-gray-900 leading-snug flex-1 min-w-0 truncate">{apt.title}</h3>
            <span
              className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight flex-shrink-0"
              style={{ color: typeColor, backgroundColor: hexToRgba(typeColor, 0.08), borderColor: hexToRgba(typeColor, 0.25) }}
            >
              {apt.type}
            </span>
          </div>
          {/* Unit # */}
          {apt.unitNumber && <p className="text-[10px] text-gray-400 mb-1">#{apt.unitNumber}</p>}
          {/* Price */}
          <div className="flex items-baseline gap-1 mb-2">
            <span className="text-lg font-bold text-gray-900">${apt.price?.toLocaleString()}</span>
            {apt.status === 'Rent' && <span className="text-xs text-gray-400">/{t('listings.monthAbbr') || 'mo'}</span>}
          </div>
          {/* Specs inline */}
          <div className="flex items-center gap-3 flex-wrap text-xs text-gray-500 mb-2">
            {apt.bedrooms > 0 && <span className="flex items-center gap-1"><Bed size={12} className="text-gray-400" />{apt.bedrooms} {t('property.beds') || 'Beds'}</span>}
            {apt.bathrooms > 0 && <span className="flex items-center gap-1"><Bath size={12} className="text-gray-400" />{apt.bathrooms} {t('property.baths') || 'Baths'}</span>}
            {apt.area > 0 && <span className="flex items-center gap-1"><Square size={12} className="text-gray-400" />{apt.area}m²</span>}
            {apt.facing && <span className="flex items-center gap-1"><Compass size={12} className="text-gray-400" />{t(`property.${apt.facing?.toLowerCase()}`) || apt.facing}</span>}
          </div>
          {/* Owner */}
          <div className="bg-gradient-to-r from-slate-50 to-blue-50/40 rounded-xl border border-gray-100 px-3 py-2 flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Users size={13} className="text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-gray-900 truncate">{apt.ownerName || '—'}</p>
              {apt.ownerPhone && (
                <a href={`tel:${apt.ownerPhone}`} className="text-[11px] text-primary font-medium flex items-center gap-1 hover:underline">
                  <Phone size={10} /> {apt.ownerPhone}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Actions row */}
        <div className="flex items-center gap-2 mt-3">
          <div className="flex items-center gap-1">
            <button
              onClick={() => onView(apt)}
              className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-100 rounded-lg transition-all"
              title={t('actions.viewDetails') || 'Details'}
            ><Eye size={13} /></button>
            {canEdit && !isArchived && (
              <>
                <button
                  onClick={() => onEdit(apt)}
                  className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                  title={t('actions.edit') || 'Edit'}
                ><Edit size={13} /></button>
                <button
                  onClick={() => onDelete(apt.id)}
                  className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  title={t('actions.delete') || 'Delete'}
                ><Trash2 size={13} /></button>
              </>
            )}
          </div>
          {canEdit && !isArchived && (
            <button
              onClick={() => onContract(apt)}
              className={`ms-auto px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1.5 ${
                apt.status === 'Rent'
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-emerald-500 text-white hover:bg-emerald-600'
              }`}
            >
              {apt.status === 'Rent' ? <Home size={12} /> : <ShoppingBag size={12} />}
              {apt.status === 'Rent' ? (t('property.rentContract') || 'Rent Contract') : (t('property.saleContract') || 'Sale Contract')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Detail Modal ──────────────────────────────────────────────────────────────
function DetailModal({ apt, user, canEdit, onClose, onEdit, onDelete, onContract, t }) {
  const typeColor = getTypeColor(apt.type)
  const isArchived = apt.listingStatus === 'archived' || apt.listingStatus === 'rented'
  const img = apt.images?.[0]

  return createPortal(
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[99999] p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* Image */}
        <div className="relative aspect-[16/9] overflow-hidden bg-gray-100" style={{ borderTopColor: typeColor, borderTopWidth: '3px' }}>
          <img
            src={img || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" fill="%23d1d5db" viewBox="0 0 24 24"%3E%3Cpath d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/%3E%3C/svg%3E'}
            alt={apt.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-2.5 start-2.5 flex flex-col gap-1">
            {!isArchived && (
              <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full shadow-sm ${apt.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                {apt.status === 'Sale' ? (t('property.forSale') || 'For Sale') : (t('property.forRent') || 'For Rent')}
              </span>
            )}
            {apt.listingStatus === 'rented' && <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-700 text-white shadow-sm">🏠 {t('status.rented') || 'Rented'}</span>}
            {apt.listingStatus === 'archived' && <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-600 text-white shadow-sm">🏷️ {t('status.sold') || 'Sold'}</span>}
          </div>
          <button onClick={onClose} className="absolute top-2.5 end-2.5 w-7 h-7 flex items-center justify-center bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors">
            <X size={14} />
          </button>
        </div>
        {/* Body */}
        <div className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-gray-900">{apt.title}</h3>
              {apt.unitNumber && <p className="text-xs text-gray-400">#{apt.unitNumber}</p>}
            </div>
            <span
              className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight mt-0.5 flex-shrink-0"
              style={{ color: typeColor, backgroundColor: hexToRgba(typeColor, 0.08), borderColor: hexToRgba(typeColor, 0.25) }}
            >
              {apt.type}
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold text-gray-900">${apt.price?.toLocaleString()}</span>
            {apt.status === 'Rent' && <span className="text-xs text-gray-400">/{t('listings.monthAbbr') || 'mo'}</span>}
          </div>
          {(apt.bedrooms > 0 || apt.bathrooms > 0 || apt.area > 0) && (
            <div className="grid grid-cols-3 gap-2">
              {apt.bedrooms > 0 && (
                <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                  <Bed size={16} className="text-gray-400 mb-1" />
                  <span className="text-sm font-bold text-gray-900">{apt.bedrooms}</span>
                  <span className="text-[10px] text-gray-500">{t('property.beds') || 'Beds'}</span>
                </div>
              )}
              {apt.bathrooms > 0 && (
                <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                  <Bath size={16} className="text-gray-400 mb-1" />
                  <span className="text-sm font-bold text-gray-900">{apt.bathrooms}</span>
                  <span className="text-[10px] text-gray-500">{t('property.baths') || 'Baths'}</span>
                </div>
              )}
              {apt.area > 0 && (
                <div className="flex flex-col items-center bg-gray-50 rounded-xl py-2 border border-gray-100">
                  <Square size={16} className="text-gray-400 mb-1" />
                  <span className="text-sm font-bold text-gray-900">{apt.area}</span>
                  <span className="text-[10px] text-gray-500">m²</span>
                </div>
              )}
            </div>
          )}
          {apt.facing && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Compass size={14} className="text-gray-400 flex-shrink-0" />
              <span>{t(`property.${apt.facing?.toLowerCase()}`) || apt.facing}</span>
            </div>
          )}
          {apt.city && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <MapPin size={14} className="text-gray-400 flex-shrink-0" />
              <span className="truncate">{apt.city}</span>
            </div>
          )}
          <div className="bg-gradient-to-r from-slate-50 to-blue-50/40 rounded-xl border border-gray-100 p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Users size={16} className="text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-gray-900 truncate">{apt.ownerName || '—'}</p>
              {apt.ownerPhone && (
                <a href={`tel:${apt.ownerPhone}`} className="text-xs text-primary font-medium flex items-center gap-1 mt-0.5 hover:underline">
                  <Phone size={11} /> {apt.ownerPhone}
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

// ── Gallery lightbox ──────────────────────────────────────────────────────────
function GalleryModal({ apt, imgIdx, onClose, onPrev, onNext, isRtl }) {
  const imgs = apt?.images || []
  const img = imgs[imgIdx] || imgs[0]
  if (!img) return null
  return createPortal(
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[999999] p-4" onClick={onClose}>
      <div className="relative max-w-4xl w-full" onClick={e => e.stopPropagation()}>
        <img src={img} alt="" className="w-full max-h-[80vh] object-contain rounded-xl" />
        {imgs.length > 1 && (
          <>
            <button onClick={onPrev} className={`absolute ${isRtl ? 'right-2' : 'left-2'} top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center bg-white/20 hover:bg-white/40 rounded-full text-white transition-colors`}>
              <ChevronLeft size={20} className={isRtl ? 'rotate-180' : ''} />
            </button>
            <button onClick={onNext} className={`absolute ${isRtl ? 'left-2' : 'right-2'} top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center bg-white/20 hover:bg-white/40 rounded-full text-white transition-colors`}>
              <ChevronRight size={20} className={isRtl ? 'rotate-180' : ''} />
            </button>
            <p className="text-center text-white/60 text-sm mt-3">{imgIdx + 1} / {imgs.length}</p>
          </>
        )}
        <button onClick={onClose} className="absolute top-2 end-2 w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/40 rounded-full text-white transition-colors">
          <X size={16} />
        </button>
      </div>
    </div>,
    document.body
  )
}

// ── Edit Modal — isolated per listing, scoped data ────────────────────────────
function EditModal({ apt, onClose, onSave, saving, t }) {
  const typeColor = getTypeColor(apt.type)
  const { typeAllows } = useListingTypeStore()
  const [form, setForm] = useState({ ...apt })
  const set = (field) => (e) => setForm(p => ({ ...p, [field]: e.target.value }))
  const [editImages, setEditImages] = useState((apt.images || []).map(url => ({ url, file: null })))

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 flex items-center justify-center rounded-xl" style={{ backgroundColor: hexToRgba(typeColor, 0.12) }}>
              <Edit size={16} style={{ color: typeColor }} />
            </span>
            <div>
              <h2 className="text-base font-bold text-gray-900">{t('actions.edit') || 'Edit'} {form.unitNumber ? `#${form.unitNumber}` : `#${form.id}`}</h2>
              <p className="text-[11px] text-gray-400 truncate max-w-[220px]">{form.title}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-xl transition-colors flex-shrink-0">
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <div className="px-5 py-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">{t('property.title') || 'Title'} *</label>
            <input
              type="text" value={form.title} onChange={set('title')}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {typeAllows(form.type, 'price') && (
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">{t('property.price') || 'Price'} ($)</label>
              <input
                type="number" min="0" value={form.price} onChange={set('price')}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              />
            </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">{t('property.area') || 'Area'} (m²)</label>
              <input
                type="number" min="0" value={form.area} onChange={set('area')}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">{t('property.status') || 'Status'}</label>
              <select
                value={form.status} onChange={set('status')}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white transition-all"
              >
                <option value="Sale">{t('property.forSale') || 'For Sale'}</option>
                <option value="Rent">{t('property.forRent') || 'For Rent'}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">{t('property.unitNumber') || 'Unit #'}</label>
              <input
                type="text" value={form.unitNumber} onChange={set('unitNumber')}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              />
            </div>
          </div>
          {(typeAllows(form.type, 'bedrooms') || typeAllows(form.type, 'bathrooms') || typeAllows(form.type, 'floors')) && (
          <div className="grid grid-cols-3 gap-3">
            {typeAllows(form.type, 'bedrooms') && (
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">{t('property.beds') || 'Beds'}</label>
              <input
                type="number" min="0" value={form.bedrooms} onChange={set('bedrooms')}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              />
            </div>
            )}
            {typeAllows(form.type, 'bathrooms') && (
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">{t('property.baths') || 'Baths'}</label>
              <input
                type="number" min="0" value={form.bathrooms} onChange={set('bathrooms')}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              />
            </div>
            )}
            {typeAllows(form.type, 'floors') && (
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">{t('property.floors') || 'Floors'}</label>
              <input
                type="number" min="0" value={form.floors} onChange={set('floors')}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              />
            </div>
            )}
          </div>
          )}
          {typeAllows(form.type, 'facing') && (
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">{t('property.facing') || 'Facing'}</label>
            <select
              value={form.facing} onChange={set('facing')}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white transition-all"
            >
              <option value="">—</option>
              {[{v:'North',k:'north'},{v:'South',k:'south'},{v:'East',k:'east'},{v:'West',k:'west'},{v:'North-East',k:'northeast'},{v:'North-West',k:'northwest'},{v:'South-East',k:'southeast'},{v:'South-West',k:'southwest'}].map(d => (
                <option key={d.v} value={d.v}>{t(`property.${d.k}`) || d.v}</option>
              ))}
            </select>
          </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">
              {t('property.description') || 'Description'}
              <span className="ml-2 text-xs text-gray-400 font-normal normal-case">(max 4 lines)</span>
            </label>
            <textarea
              value={form.description}
              onChange={e => {
                const lines = e.target.value.split('\n')
                if (lines.length > 4) return
                set('description')(e)
              }}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  const lines = form.description.split('\n')
                  if (lines.length >= 4) e.preventDefault()
                }
              }}
              rows={4}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none transition-all"
            />
            <div className="flex justify-end mt-0.5">
              <span className={`text-xs ${form.description.split('\n').length >= 4 ? 'text-red-400 font-semibold' : 'text-gray-400'}`}>
                {form.description.split('\n').length} / 4 lines
              </span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">{t('property.images') || 'Images'}</label>
            <input type="file" accept="image/*" multiple id="edit-listing-building-img" className="hidden"
              onChange={e => {
                Array.from(e.target.files).forEach(file => {
                  const reader = new FileReader()
                  reader.onload = ev => setEditImages(prev => prev.length < 25 ? [...prev, { url: ev.target.result, file }] : prev)
                  reader.readAsDataURL(file)
                })
              }} />
            <label htmlFor="edit-listing-building-img" className="flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors">
              <Upload size={15} className="text-gray-400" />
              <span className="text-sm text-gray-500">{t('forms.addImages') || 'Add Images'}</span>
            </label>
            {editImages.length > 0 && (
              <div className="mt-2 grid grid-cols-5 gap-2">
                {editImages.map((img, idx) => (
                  <div key={idx} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 group">
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => setEditImages(prev => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 p-0.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                      <X size={10} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-semibold hover:bg-gray-200 transition-colors"
            >{t('actions.cancel') || 'Cancel'}</button>
            <button
              onClick={() => onSave(form, editImages)}
              disabled={saving}
              className="flex-1 px-4 py-2.5 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              style={{ backgroundColor: typeColor }}
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              {t('actions.save') || 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function BuildingListingsPage() {
  const navigate = useNavigate()
  const { id: projectId, buildingId } = useParams()
  const [searchParams] = useSearchParams()
  const isListingType = searchParams.get('type') === 'listing'
  const { user } = useAuthStore()
  const { t, dir } = useLanguageStore()
  const isRtl = dir === 'rtl'
  const { toggleFavorite, isFavorite, deleteProperty, updateProperty } = usePropertyStore()
  const refreshListings = usePropertyStore(state => state.refreshListings)

  const [building, setBuilding] = useState(null)
  const [apartments, setApartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // View mode
  const [viewMode, setViewMode] = useState('grid')

  // Search
  const [search, setSearch] = useState('')

  // Detail modal
  const [detailApt, setDetailApt] = useState(null)

  // Edit modal — isolated per listing
  const [editApt, setEditApt] = useState(null)
  const [editSaving, setEditSaving] = useState(false)

  // Gallery lightbox
  const [gallery, setGallery] = useState(null)

  // Per-card image indices
  const [imgIndices, setImgIndices] = useState({})

  // Contract owner selection
  const [pendingContractUrl, setPendingContractUrl] = useState('')
  const [showContractOwnerModal, setShowContractOwnerModal] = useState(false)
  const [selectedContractOwner, setSelectedContractOwner] = useState(null)

  // Infinite scroll
  const [currentBldgPage, setCurrentBldgPage] = useState(1)
  const [hasMoreItems, setHasMoreItems] = useState(true)
  const [isFetchingApts, setIsFetchingApts] = useState(false)
  const [totalApts, setTotalApts] = useState(0)
  const itemsPerPage = 12

  // ── Load data ──────────────────────────────────────────────
  useEffect(() => { loadData() }, [buildingId, isListingType, refreshListings])

  const loadData = async () => {
    setLoading(true)
    setError(null)
    setApartments([])
    setCurrentBldgPage(1)
    setHasMoreItems(true)
    setTotalApts(0)
    try {
      if (isListingType) {
        // Building is actually a listing of type "Building" — fetch from listings endpoint
        const [listingData, aptsData] = await Promise.all([
          apiClient.get(`/listings/${buildingId}`),
          apiClient.get('/listings', { params: { parent_listing_id: buildingId, per_page: itemsPerPage, page: 1 } }),
        ])
        setBuilding({
          id: listingData.id,
          name: listingData.title || listingData.name || '',
          city: listingData.city || '',
          total_floors: listingData.floors || 0,
          year_built: listingData.year_built || null,
          admin_id: listingData.admin_id,
        })
        const rawListings = aptsData.data || aptsData || []
        setApartments((Array.isArray(rawListings) ? rawListings : []).map(normalizeApt))
        setTotalApts(aptsData.total || rawListings.length)
        const lastPage = aptsData.last_page || aptsData.lastPage || Math.ceil((aptsData.total || rawListings.length) / itemsPerPage)
        setHasMoreItems(1 < lastPage && rawListings.length > 0)
        setCurrentBldgPage(1)
      } else {
        // Physical building from buildings table
        const bldData = await apiClient.get(`/buildings/${buildingId}`)
        setBuilding(bldData)
        const allApts = (bldData.listings || []).map(normalizeApt)
        setApartments(allApts)
        setTotalApts(allApts.length)
        setHasMoreItems(false) // All loaded in one shot
      }
    } catch (err) {
      console.error('BuildingListingsPage: load failed', err)
      setError(err.message || t('errors.failedLoadData'))
    } finally {
      setLoading(false)
    }
  }

  const fetchMoreApts = useCallback(async () => {
    if (isFetchingApts || !hasMoreItems || !isListingType) return
    setIsFetchingApts(true)
    try {
      const nextPage = currentBldgPage + 1
      const aptsData = await apiClient.get('/listings', { params: { parent_listing_id: buildingId, per_page: itemsPerPage, page: nextPage } })
      const rawListings = aptsData.data || aptsData || []
      const newApts = (Array.isArray(rawListings) ? rawListings : []).map(normalizeApt)
      setApartments(prev => [...prev, ...newApts])
      setCurrentBldgPage(nextPage)
      const lastPage = aptsData.last_page || aptsData.lastPage || Math.ceil((aptsData.total || 0) / itemsPerPage)
      setHasMoreItems(nextPage < lastPage && newApts.length > 0)
    } catch (err) {
      console.error('Failed to fetch more apartments:', err)
    } finally {
      setIsFetchingApts(false)
    }
  }, [isFetchingApts, hasMoreItems, isListingType, currentBldgPage, buildingId])

  const { sentinelRef: bldgSentinelRef } = useInfiniteScroll({ fetchMore: fetchMoreApts, hasMore: hasMoreItems, isLoading: isFetchingApts })

  // ── Search + filter ────────────────────────────────────
  const filtered = useMemo(() => {
    if (!search.trim()) return apartments
    const q = search.toLowerCase()
    return apartments.filter(a =>
      (a.title || '').toLowerCase().includes(q) ||
      (a.ownerName || '').toLowerCase().includes(q) ||
      (a.unitNumber || '').toLowerCase().includes(q) ||
      String(a.price || '').includes(q) ||
      (a.type || '').toLowerCase().includes(q)
    )
  }, [apartments, search])

  const totalItems = filtered.length
  const paginated = filtered

  // ── Image index helpers ────────────────────────────────────
  const getImgIdx = (id) => imgIndices[id] || 0
  const nextImg = (id, total) => setImgIndices(p => ({ ...p, [id]: ((p[id] || 0) + 1) % total }))
  const prevImg = (id, total) => setImgIndices(p => ({ ...p, [id]: ((p[id] || 0) - 1 + total) % total }))

  const openGallery = (aptId, idx) => {
    const apt = apartments.find(a => a.id === aptId)
    if (apt) setGallery({ apt, imgIdx: idx })
  }

  // ── Actions ─────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!confirm(t('messages.confirmDelete') || 'Delete this listing?')) return
    try {
      await deleteProperty(id)
      setApartments(prev => prev.filter(a => a.id !== id))
    } catch (err) {
      alert(err.message)
    }
  }

  const handleContract = (apt) => {
    const url = apt.status === 'Rent' ? `/listings/rent/${apt.id}` : `/listings/sale/${apt.id}`
    setPendingContractUrl(url)
    setShowContractOwnerModal(true)
  }

  const goToContractWithOwner = (ownerId) => {
    if (!ownerId || !pendingContractUrl) return
    const separator = pendingContractUrl.includes('?') ? '&' : '?'
    navigate(`${pendingContractUrl}${separator}owner_id=${ownerId}`)
    setPendingContractUrl('')
  }

  const handleEditSave = async (form, editImages) => {
    setEditSaving(true)
    try {
      const imageUrls = editImages
        ? await Promise.all(editImages.map(img => img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url)))
        : (form.images || [])
      const updatedProp = await updateProperty(form.id, {
        title: form.title,
        unitNumber: form.unitNumber,
        type: form.type,
        status: form.status,
        price: parseFloat(form.price) || 0,
        area: parseFloat(form.area) || 0,
        bedrooms: parseInt(form.bedrooms) || 0,
        bathrooms: parseInt(form.bathrooms) || 0,
        rooms: parseInt(form.rooms) || 0,
        floors: parseInt(form.floors) || 0,
        facing: form.facing || '',
        description: form.description || '',
        images: imageUrls,
      })
      setApartments(prev => prev.map(a => a.id === form.id ? { ...a, ...updatedProp } : a))
      setEditApt(null)
    } catch (err) {
      alert(err.message || t('errors.failedSave'))
    } finally {
      setEditSaving(false)
    }
  }

  // canEdit: user owns the building (super_admin is read-only)
  const canEdit = building && user?.role !== 'super_admin' && String(building.admin_id) === String(user?.id)

  // ── Shared props bundle ────────────────────────────────────
  const itemProps = (apt) => ({
    apt,
    user,
    canEdit,
    isFav: isFavorite(apt.id, user?.id),
    onFav: (id) => toggleFavorite(id, user?.id),
    imgIdx: getImgIdx(apt.id),
    onNextImg: nextImg,
    onPrevImg: prevImg,
    onView: setDetailApt,
    onEdit: setEditApt,
    onDelete: handleDelete,
    onContract: handleContract,
    onGallery: openGallery,
    t,
    isRtl,
  })

  // ─── Loading ─────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 size={36} className="animate-spin text-primary" />
        <p className="text-sm text-gray-400">{t('messages.loading') || 'Loading...'}</p>
      </div>
    )
  }

  // ─── Error ───────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4 gap-4">
        <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center">
          <AlertCircle size={32} className="text-red-400" />
        </div>
        <p className="text-gray-700 font-medium">{error}</p>
        <div className="flex gap-3">
          <button onClick={loadData} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-bold">{t('actions.retry') || 'Retry'}</button>
          <button onClick={() => navigate(`/projects/${projectId}`)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm font-bold">{t('actions.back') || 'Back'}</button>
        </div>
      </div>
    )
  }

  const bName = building?.name || ''
  const bCity = building?.city || ''
  const bFloors = building?.total_floors || 0
  const bYear = building?.year_built || null

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Header — matches ListingsPage header style ─────── */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-3">

          {/* Back + building info + view toggle */}
          <div className="flex items-center gap-3 mb-3">
            <button
              onClick={() => navigate(`/projects/${projectId}`)}
              className="w-9 h-9 flex items-center justify-center bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors flex-shrink-0"
            >
              <ChevronLeft size={18} className={isRtl ? 'rotate-180' : ''} />
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <Building2 size={17} className="text-primary flex-shrink-0" />
                <h1 className="text-lg font-bold text-gray-900 truncate">{bName}</h1>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500 mt-0.5">
                {bCity && <span className="flex items-center gap-1"><MapPin size={10} className="text-gray-400" />{bCity}</span>}
                {bFloors > 0 && <span className="flex items-center gap-1"><Layers size={10} className="text-gray-400" />{bFloors} {t('property.floors') || 'Floors'}</span>}
                {bYear && <span className="flex items-center gap-1"><Calendar size={10} className="text-gray-400" />{bYear}</span>}
                <span className="flex items-center gap-1 font-semibold text-primary">
                  <Home size={10} />{apartments.length} {t('nav.listings') || 'Units'}
                </span>
              </div>
            </div>
            {/* View Toggle */}
            <div className="flex items-center bg-gray-100 rounded-lg p-1 flex-shrink-0">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white text-primary shadow-sm ring-1 ring-gray-200' : 'text-gray-400 hover:text-gray-600'}`}
              ><LayoutGrid size={17} /></button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white text-primary shadow-sm ring-1 ring-gray-200' : 'text-gray-400 hover:text-gray-600'}`}
              ><List size={17} /></button>
            </div>
          </div>

          {/* Search row */}
          <div className="pt-4 border-t border-gray-100">
            <div className="relative group max-w-xl">
              <Search size={18} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={t('listings.searchPlaceholder') || 'Search by name, owner, price, type…'}
                className="w-full ps-11 pe-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none transition-all font-medium text-sm placeholder:text-gray-400"
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute end-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-all">
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Main content ───────────────────────────────────── */}
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-4">

        {/* Count line */}
        {filtered.length > 0 && (
          <p className="text-sm text-gray-500 mb-4">
            {filtered.length} {t('nav.listings') || 'listings'}
            {search && ` — "${search}"`}
          </p>
        )}

        {/* Empty state */}
        {paginated.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
            <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl border border-gray-100">
              <Building className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2 tracking-tight uppercase">
              {search ? (t('pagination.noResults') || 'No matching listings') : (t('messages.noApartmentsAdded') || 'No listings yet')}
            </h3>
            <p className="text-sm text-gray-500 mb-6">
              {search
                ? (t('dashboard.tryAgain') || 'Try adjusting your search terms.')
                : (t('dashboard.noProperties') || 'No listings have been added to this building yet.')}
            </p>
            {search && (
              <button
                onClick={() => setSearch('')}
                className="px-6 py-2.5 bg-primary text-white rounded-2xl text-sm font-bold hover:bg-primary/90 transition-colors"
              >
                {t('actions.clearSearch') || 'Clear Search'}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Grid */}
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6 sm:gap-8">
                {paginated.map(apt => (
                  <div key={apt.id} className="h-full">
                    <AptCard {...itemProps(apt)} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-4 max-w-5xl mx-auto">
                {paginated.map(apt => (
                  <AptListItem key={apt.id} {...itemProps(apt)} />
                ))}
              </div>
            )}

            {/* Infinite Scroll Sentinel */}
            <InfiniteScrollSentinel
              sentinelRef={bldgSentinelRef}
              isLoading={isFetchingApts}
              hasMore={hasMoreItems}
              total={totalApts}
              loadedCount={apartments.length}
            />
          </>
        )}
      </div>

      {/* ── Detail Modal ────────────────────────────────────── */}
      {detailApt && (
        <DetailModal
          apt={detailApt}
          user={user}
          canEdit={canEdit}
          onClose={() => setDetailApt(null)}
          onEdit={(a) => { setDetailApt(null); setEditApt(a) }}
          onDelete={(id) => { setDetailApt(null); handleDelete(id) }}
          onContract={(a) => { setDetailApt(null); handleContract(a) }}
          t={t}
        />
      )}

      {/* ── Edit Modal — isolated, scoped to the selected listing ── */}
      {editApt && (
        <EditModal
          apt={editApt}
          onClose={() => setEditApt(null)}
          onSave={handleEditSave}
          saving={editSaving}
          t={t}
        />
      )}

      {/* ── Gallery lightbox ────────────────────────────────── */}
      {gallery && (
        <GalleryModal
          apt={gallery.apt}
          imgIdx={gallery.imgIdx}
          onClose={() => setGallery(null)}
          onPrev={() => setGallery(g => {
            const total = g.apt.images.length
            return { ...g, imgIdx: (g.imgIdx - 1 + total) % total }
          })}
          onNext={() => setGallery(g => {
            const total = g.apt.images.length
            return { ...g, imgIdx: (g.imgIdx + 1) % total }
          })}
          isRtl={isRtl}
        />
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
  )
}
