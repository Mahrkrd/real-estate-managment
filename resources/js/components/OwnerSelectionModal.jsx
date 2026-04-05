import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import {
  Search, Plus, User, Phone, Mail, MapPin,
  X, Check, Loader2, Building2, Globe, Star, Filter, Users
} from 'lucide-react'
import { useOwnerStore } from '../lib/data'

/**
 * OwnerSelectionModal — v3 (Advanced Filtering)
 * ──────────────────────────────────────────────
 * Props:
 *   open        – boolean
 *   onClose     – () => void
 *   onSelect    – (owner) => void
 *   t           – translation fn
 *   preSelected – owner | null
 *   projectId   – number | null  → enables "Current Project" scope tab
 *   projectName – string | null  → label for the project tab
 */

// Generate a stable color from name for the avatar
function avatarColor(name = '') {
  const colors = [
    'bg-blue-500', 'bg-violet-500', 'bg-emerald-500', 'bg-rose-500',
    'bg-amber-500', 'bg-cyan-500', 'bg-pink-500', 'bg-teal-500',
    'bg-indigo-500', 'bg-orange-500'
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

  // scope: 'current_project' | 'project_owners' | 'main' | 'all'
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
  const searchRef = useRef(null)
  const debounceRef = useRef(null)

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
      setTimeout(() => searchRef.current?.focus(), 150)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Debounced search ──────────────────────────────────────────
  const handleSearch = useCallback((q) => {
    setQuery(q)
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

  // Re-run search when scope changes (so results reflect new scope)
  useEffect(() => {
    if (query.trim()) handleSearch(query)
  }, [scope]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Owners list to display ────────────────────────────────────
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
      // If inside a project, auto-attach to that project
      if (projectId) {
        payload.project_id = projectId
      }
      const created = await addOwner(payload)
      // Refresh lists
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

  // ── Close on Escape ────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape' && open) onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null

  const hasProjectMode = Boolean(projectId)

  return createPortal(
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-[9999999] p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-6 duration-300">

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <User className="w-4.5 h-4.5 text-primary" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-gray-900 leading-tight">
                {t('owners.selectProfile') || 'Select Owner'}
              </h2>
              {hasProjectMode && (
                <p className="text-[11px] text-gray-400 leading-tight">
                  {projectName || t('projects.project') || 'Project'}
                </p>
              )}
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors text-gray-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Search + Create ── */}
        <div className="px-4 pb-2 flex-shrink-0">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full ps-9 pe-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm bg-gray-50 focus:bg-white transition-colors"
                placeholder={t('owners.searchPlaceholder') || 'Search by name or phone…'}
              />
              {isSearching && (
                <Loader2 className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary animate-spin" />
              )}
            </div>
            <button
              onClick={() => { setShowCreate(true); setCreateError('') }}
              className="px-3.5 py-2.5 bg-primary text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap shadow-sm shadow-primary/20"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">{t('owners.createNew') || 'New'}</span>
            </button>
          </div>
        </div>

        {/* ── Scope Tabs ── */}
        {!showCreate && (
          <div className="px-4 pb-2 flex-shrink-0">
            <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 overflow-x-auto">
              {hasProjectMode && (
                <button
                  onClick={() => setScope('current_project')}
                  className={`flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    scope === 'current_project'
                      ? 'bg-white text-primary shadow-sm shadow-gray-200'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  {projectName || t('projects.currentProject') || 'This Project'}
                  {projectOwners.length > 0 && (
                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                      scope === 'current_project' ? 'bg-primary/10 text-primary' : 'bg-gray-200 text-gray-500'
                    }`}>
                      {projectOwners.length}
                    </span>
                  )}
                </button>
              )}
              <button
                onClick={() => setScope('main')}
                className={`flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  scope === 'main'
                    ? 'bg-white text-primary shadow-sm shadow-gray-200'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                {t('owners.mainOwners') || 'Main'}
                {mainOwners.length > 0 && (
                  <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                    scope === 'main' ? 'bg-primary/10 text-primary' : 'bg-gray-200 text-gray-500'
                  }`}>
                    {mainOwners.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setScope('project_owners')}
                className={`flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  scope === 'project_owners'
                    ? 'bg-white text-primary shadow-sm shadow-gray-200'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                {t('owners.projectOwners') || 'Project'}
                {projectTypeOwners.length > 0 && (
                  <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                    scope === 'project_owners' ? 'bg-primary/10 text-primary' : 'bg-gray-200 text-gray-500'
                  }`}>
                    {projectTypeOwners.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setScope('all')}
                className={`flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  scope === 'all'
                    ? 'bg-white text-primary shadow-sm shadow-gray-200'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                {t('owners.allOwners') || 'All'}
                {allOwners.length > 0 && (
                  <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                    scope === 'all' ? 'bg-primary/10 text-primary' : 'bg-gray-200 text-gray-500'
                  }`}>
                    {allOwners.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ── Content ── */}
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {showCreate ? (
            /* ── Create Form ── */
            <div className="max-w-md mx-auto py-2">
              <div className="flex items-center gap-2 mb-4">
                <button onClick={() => setShowCreate(false)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-400">
                  <X className="w-4 h-4" />
                </button>
                <h3 className="text-sm font-bold text-gray-900">{t('owners.createNewTitle') || 'Create New Owner'}</h3>
              </div>

              <form onSubmit={handleCreate} className="space-y-3">
                {/* Name */}
                <div className="relative">
                  <User className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text" required autoFocus
                    value={newOwner.name}
                    onChange={(e) => setNewOwner(p => ({ ...p, name: e.target.value }))}
                    className="w-full ps-9 pe-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
                    placeholder={`${t('user.name') || 'Full name'} *`}
                  />
                </div>

                {/* Phones */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <label className="text-xs font-medium text-gray-600">{t('contracts.phone') || 'Phone'} 1</label>
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input type="radio" name="defaultPhone" checked={newOwner.default_phone === 'phone'}
                          onChange={() => setNewOwner(p => ({ ...p, default_phone: 'phone' }))} className="accent-primary sr-only" />
                        <span className={`w-3.5 h-3.5 rounded-full border-2 transition-colors flex items-center justify-center ${
                          newOwner.default_phone === 'phone' ? 'border-primary bg-primary' : 'border-gray-300'
                        }`}>
                          {newOwner.default_phone === 'phone' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </span>
                        <span className="text-[10px] text-primary font-semibold">{newOwner.default_phone === 'phone' ? '★ default' : ''}</span>
                      </label>
                    </div>
                    <div className="relative">
                      <Phone className="absolute start-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                      <input type="tel" value={newOwner.phone}
                        onChange={(e) => setNewOwner(p => ({ ...p, phone: e.target.value }))}
                        className="w-full ps-8 pe-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
                        placeholder="07…" />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <label className="text-xs font-medium text-gray-600">{t('contracts.phone') || 'Phone'} 2</label>
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input type="radio" name="defaultPhone" checked={newOwner.default_phone === 'phone2'}
                          onChange={() => setNewOwner(p => ({ ...p, default_phone: 'phone2' }))} className="sr-only" />
                        <span className={`w-3.5 h-3.5 rounded-full border-2 transition-colors flex items-center justify-center ${
                          newOwner.default_phone === 'phone2' ? 'border-primary bg-primary' : 'border-gray-300'
                        }`}>
                          {newOwner.default_phone === 'phone2' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </span>
                        <span className="text-[10px] text-primary font-semibold">{newOwner.default_phone === 'phone2' ? '★ default' : ''}</span>
                      </label>
                    </div>
                    <div className="relative">
                      <Phone className="absolute start-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                      <input type="tel" value={newOwner.phone2}
                        onChange={(e) => setNewOwner(p => ({ ...p, phone2: e.target.value }))}
                        className="w-full ps-8 pe-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
                        placeholder={t('placeholders.phone2') || 'Optional'} />
                    </div>
                  </div>
                </div>

                {/* Email */}
                <div className="relative">
                  <Mail className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="email" value={newOwner.email}
                    onChange={(e) => setNewOwner(p => ({ ...p, email: e.target.value }))}
                    className="w-full ps-9 pe-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
                    placeholder={t('user.email') || 'Email (optional)'} />
                </div>

                {/* Address */}
                <div className="relative">
                  <MapPin className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="text" value={newOwner.address}
                    onChange={(e) => setNewOwner(p => ({ ...p, address: e.target.value }))}
                    className="w-full ps-9 pe-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
                    placeholder={t('contracts.address') || 'Address (optional)'} />
                </div>

                {/* Notes */}
                <textarea value={newOwner.notes}
                  onChange={(e) => setNewOwner(p => ({ ...p, notes: e.target.value }))}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm resize-none"
                  rows={2}
                  placeholder={t('contracts.notes') || 'Notes (optional)'} />

                {createError && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-100 px-3 py-2 rounded-lg">{createError}</p>
                )}

                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => setShowCreate(false)}
                    className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 text-sm font-medium transition-colors">
                    {t('actions.cancel') || 'Cancel'}
                  </button>
                  <button type="submit" disabled={creating || !newOwner.name.trim()}
                    className="flex-1 py-2.5 bg-primary text-white rounded-xl hover:bg-blue-700 text-sm font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm shadow-primary/20"
                  >
                    {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    {t('owners.createAndSelect') || 'Create & Select'}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* ── Owner List ── */
            <div className="py-1">
              {isLoading ? (
                <div className="flex items-center justify-center py-12 gap-2 text-gray-400">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-sm">{t('loading') || 'Loading owners…'}</span>
                </div>
              ) : displayOwners.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-14 h-14 rounded-2xl bg-gray-100 mx-auto mb-3 flex items-center justify-center">
                    <User className="w-6 h-6 text-gray-300" />
                  </div>
                  {scope === 'current_project' && !query.trim() ? (
                    <>
                      <p className="text-sm font-semibold text-gray-500 mb-1">{t('owners.noProjectOwners') || 'No owners in this project yet'}</p>
                      <p className="text-xs text-gray-400 mb-4">{t('owners.noProjectOwnersHint') || 'Owners appear here once linked to a listing in this project'}</p>
                      <button onClick={() => setScope('all')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition-colors">
                        <Globe className="w-3.5 h-3.5" />
                        {t('owners.showAllOwners') || 'Show All Owners'}
                      </button>
                    </>
                  ) : scope === 'main' && !query.trim() ? (
                    <>
                      <p className="text-sm font-semibold text-gray-500 mb-1">{t('owners.noMainOwners') || 'No main owners yet'}</p>
                      <p className="text-xs text-gray-400 mb-4">{t('owners.noMainOwnersHint') || 'Main owners are global owners not tied to a specific project'}</p>
                    </>
                  ) : scope === 'project_owners' && !query.trim() ? (
                    <>
                      <p className="text-sm font-semibold text-gray-500 mb-1">{t('owners.noProjectTypeOwners') || 'No project owners yet'}</p>
                      <p className="text-xs text-gray-400 mb-4">{t('owners.noProjectTypeOwnersHint') || 'Project owners are created inside specific projects'}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-gray-500 mb-3">
                        {query.trim() ? (t('owners.noResults') || 'No owners found') : (t('owners.noOwners') || 'No owner profiles yet')}
                      </p>
                      <button onClick={() => { setShowCreate(true); setCreateError('') }}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors">
                        <Plus className="w-4 h-4" />
                        {t('owners.createFirst') || 'Create First Owner'}
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {displayOwners.map((owner) => {
                    const isActive = String(selected?.id) === String(owner.id)
                    const color = avatarColor(owner.name)
                    const inProject = scope === 'all' && hasProjectMode && projectOwners.some(p => String(p.id) === String(owner.id))
                    const ownerType = owner.type || 'main'
                    return (
                      <button
                        key={owner.id}
                        onClick={() => handleSelectOwner(owner)}
                        className={`relative w-full text-left px-3.5 py-3 rounded-xl border-2 transition-all duration-150 group ${
                          isActive
                            ? 'border-primary bg-primary/4 shadow-sm shadow-primary/15'
                            : 'border-gray-100 hover:border-primary/30 hover:shadow-sm bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {/* Initials Avatar */}
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white font-bold text-sm transition-all ${
                            isActive ? 'bg-primary' : color
                          }`}>
                            {initials(owner.name)}
                          </div>

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-gray-900 text-sm truncate">{owner.name}</span>
                              {ownerType === 'project' && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 shrink-0 uppercase">
                                  {t('owners.projectLabel') || 'Project'}
                                </span>
                              )}
                              {ownerType === 'main' && scope !== 'main' && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 shrink-0 uppercase">
                                  {t('owners.mainLabel') || 'Main'}
                                </span>
                              )}
                              {inProject && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 shrink-0">
                                  {t('projects.inProject') || 'IN PROJECT'}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 space-y-0">
                              {(owner.default_phone || owner.phone) && (
                                <p className="text-xs text-gray-500 flex items-center gap-1 truncate">
                                  <Phone className="w-3 h-3 shrink-0 text-gray-400" />
                                  {owner.default_phone || owner.phone}
                                </p>
                              )}
                              {owner.phone && owner.phone2 && owner.phone !== owner.default_phone && (
                                <p className="text-[11px] text-gray-400 flex items-center gap-1 truncate">
                                  <Phone className="w-2.5 h-2.5 shrink-0" />
                                  {owner.phone2}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Selected indicator */}
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                            isActive ? 'bg-primary' : 'border-2 border-gray-200 group-hover:border-primary/40'
                          }`}>
                            {isActive && <Check className="w-3 h-3 text-white" />}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        {!showCreate && (
          <div className="border-t bg-gray-50/80 px-4 py-3 flex items-center justify-between flex-shrink-0">
            <p className="text-xs text-gray-400">
              {isLoading ? '…' : `${displayOwners.length} ${t('owners.profiles') || 'owners'}`}
            </p>
            <div className="flex gap-2">
              <button onClick={onClose}
                className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-100 text-sm font-medium transition-colors">
                {t('actions.cancel') || 'Cancel'}
              </button>
              {selected && (
                <button onClick={() => onSelect(selected)}
                  className="px-5 py-2 bg-primary text-white rounded-xl hover:bg-blue-700 text-sm font-semibold transition-colors flex items-center gap-1.5 shadow-sm shadow-primary/20">
                  <Check className="w-4 h-4" />
                  {t('owners.confirmSelection') || 'Confirm'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}