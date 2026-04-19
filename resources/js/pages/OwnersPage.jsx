import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useOwnerStore, useLanguageStore } from '../lib/data'
import { useAuthStore } from '../lib/auth'
import InfiniteScrollSentinel from '../components/InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'
import {
  Search, Plus, User, Phone, Mail, MapPin,
  Edit3, X, Save, Loader2, Building2, ChevronRight, CheckCircle2,
} from 'lucide-react'

// ── Avatar helpers ─────────────────────────────────────────────────────────────
const AVATAR_COLORS = [
  ['bg-violet-500', 'text-violet-50'],
  ['bg-blue-500',   'text-blue-50'],
  ['bg-emerald-500','text-emerald-50'],
  ['bg-rose-500',   'text-rose-50'],
  ['bg-amber-500',  'text-amber-50'],
  ['bg-cyan-500',   'text-cyan-50'],
  ['bg-pink-500',   'text-pink-50'],
  ['bg-teal-500',   'text-teal-50'],
  ['bg-indigo-500', 'text-indigo-50'],
  ['bg-orange-500', 'text-orange-50'],
]
function avatarColor(name = '') {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffff
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}
function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || '?'
}

export default function OwnersPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuthStore()
  const { t, dir } = useLanguageStore()
  const isRtl = dir === 'rtl'
  const { owners, fetchOwners, addOwner, updateOwner, isLoading } = useOwnerStore()
  const refreshOwners = useOwnerStore(state => state.refreshOwners)

  // Selection mode for contract creation workflow
  const selectionMode = searchParams.get('mode') === 'select'
  const returnUrl = searchParams.get('returnUrl') || '/listings'

  const [query, setQuery] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editOwner, setEditOwner] = useState(null)
  const [form, setForm] = useState({ name: '', phone: '', phone2: '', default_phone: 'phone', email: '', address: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const itemsPerPage = 12

  // Server-side paginated state
  const [allOwners, setAllOwners] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMoreOwners, setHasMoreOwners] = useState(true)
  const [isFetching, setIsFetching] = useState(false)
  const [totalOwners, setTotalOwners] = useState(0)

  const fetchOwnersPage = useCallback(async (pageNum = 1) => {
    if (!user || isFetching) return
    setIsFetching(true)
    try {
      const result = await useOwnerStore.getState().fetchPaginatedOwners({
        page: pageNum,
        per_page: itemsPerPage,
        search: query || undefined,
      })
      const newData = result.data || []
      setAllOwners(prev => pageNum === 1 ? newData : [...prev, ...newData])
      setTotalOwners(result.total || 0)
      setCurrentPage(pageNum)
      setHasMoreOwners(pageNum < (result.lastPage || 1) && newData.length > 0)
    } catch (err) {
      console.error('Failed to fetch owners:', err)
    } finally {
      setIsFetching(false)
    }
  }, [user, query, isFetching])

  // Load first page on mount and when search changes
  useEffect(() => {
    setAllOwners([])
    setCurrentPage(1)
    setHasMoreOwners(true)
    setTotalOwners(0)
  }, [query, refreshOwners])

  useEffect(() => {
    if (user) fetchOwnersPage(1)
  }, [user, query, refreshOwners]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchMoreOwners = useCallback(() => {
    if (!isFetching && hasMoreOwners) {
      fetchOwnersPage(currentPage + 1)
    }
  }, [isFetching, hasMoreOwners, currentPage, fetchOwnersPage])

  const { sentinelRef: ownerSentinelRef } = useInfiniteScroll({ fetchMore: fetchMoreOwners, hasMore: hasMoreOwners, isLoading: isFetching })

  const visibleOwners = allOwners

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setSaving(true)
    setError('')
    try {
      const phoneVal = form.phone.trim()
      const phone2Val = form.phone2.trim()
      // At least one phone number is required
      if (!phoneVal && !phone2Val) {
        setError(t('errors.phoneRequired') || 'At least one phone number is required')
        setSaving(false)
        return
      }
      // Auto-set default: if only one phone exists use it; otherwise use user's radio selection
      const defaultPhone = (!phoneVal && phone2Val)
        ? phone2Val
        : (!phone2Val && phoneVal)
          ? phoneVal
          : (form.default_phone === 'phone2' ? phone2Val : phoneVal)
      const newOwner = await addOwner({
        name: form.name.trim(),
        phone: phoneVal || null,
        phone2: phone2Val || null,
        default_phone: defaultPhone || null,
        email: form.email.trim() || null,
        address: form.address.trim() || null,
        notes: form.notes.trim() || null,
      })
      setShowAddModal(false)
      setForm({ name: '', phone: '', phone2: '', default_phone: 'phone', email: '', address: '', notes: '' })

      // Prepend new owner to local list for immediate visibility
      if (newOwner?.id) {
        setAllOwners(prev => [newOwner, ...prev])
        setTotalOwners(prev => prev + 1)
      }
      
      // If in selection mode, auto-select the new owner and redirect back
      if (selectionMode && newOwner?.id) {
        const separator = returnUrl.includes('?') ? '&' : '?'
        navigate(`${returnUrl}${separator}owner_id=${newOwner.id}`)
      }
    } catch (err) {
      setError(err?.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(', ')
        : (err?.response?.data?.message || err.message || 'Failed'))
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = async (e) => {
    e.preventDefault()
    if (!editOwner) return
    setSaving(true)
    setError('')
    try {
      const phoneVal = form.phone.trim()
      const phone2Val = form.phone2.trim()
      // At least one phone number is required
      if (!phoneVal && !phone2Val) {
        setError(t('errors.phoneRequired') || 'At least one phone number is required')
        setSaving(false)
        return
      }
      // Auto-set default: if only one phone exists use it; otherwise use user's radio selection
      const defaultPhone = (!phoneVal && phone2Val)
        ? phone2Val
        : (!phone2Val && phoneVal)
          ? phoneVal
          : (form.default_phone === 'phone2' ? phone2Val : phoneVal)
      const updatedOwner = await updateOwner(editOwner.id, {
        name: form.name.trim(),
        phone: phoneVal || null,
        phone2: phone2Val || null,
        default_phone: defaultPhone || null,
        email: form.email.trim() || null,
        address: form.address.trim() || null,
        notes: form.notes.trim() || null,
      })
      // Update in local list
      if (updatedOwner?.id) {
        setAllOwners(prev => prev.map(o => o.id === updatedOwner.id ? updatedOwner : o))
      }
      setShowEditModal(false)
      setEditOwner(null)
      setForm({ name: '', phone: '', phone2: '', default_phone: 'phone', email: '', address: '', notes: '' })
    } catch (err) {
      setError(err?.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(', ')
        : (err?.response?.data?.message || err.message || 'Failed'))
    } finally {
      setSaving(false)
    }
  }



  const openEdit = (owner) => {
    setEditOwner(owner)
    // Normalize default_phone to 'phone' or 'phone2' identifier
    const defaultPhoneKey = (owner.phone2 && owner.default_phone === owner.phone2) ? 'phone2' : 'phone'
    setForm({ name: owner.name || '', phone: owner.phone || '', phone2: owner.phone2 || '', default_phone: defaultPhoneKey, email: owner.email || '', address: owner.address || '', notes: owner.notes || '' })
    setError('')
    setShowEditModal(true)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className={`${selectionMode ? 'bg-gradient-to-r from-emerald-600 to-emerald-700' : 'bg-gradient-to-r from-primary to-blue-700'} px-6 pt-8 pb-6`}>
        <div className="max-w-7xl mx-auto">
          {selectionMode && (
            <div className="mb-4 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-3.5 flex items-start gap-3">
              <CheckCircle2 size={18} className="text-white shrink-0 mt-0.5" />
              <div>
                <p className="text-white font-semibold text-sm">{t('owners.contractSelectionMode') || 'Select or Create an Owner Profile'}</p>
                <p className="text-white/70 text-xs mt-0.5">{t('owners.selectionHint') || 'Choose an existing owner or create a new one to continue'}</p>
              </div>
            </div>
          )}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white leading-tight">
                {selectionMode ? (t('owners.selectOwner') || 'Select Owner') : (t('navigation.owners') || 'Owners')}
              </h1>
              <p className="text-white/60 text-sm mt-0.5">
                {isLoading ? '...' : `${allOwners.length} ${t('owners.total') || 'profiles'}`}
              </p>
            </div>
            {user?.role !== 'super_admin' && (
              <button
                onClick={() => { setForm({ name: '', phone: '', phone2: '', default_phone: 'phone', email: '', address: '', notes: '' }); setError(''); setShowAddModal(true) }}
                className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white rounded-xl font-semibold text-sm transition-all backdrop-blur-sm border border-white/20"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">{selectionMode ? (t('owners.createAndSelect') || 'New Owner') : (t('actions.add') || 'Add Owner')}</span>
                <span className="sm:hidden">{t('actions.add') || 'Add'}</span>
              </button>
            )}
          </div>

          {/* Search */}
          <div className="mt-4 relative max-w-lg">
            <Search size={16} className={`absolute ${isRtl ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none`} />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={t('owners.searchByNamePhoneId') || 'Search by name, phone, or ID...'}
              className={`w-full ${isRtl ? 'pr-10 pl-9' : 'pl-10 pr-9'} py-2.5 bg-white shadow-sm border-2 border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 hover:border-gray-300 transition-all text-sm font-medium`}
            />
            {query && (
              <button onClick={() => setQuery('')} className={`absolute ${isRtl ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors`}>
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Owner Cards Grid ──────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {isLoading && owners.length === 0 ? (
          /* Skeleton loading */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 animate-pulse">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gray-200 shrink-0" />
                  <div className="flex-1 space-y-2 pt-1">
                    <div className="h-3.5 bg-gray-200 rounded-full w-3/4" />
                    <div className="h-3 bg-gray-100 rounded-full w-1/2" />
                  </div>
                </div>
                <div className="h-2.5 bg-gray-100 rounded-full w-2/3" />
              </div>
            ))}
          </div>
        ) : allOwners.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-20 h-20 mx-auto mb-5 rounded-3xl bg-white border border-gray-100 shadow-sm flex items-center justify-center">
              <User size={32} className="text-gray-300" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1.5">
              {query ? (t('owners.noSearchResults') || 'No results found') : (t('owners.noOwners') || 'No Owners Yet')}
            </h3>
            <p className="text-sm text-gray-400 max-w-[260px]">
              {query
                ? (t('owners.tryDifferentSearch') || 'Try searching by a different name or phone number')
                : (t('owners.addFirst') || 'Add your first owner profile to get started')}
            </p>
            {!query && user?.role !== 'super_admin' && (
              <button
                onClick={() => { setForm({ name: '', phone: '', phone2: '', default_phone: 'phone', email: '', address: '', notes: '' }); setError(''); setShowAddModal(true) }}
                className="mt-5 flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl font-semibold text-sm shadow-sm shadow-primary/25 hover:bg-blue-700 transition-colors"
              >
                <Plus size={16} /> {t('owners.addOwner') || 'Add Owner'}
              </button>
            )}
          </div>
        ) : (
          <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {visibleOwners.map(owner => {
              const [bg, fg] = avatarColor(owner.name || '')
              const displayPhone = owner.default_phone || owner.phone
              const secondPhone = (owner.phone2 && owner.phone2 !== displayPhone) ? owner.phone2 : null
              return (
              <div
                key={owner.id}
                className={`group bg-white rounded-2xl border shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden cursor-pointer flex flex-col ${
                  selectionMode
                    ? 'border-gray-200 hover:border-emerald-400 hover:ring-2 hover:ring-emerald-200'
                    : 'border-gray-100 hover:border-primary/30 hover:-translate-y-0.5'
                }`}
                onClick={() => {
                  if (selectionMode) {
                    const separator = returnUrl.includes('?') ? '&' : '?'
                    navigate(`${returnUrl}${separator}owner_id=${owner.id}`)
                  } else {
                    navigate(`/owners/${owner.id}`)
                  }
                }}
              >
                {/* Card body */}
                <div className="p-5 flex-1">
                  <div className="flex items-start gap-3.5">
                    {/* Avatar */}
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 font-bold text-[15px] ${bg} ${fg}`}>
                      {initials(owner.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-900 text-sm leading-tight truncate">{owner.name}</h3>
                      {displayPhone && (
                        <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                          <Phone size={10} className="shrink-0" />
                          <span className="truncate">{displayPhone}</span>
                          {secondPhone && <span className="text-gray-300 shrink-0">· {secondPhone}</span>}
                        </p>
                      )}
                      {owner.email && (
                        <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5 truncate">
                          <Mail size={10} className="shrink-0" /> {owner.email}
                        </p>
                      )}
                      {owner.address && (
                        <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5 truncate">
                          <MapPin size={10} className="shrink-0" /> {owner.address}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Projects list */}
                  {owner.projects && owner.projects.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3 pt-3 border-t border-gray-50">
                      {owner.projects.slice(0, 3).map(proj => (
                        <span key={proj.id} className="inline-flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded-md font-medium">
                          <Building2 size={8} /> {proj.name}
                        </span>
                      ))}
                      {owner.projects.length > 3 && (
                        <span className="text-[9px] px-1.5 py-0.5 bg-gray-100 text-gray-400 rounded-md font-medium">
                          +{owner.projects.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Card footer */}
                <div className={`px-5 py-3 border-t flex items-center justify-between ${
                  selectionMode ? 'border-emerald-50 bg-emerald-50/50' : 'border-gray-50 bg-gray-50/50'
                }`}>
                  {selectionMode ? (
                    <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold">
                      <CheckCircle2 size={14} /> {t('actions.select') || 'Select'}
                    </div>
                  ) : (
                    <span className="text-[10px] text-gray-400 font-medium">#{owner.id}</span>
                  )}
                  <div className={`flex items-center gap-1 ${selectionMode ? '' : 'opacity-0 group-hover:opacity-100'} transition-opacity`}>
                    {!selectionMode && user?.role !== 'super_admin' && (
                      <button
                        onClick={(e) => { e.stopPropagation(); openEdit(owner) }}
                        className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                        title={t('actions.edit') || 'Edit'}
                      >
                        <Edit3 size={13} />
                      </button>
                    )}
                    <ChevronRight size={14} className="text-gray-300 group-hover:text-gray-400 transition-colors" />
                  </div>
                </div>
              </div>
              )
            })}
          </div>
          <InfiniteScrollSentinel
            sentinelRef={ownerSentinelRef}
            isLoading={isFetching}
            hasMore={hasMoreOwners}
            total={totalOwners}
            loadedCount={visibleOwners.length}
          />
          </>
        )}
      </div>

      {/* Add Owner Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">{t('owners.addOwner') || 'Add Owner'}</h2>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-gray-100 rounded-xl"><X size={20} /></button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('user.name') || 'Name'} *</label>
                <input type="text" required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" placeholder={t('placeholders.ownerName') || 'Full name'} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-2">
                    {t('contracts.phone') || 'Phone'} 1
                    <input type="radio" name="addDefaultPhone" checked={form.default_phone !== 'phone2'}
                      onChange={() => setForm(p => ({ ...p, default_phone: 'phone' }))}
                      className="accent-primary" />
                    <span className="text-xs text-primary">{form.default_phone !== 'phone2' ? `★ ${t('forms.default')}` : ''}</span>
                  </label>
                  <input type="tel" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" placeholder={t('placeholders.phone') || '+964...'} />
                </div>
                <div>
                  <label className="flex items-center gap-2">
                    {t('contracts.phone') || 'Phone'} 2
                    <input type="radio" name="addDefaultPhone" checked={form.default_phone === 'phone2'}
                      onChange={() => setForm(p => ({ ...p, default_phone: 'phone2' }))}
                      className="accent-primary" />
                    <span className="text-xs text-primary">{form.default_phone === 'phone2' ? `★ ${t('forms.default')}` : ''}</span>
                  </label>
                  <input type="tel" value={form.phone2} onChange={e => setForm(p => ({ ...p, phone2: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" placeholder={t('placeholders.phone2') || 'Optional'} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('user.email') || 'Email'}</label>
                <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" placeholder={t('placeholders.email')} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.address') || 'Address'}</label>
                <input type="text" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.notes') || 'Notes'}</label>
                <textarea rows={2} value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none resize-none text-sm" />
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium">
                  {t('actions.cancel') || 'Cancel'}
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-60 text-sm font-bold">
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  {t('actions.save') || 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Owner Modal */}
      {showEditModal && editOwner && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">{t('owners.editOwner') || 'Edit Owner'}</h2>
              <button onClick={() => setShowEditModal(false)} className="p-2 hover:bg-gray-100 rounded-xl"><X size={20} /></button>
            </div>
            <form onSubmit={handleEdit} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('user.name') || 'Name'} *</label>
                <input type="text" required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-2">
                    {t('contracts.phone') || 'Phone'} 1
                    <input type="radio" name="editDefaultPhone" checked={form.default_phone !== 'phone2'}
                      onChange={() => setForm(p => ({ ...p, default_phone: 'phone' }))}
                      className="accent-primary" />
                    <span className="text-xs text-primary">{form.default_phone !== 'phone2' ? `★ ${t('forms.default')}` : ''}</span>
                  </label>
                  <input type="tel" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" />
                </div>
                <div>
                  <label className="flex items-center gap-2">
                    {t('contracts.phone') || 'Phone'} 2
                    <input type="radio" name="editDefaultPhone" checked={form.default_phone === 'phone2'}
                      onChange={() => setForm(p => ({ ...p, default_phone: 'phone2' }))}
                      className="accent-primary" />
                    <span className="text-xs text-primary">{form.default_phone === 'phone2' ? `★ ${t('forms.default')}` : ''}</span>
                  </label>
                  <input type="tel" value={form.phone2} onChange={e => setForm(p => ({ ...p, phone2: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" placeholder={t('placeholders.phone2') || 'Optional'} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('user.email') || 'Email'}</label>
                <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.address') || 'Address'}</label>
                <input type="text" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('property.notes') || 'Notes'}</label>
                <textarea rows={2} value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none resize-none text-sm" />
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowEditModal(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium">
                  {t('actions.cancel') || 'Cancel'}
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-60 text-sm font-bold">
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  {t('actions.save') || 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
