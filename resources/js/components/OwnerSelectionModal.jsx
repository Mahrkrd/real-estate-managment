import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import {
  Search, Plus, User, Phone, Mail, MapPin, FileText,
  X, Check, ChevronRight, Building2, Loader2
} from 'lucide-react'
import { useOwnerStore } from '../lib/data'

/**
 * OwnerSelectionModal
 * -------------------
 * A full-screen modal for selecting or creating an owner profile.
 * Shows owner cards in a beautiful dashboard layout.
 *
 * Props:
 *   open      – boolean
 *   onClose   – () => void
 *   onSelect  – (owner) => void   // called when an owner is selected
 *   t         – translation fn
 *   preSelected – owner object or null (to highlight current selection)
 */
export default function OwnerSelectionModal({ open, onClose, onSelect, t, preSelected = null }) {
  const { searchOwners, addOwner, fetchOwners } = useOwnerStore()
  const owners = useOwnerStore(s => s.owners)

  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [newOwner, setNewOwner] = useState({ name: '', phone: '', phone2: '', default_phone: 'phone', email: '', address: '', notes: '' })
  const [selected, setSelected] = useState(preSelected)

  const searchRef = useRef(null)
  const debounceRef = useRef(null)

  // Load all owners on mount
  useEffect(() => {
    if (open) {
      fetchOwners()
      setSelected(preSelected)
      setShowCreate(false)
      setQuery('')
      setCreateError('')
      setTimeout(() => searchRef.current?.focus(), 100)
    }
  }, [open, fetchOwners, preSelected])

  // Display either search results or all owners
  const displayOwners = query.trim() ? results : owners

  // Debounced search
  const handleSearch = useCallback((q) => {
    setQuery(q)
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (!q.trim()) {
      setResults([])
      setIsSearching(false)
      return
    }

    setIsSearching(true)
    debounceRef.current = setTimeout(async () => {
      const data = await searchOwners(q.trim())
      setResults(data)
      setIsSearching(false)
    }, 250)
  }, [searchOwners])

  // Create new owner
  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newOwner.name.trim()) return

    setCreating(true)
    setCreateError('')
    try {
      const defaultPhone = newOwner.default_phone === 'phone2'
        ? (newOwner.phone2.trim() || newOwner.phone.trim())
        : (newOwner.phone.trim() || newOwner.phone2.trim())
      const created = await addOwner({
        name: newOwner.name.trim(),
        phone: newOwner.phone.trim() || null,
        phone2: newOwner.phone2.trim() || null,
        default_phone: defaultPhone || null,
        email: newOwner.email.trim() || null,
        address: newOwner.address.trim() || null,
        notes: newOwner.notes.trim() || null,
      })
      // Select the newly created owner
      setSelected(created)
      onSelect(created)
      setShowCreate(false)
      setNewOwner({ name: '', phone: '', phone2: '', default_phone: 'phone', email: '', address: '', notes: '' })
    } catch (err) {
      setCreateError(err?.response?.data?.message || err.message || 'Failed to create owner')
    } finally {
      setCreating(false)
    }
  }

  const handleSelectOwner = (owner) => {
    setSelected(owner)
    onSelect(owner)
  }

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999999] p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-300">

        {/* Header */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-5 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {t('owners.selectProfile') || 'Choose Owner Profile'}
              </h2>
              <p className="text-sm text-white/70">
                {t('owners.selectProfileDesc') || 'Select an existing owner or create a new profile'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-xl transition-colors text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-5 py-3 border-b bg-gray-50 flex-shrink-0">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm bg-white"
                placeholder={t('owners.searchPlaceholder') || 'Search by name or phone...'}
              />
              {isSearching && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary animate-spin" />
              )}
            </div>
            <button
              onClick={() => { setShowCreate(true); setCreateError('') }}
              className="px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors flex items-center gap-2 text-sm font-medium whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {t('owners.createNew') || 'New Owner'}
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {showCreate ? (
            /* ── Create New Owner Form ── */
            <div className="max-w-lg mx-auto">
              <div className="flex items-center gap-2 mb-4">
                <button
                  onClick={() => setShowCreate(false)}
                  className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4 text-gray-500" />
                </button>
                <h3 className="text-base font-semibold text-gray-900">
                  {t('owners.createNewTitle') || 'Create New Owner Profile'}
                </h3>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('user.name') || 'Name'} *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      required
                      value={newOwner.name}
                      onChange={(e) => setNewOwner(p => ({ ...p, name: e.target.value }))}
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
                      placeholder={t('placeholders.ownerName') || 'Owner name'}
                      autoFocus
                    />
                  </div>
                </div>

                {/* Phone 1 & Phone 2 */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1">
                      {t('contracts.phone') || 'Phone'} 1
                      <input type="radio" name="defaultPhone" checked={newOwner.default_phone === 'phone'}
                        onChange={() => setNewOwner(p => ({ ...p, default_phone: 'phone' }))}
                        className="ml-2 accent-primary" />
                      <span className="text-xs text-primary font-normal">{newOwner.default_phone === 'phone' ? '★ default' : ''}</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input type="tel" value={newOwner.phone}
                        onChange={(e) => setNewOwner(p => ({ ...p, phone: e.target.value }))}
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
                        placeholder={t('placeholders.phone') || 'Phone 1'} />
                    </div>
                  </div>
                  <div>
                    <label className="flex items-center gap-1">
                      {t('contracts.phone') || 'Phone'} 2
                      <input type="radio" name="defaultPhone" checked={newOwner.default_phone === 'phone2'}
                        onChange={() => setNewOwner(p => ({ ...p, default_phone: 'phone2' }))}
                        className="ml-2 accent-primary" />
                      <span className="text-xs text-primary font-normal">{newOwner.default_phone === 'phone2' ? '★ default' : ''}</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input type="tel" value={newOwner.phone2}
                        onChange={(e) => setNewOwner(p => ({ ...p, phone2: e.target.value }))}
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
                        placeholder={t('placeholders.phone2') || 'Phone 2 (optional)'} />
                    </div>
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('user.email') || 'Email'}
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      value={newOwner.email}
                      onChange={(e) => setNewOwner(p => ({ ...p, email: e.target.value }))}
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
                      placeholder={t('user.email') || 'Email address'}
                    />
                  </div>
                </div>

                {/* Address */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('contracts.address') || 'Address'}
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={newOwner.address}
                      onChange={(e) => setNewOwner(p => ({ ...p, address: e.target.value }))}
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
                      placeholder={t('placeholders.address') || 'Address'}
                    />
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('contracts.notes') || 'Notes'}
                  </label>
                  <textarea
                    value={newOwner.notes}
                    onChange={(e) => setNewOwner(p => ({ ...p, notes: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm resize-none"
                    rows={2}
                    placeholder={t('placeholders.notes') || 'Optional notes'}
                  />
                </div>

                {createError && (
                  <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{createError}</p>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium"
                  >
                    {t('actions.cancel') || 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={creating || !newOwner.name.trim()}
                    className="flex-1 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {creating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    {t('owners.createAndSelect') || 'Create & Select'}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* ── Owner Cards Grid ── */
            <>
              {displayOwners.length === 0 && !isSearching && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-2xl bg-gray-100 mx-auto mb-4 flex items-center justify-center">
                    <User className="w-8 h-8 text-gray-300" />
                  </div>
                  <p className="text-gray-500 text-sm mb-4">
                    {query.trim()
                      ? (t('owners.noResults') || 'No owners found')
                      : (t('owners.noOwners') || 'No owner profiles yet')
                    }
                  </p>
                  <button
                    onClick={() => { setShowCreate(true); setCreateError('') }}
                    className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-700 transition-colors inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    {t('owners.createFirst') || 'Create First Owner'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {displayOwners.map((owner) => {
                  const isActive = selected?.id === owner.id
                  return (
                    <button
                      key={owner.id}
                      onClick={() => handleSelectOwner(owner)}
                      className={`relative w-full text-left p-4 rounded-xl border-2 transition-all duration-200 group hover:shadow-md ${
                        isActive
                          ? 'border-primary bg-primary/5 shadow-md shadow-primary/10'
                          : 'border-gray-200 hover:border-primary/30 bg-white'
                      }`}
                    >
                      {/* Selection indicator */}
                      {isActive && (
                        <div className="absolute top-3 right-3 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 text-white" />
                        </div>
                      )}

                      <div className="flex items-start gap-3">
                        {/* Avatar */}
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          isActive ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500 group-hover:bg-primary/10 group-hover:text-primary'
                        } transition-colors`}>
                          <User className="w-5 h-5" />
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-gray-900 text-sm truncate">
                            {owner.name}
                          </h4>
                          {(owner.phone || owner.phone2) && (
                            <div className="mt-1 space-y-0.5">
                              {owner.phone && (
                                <p className="text-xs text-gray-500 flex items-center gap-1">
                                  <Phone className="w-3 h-3" />
                                  {owner.phone}
                                  {owner.default_phone === owner.phone && <span className="text-primary font-bold">★</span>}
                                </p>
                              )}
                              {owner.phone2 && (
                                <p className="text-xs text-gray-400 flex items-center gap-1">
                                  <Phone className="w-3 h-3" />
                                  {owner.phone2}
                                  {owner.default_phone === owner.phone2 && <span className="text-primary font-bold">★</span>}
                                </p>
                              )}
                            </div>
                          )}
                          {owner.email && (
                            <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                              <Mail className="w-3 h-3" />
                              <span className="truncate">{owner.email}</span>
                            </p>
                          )}
                          {owner.address && (
                            <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3" />
                              <span className="truncate">{owner.address}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t bg-gray-50 px-5 py-3 flex items-center justify-between flex-shrink-0">
          <p className="text-xs text-gray-500">
            {displayOwners.length} {t('owners.profiles') || 'profiles'}
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-100 transition-colors text-sm font-medium"
            >
              {t('actions.cancel') || 'Cancel'}
            </button>
            {selected && (
              <button
                onClick={() => onSelect(selected)}
                className="px-5 py-2 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors text-sm font-medium flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                {t('owners.confirmSelection') || 'Confirm Selection'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
