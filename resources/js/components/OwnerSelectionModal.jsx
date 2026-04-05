import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import {
  Search, Plus, User, Phone, Mail, MapPin,
  X, Check, Loader2, Building2, Globe, Star, Filter, Users,
  ChevronLeft,
} from 'lucide-react'
import { useOwnerStore } from '../lib/data'

/**
 * OwnerSelectionModal — v4 (Stable Fixed-Height Design)
 * ──────────────────────────────────────────────────────
 * Props:
 *   open        – boolean
 *   onClose     – () => void
 *   onSelect    – (owner) => void
 *   t           – translation fn
 *   preSelected – owner | null
 *   projectId   – number | null
 *   projectName – string | null
 */

function avatarColor(name = '') {
  const colors = [
    ['bg-blue-500',   'text-blue-50'],
    ['bg-violet-500', 'text-violet-50'],
    ['bg-emerald-500','text-emerald-50'],
    ['bg-rose-500',   'text-rose-50'],
    ['bg-amber-500',  'text-amber-50'],
    ['bg-cyan-500',   'text-cyan-50'],
    ['bg-pink-500',   'text-pink-50'],
    ['bg-teal-500',   'text-teal-50'],
    ['bg-indigo-500', 'text-indigo-50'],
    ['bg-orange-500', 'text-orange-50'],
  ]
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) & 0xffff
  return colors[hash % colors.length]
}

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || '?'
}

export default function OwnerSelectionModal({
  open, onClose, onSelect, t,
  preSelected = null,
  projectId = null,
  projectName = null,
}) {
  const { searchOwners, addOwner, fetchOwners, fetchProjectOwners } = useOwnerStore()

  const [scope, setScope] = useState(() => projectId ? 'current_project' : 'all')
  const [allOwners, setAllOwners] = useState([])
  const [projectOwners, setProjectOwners] = useState([])
  const [mainOwners, setMainOwners] = useState([])
  const [projectTypeOwners, setProjectTypeOwners] = useState([])
  const [searchResults, setSearchResults] = useState([])
  const [query, setQuery] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSearching, setIsSearching] = useState(false)

  const [showCreate, setShowCreate] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [newOwner, setNewOwner] = useState({
    name: '', phone: '', phone2: '', default_phone: 'phone', email: '', address: '', notes: ''
  })

  const [selected, setSelected] = useState(preSelected)
  const [visible, setVisible] = useState(false)
  const searchRef = useRef(null)
  const debounceRef = useRef(null)
  const listRef = useRef(null)

  // ── Animate in/out ────────────────────────────────────────────
  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => setVisible(true))
    } else {
      setVisible(false)
    }
  }, [open])

  // ── Load owners when modal opens ──────────────────────────────
  const loadOwners = useCallback(async () => {
    setIsLoading(true)
    try {
      const [all, proj, main, projType] = await Promise.all([
        fetchOwners(),
        projectId ? fetchProjectOwners(projectId) : Promise.resolve([]),
        fetchOwners({ context: 'main' }),
        fetchOwners({ type: 'project' }),
      ])
      setAllOwners(Array.isArray(all) ? all : [])
      setProjectOwners(Array.isArray(proj) ? proj : [])
      setMainOwners(Array.isArray(main) ? main : [])
      setProjectTypeOwners(Array.isArray(projType) ? projType : [])
    } finally {
      setIsLoading(false)
    }
  }, [fetchOwners, fetchProjectOwners, projectId])

  useEffect(() => {
    if (open) {
      setSelected(preSelected)
      setShowCreate(false)
      setQuery('')
      setSearchResults([])
      setCreateError('')
      setScope(projectId ? 'current_project' : 'all')
      setNewOwner({ name: '', phone: '', phone2: '', default_phone: 'phone', email: '', address: '', notes: '' })
      loadOwners()
      setTimeout(() => searchRef.current?.focus(), 200)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Debounced search ──────────────────────────────────────────
  const handleSearch = useCallback((q) => {
    setQuery(q)
    if (listRef.current) listRef.current.scrollTop = 0
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!q.trim()) { setSearchResults([]); setIsSearching(false); return }
    setIsSearching(true)
    debounceRef.current = setTimeout(async () => {
      const params = {}
      if (scope === 'current_project' && projectId) params.project_id = projectId
      else if (scope === 'main') params.context = 'main'
      else if (scope === 'project_owners') params.type = 'project'
      const data = await searchOwners(q.trim(), params)
      setSearchResults(Array.isArray(data) ? data : [])
      setIsSearching(false)
    }, 250)
  }, [searchOwners, scope, projectId])

  const handleScopeChange = (newScope) => {
    setScope(newScope)
    setQuery('')
    setSearchResults([])
    if (listRef.current) listRef.current.scrollTop = 0
  }

  useEffect(() => {
    if (query.trim()) handleSearch(query)
  }, [scope]) // eslint-disable-line react-hooks/exhaustive-deps

  const baseList = scope === 'current_project' ? projectOwners
    : scope === 'main' ? mainOwners
    : scope === 'project_owners' ? projectTypeOwners
    : allOwners
  const displayOwners = query.trim() ? searchResults : baseList

  // ── Create new owner ──────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newOwner.name.trim()) return
    setCreating(true)
    setCreateError('')
    try {
      const defaultPhone = newOwner.default_phone === 'phone2'
        ? (newOwner.phone2.trim() || newOwner.phone.trim())
        : (newOwner.phone.trim() || newOwner.phone2.trim())
      const payload = {
        name: newOwner.name.trim(),
        phone: newOwner.phone.trim() || null,
        phone2: newOwner.phone2.trim() || null,
        default_phone: defaultPhone || null,
        email: newOwner.email.trim() || null,
        address: newOwner.address.trim() || null,
        notes: newOwner.notes.trim() || null,
      }
      if (projectId) payload.project_id = projectId
      const created = await addOwner(payload)
      setAllOwners(prev => [created, ...prev])
      if (projectId) {
        setProjectOwners(prev => [created, ...prev])
        setProjectTypeOwners(prev => [created, ...prev])
      } else {
        setMainOwners(prev => [created, ...prev])
      }
      setSelected(created)
      onSelect(created)
      setShowCreate(false)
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

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape' && open) onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null

  const hasProjectMode = Boolean(projectId)

  const tabs = [
    ...(hasProjectMode ? [{
      id: 'current_project',
      icon: <Building2 className="w-3.5 h-3.5" />,
      label: projectName || t('projects.currentProject') || 'This Project',
      count: projectOwners.length,
    }] : []),
    { id: 'main',           icon: <Globe className="w-3.5 h-3.5" />,  label: t('owners.mainOwners') || 'Main',    count: mainOwners.length },
    { id: 'project_owners', icon: <Users className="w-3.5 h-3.5" />,  label: t('owners.projectOwners') || 'Project', count: projectTypeOwners.length },
    { id: 'all',            icon: <Filter className="w-3.5 h-3.5" />, label: t('owners.allOwners') || 'All',      count: allOwners.length },
  ]

  return createPortal(
    /* ── Backdrop ── */
    <div
      className="fixed inset-0 z-[9999999] flex items-end sm:items-center justify-center"
      style={{
        transition: 'background-color 220ms ease, backdrop-filter 220ms ease',
        backgroundColor: visible ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0)',
        backdropFilter: visible ? 'blur(4px)' : 'blur(0px)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      {/* ── Panel — FIXED SIZE, never resizes based on content ── */}
      <div
        className="bg-white w-full sm:max-w-lg flex flex-col overflow-hidden
                   rounded-t-[28px] sm:rounded-2xl shadow-2xl
                   h-[85dvh] sm:h-[600px]"
        style={{
          transition: 'transform 280ms cubic-bezier(0.32, 0.72, 0, 1), opacity 220ms ease',
          transform: visible ? 'translateY(0) scale(1)' : 'translateY(48px) scale(0.97)',
          opacity: visible ? 1 : 0,
        }}
        onClick={(e) => e.stopPropagation()}
      >

        {/* ─── Pill handle (mobile only) ─── */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>

        {showCreate ? (
          /* ════════════════════════════════
             CREATE FORM VIEW
          ════════════════════════════════ */
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100 flex-shrink-0">
              <button
                onClick={() => { setShowCreate(false); setCreateError('') }}
                className="p-1.5 -ml-1 hover:bg-gray-100 rounded-xl transition-colors text-gray-500"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h2 className="text-sm font-bold text-gray-900 flex-1">
                {t('owners.createNewTitle') || 'Create New Owner'}
              </h2>
              <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-xl transition-colors text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable form */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <form id="create-owner-form" onSubmit={handleCreate} className="space-y-3">
                {/* Name */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                    {t('user.name') || 'Full Name'} *
                  </label>
                  <div className="relative">
                    <User className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text" required autoFocus
                      value={newOwner.name}
                      onChange={(e) => setNewOwner(p => ({ ...p, name: e.target.value }))}
                      className="w-full ps-9 pe-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm transition-shadow"
                      placeholder={t('placeholders.fullName') || 'Enter full name...'}
                    />
                  </div>
                </div>

                {/* Phones */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                    {t('contracts.phone') || 'Phone Numbers'}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <Phone className="absolute start-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                      <input type="tel" value={newOwner.phone}
                        onChange={(e) => setNewOwner(p => ({ ...p, phone: e.target.value }))}
                        className="w-full ps-8 pe-8 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm transition-shadow"
                        placeholder="Phone 1" />
                      <button
                        type="button"
                        onClick={() => setNewOwner(p => ({ ...p, default_phone: 'phone' }))}
                        className={`absolute end-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
                          newOwner.default_phone === 'phone' ? 'border-primary bg-primary' : 'border-gray-300 hover:border-primary/50'
                        }`}
                        title="Set as default"
                      >
                        {newOwner.default_phone === 'phone' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </button>
                    </div>
                    <div className="relative">
                      <Phone className="absolute start-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                      <input type="tel" value={newOwner.phone2}
                        onChange={(e) => setNewOwner(p => ({ ...p, phone2: e.target.value }))}
                        className="w-full ps-8 pe-8 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm transition-shadow"
                        placeholder={t('placeholders.phone2') || 'Phone 2 (opt.)'} />
                      <button
                        type="button"
                        onClick={() => setNewOwner(p => ({ ...p, default_phone: 'phone2' }))}
                        className={`absolute end-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
                          newOwner.default_phone === 'phone2' ? 'border-primary bg-primary' : 'border-gray-300 hover:border-primary/50'
                        }`}
                        title="Set as default"
                      >
                        {newOwner.default_phone === 'phone2' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </button>
                    </div>
                  </div>
                  {(newOwner.phone || newOwner.phone2) && (
                    <p className="text-[10px] text-gray-400 mt-1 ps-1">
                      {newOwner.default_phone === 'phone' ? newOwner.phone : newOwner.phone2}
                      {' '}<span className="text-primary font-semibold">* default</span>
                    </p>
                  )}
                </div>

                {/* Email */}
                <div className="relative">
                  <Mail className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="email" value={newOwner.email}
                    onChange={(e) => setNewOwner(p => ({ ...p, email: e.target.value }))}
                    className="w-full ps-9 pe-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm transition-shadow"
                    placeholder={t('user.email') || 'Email (optional)'} />
                </div>

                {/* Address */}
                <div className="relative">
                  <MapPin className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="text" value={newOwner.address}
                    onChange={(e) => setNewOwner(p => ({ ...p, address: e.target.value }))}
                    className="w-full ps-9 pe-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm transition-shadow"
                    placeholder={t('contracts.address') || 'Address (optional)'} />
                </div>

                {/* Notes */}
                <textarea value={newOwner.notes}
                  onChange={(e) => setNewOwner(p => ({ ...p, notes: e.target.value }))}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm resize-none transition-shadow"
                  rows={2}
                  placeholder={t('contracts.notes') || 'Notes (optional)'} />

                {createError && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-100 px-3 py-2 rounded-xl">{createError}</p>
                )}
              </form>
            </div>

            {/* Footer buttons */}
            <div className="flex gap-2.5 px-5 py-4 border-t border-gray-100 flex-shrink-0">
              <button type="button" onClick={() => { setShowCreate(false); setCreateError('') }}
                className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 text-sm font-semibold transition-colors">
                {t('actions.cancel') || 'Cancel'}
              </button>
              <button
                type="submit"
                form="create-owner-form"
                disabled={creating || !newOwner.name.trim()}
                className="flex-1 py-2.5 bg-primary text-white rounded-xl hover:bg-blue-700 text-sm font-semibold transition-colors disabled:opacity-40 flex items-center justify-center gap-2 shadow-sm"
              >
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {t('owners.createAndSelect') || 'Create & Select'}
              </button>
            </div>
          </div>

        ) : (
          /* ════════════════════════════════
             OWNER SELECTION VIEW
          ════════════════════════════════ */
          <div className="flex flex-col h-full">

            {/* ─── Header ─── */}
            <div className="px-5 pt-4 sm:pt-5 pb-3 flex-shrink-0">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-[15px] font-bold text-gray-900 leading-tight">
                      {t('owners.selectProfile') || 'Select Owner'}
                    </h2>
                    {hasProjectMode && (
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {projectName || t('projects.project') || 'Project'}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-1.5 hover:bg-gray-100 rounded-xl transition-colors text-gray-400 mt-0.5"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>

            {/* ─── Search bar ─── */}
            <div className="px-4 pb-2 flex-shrink-0">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    ref={searchRef}
                    type="text"
                    value={query}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="w-full ps-9 pe-9 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/10 focus:border-primary focus:bg-white outline-none text-sm transition-all"
                    placeholder={t('owners.searchPlaceholder') || 'Search by name or phone...'}
                  />
                  {query ? (
                    <button
                      onClick={() => handleSearch('')}
                      className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-gray-300 hover:bg-gray-400 flex items-center justify-center transition-colors"
                    >
                      <X className="w-2.5 h-2.5 text-white" />
                    </button>
                  ) : isSearching ? (
                    <Loader2 className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary animate-spin" />
                  ) : null}
                </div>
                <button
                  onClick={() => { setShowCreate(true); setCreateError('') }}
                  className="px-3.5 py-2.5 bg-primary text-white rounded-xl hover:bg-blue-700 active:scale-95 transition-all flex items-center gap-1.5 text-sm font-bold whitespace-nowrap shadow-sm shadow-primary/25"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">{t('owners.createNew') || 'New'}</span>
                </button>
              </div>
            </div>

            {/* ─── Scope Tabs ─── */}
            <div className="px-4 pb-2 flex-shrink-0">
              <div className="flex gap-1 bg-gray-100 rounded-xl p-1 overflow-x-auto scrollbar-none">
                {tabs.map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => handleScopeChange(tab.id)}
                    className={`flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap flex-shrink-0 ${
                      scope === tab.id
                        ? 'bg-white text-primary shadow-sm'
                        : 'text-gray-500 hover:text-gray-700 hover:bg-white/50'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {tab.count > 0 && (
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full leading-none ${
                        scope === tab.id ? 'bg-primary/10 text-primary' : 'bg-gray-200 text-gray-500'
                      }`}>
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* ─── Results info bar ─── */}
            <div className="px-5 pb-1.5 flex-shrink-0 flex items-center justify-between min-h-[20px]">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
                {query.trim()
                  ? `${displayOwners.length} ${t('owners.resultsFor') || 'result(s) for'} "${query}"`
                  : isLoading
                    ? t('loading') || 'Loading...'
                    : `${displayOwners.length} ${t('owners.profilesLabel') || 'profiles'}`
                }
              </span>
              {selected && (
                <span className="text-[11px] text-primary font-semibold flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  {selected.name}
                </span>
              )}
            </div>

            {/* ─── SCROLLABLE LIST — flex-1 + overflow-y-auto, the panel is fixed height so this never resizes the modal ─── */}
            <div
              ref={listRef}
              className="flex-1 overflow-y-auto px-4 pb-4 overscroll-contain min-h-0"
              style={{ scrollbarWidth: 'thin', scrollbarColor: '#e2e8f0 transparent' }}
            >
              {isLoading ? (
                <div className="space-y-2 pt-1">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3 px-3.5 py-3 rounded-xl border border-gray-100 animate-pulse">
                      <div className="w-10 h-10 rounded-xl bg-gray-200 shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 bg-gray-200 rounded-full w-2/3" />
                        <div className="h-2.5 bg-gray-100 rounded-full w-1/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : displayOwners.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full py-8 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-gray-100 mb-4 flex items-center justify-center">
                    <User className="w-7 h-7 text-gray-300" />
                  </div>
                  {scope === 'current_project' && !query.trim() ? (
                    <>
                      <p className="text-sm font-bold text-gray-600 mb-1">
                        {t('owners.noProjectOwners') || 'No owners in this project yet'}
                      </p>
                      <p className="text-xs text-gray-400 mb-4 max-w-[220px]">
                        {t('owners.noProjectOwnersHint') || 'Owners appear here once linked to a listing in this project'}
                      </p>
                      <button
                        onClick={() => handleScopeChange('all')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        {t('owners.showAllOwners') || 'Show All Owners'}
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-bold text-gray-600 mb-1">
                        {query.trim() ? (t('owners.noResults') || 'No owners found') : (t('owners.noOwners') || 'No profiles yet')}
                      </p>
                      {query.trim() && (
                        <p className="text-xs text-gray-400 mb-4">
                          {t('owners.tryDifferent') || 'Try a different name or phone number'}
                        </p>
                      )}
                      <button
                        onClick={() => { setShowCreate(true); setCreateError('') }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors mt-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {t('owners.createFirst') || 'Create New Owner'}
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5 pt-0.5">
                  {displayOwners.map((owner) => {
                    const isActive = String(selected?.id) === String(owner.id)
                    const [bg] = avatarColor(owner.name)
                    const ownerType = owner.type || 'main'
                    const inProject = scope === 'all' && hasProjectMode && projectOwners.some(p => String(p.id) === String(owner.id))
                    const displayPhone = owner.default_phone || owner.phone || owner.phone2

                    return (
                      <button
                        key={owner.id}
                        onClick={() => handleSelectOwner(owner)}
                        className={`w-full text-start flex items-center gap-3 px-3.5 py-3
                          rounded-xl border transition-all duration-150 group
                          ${isActive
                            ? 'border-primary/40 bg-primary/[0.04] shadow-sm'
                            : 'border-gray-100 hover:border-primary/20 hover:bg-gray-50/70 bg-white'
                          }`}
                      >
                        {/* Avatar */}
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white font-bold text-[13px] transition-all duration-150 ${isActive ? 'bg-primary' : bg}`}>
                          {initials(owner.name)}
                        </div>

                        {/* Name + phone */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`text-sm font-bold truncate transition-colors ${isActive ? 'text-primary' : 'text-gray-900'}`}>
                              {owner.name}
                            </span>
                            {ownerType === 'project' && (
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 uppercase shrink-0">
                                {t('owners.projectLabel') || 'Project'}
                              </span>
                            )}
                            {ownerType === 'main' && scope === 'all' && !inProject && (
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 uppercase shrink-0">
                                {t('owners.mainLabel') || 'Main'}
                              </span>
                            )}
                            {inProject && (
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100 shrink-0 uppercase">
                                {t('projects.inProject') || 'IN PROJECT'}
                              </span>
                            )}
                          </div>
                          {displayPhone && (
                            <p className={`text-xs mt-0.5 flex items-center gap-1 truncate ${isActive ? 'text-primary/70' : 'text-gray-500'}`}>
                              <Phone className="w-3 h-3 shrink-0" />
                              {displayPhone}
                              {owner.phone2 && owner.phone && owner.phone2 !== owner.phone && (
                                <span className="text-gray-400 text-[10px]">· {owner.phone2}</span>
                              )}
                            </p>
                          )}
                        </div>

                        {/* Check indicator */}
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all duration-150 ${
                          isActive
                            ? 'bg-primary scale-110'
                            : 'border-2 border-gray-200 group-hover:border-primary/40'
                        }`}>
                          {isActive && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
