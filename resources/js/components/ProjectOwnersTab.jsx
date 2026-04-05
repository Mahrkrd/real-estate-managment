import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProjectStore } from '../lib/data'
import { apiClient } from '../lib/api'
import OwnerSelectionModal from './OwnerSelectionModal'
import OwnerListingsPanel from './OwnerListingsPanel'
import OwnerContractsPanel from './OwnerContractsPanel'
import OwnerArchivePanel from './OwnerArchivePanel'
import {
  Users, UserPlus, Search, X, Edit3, Trash2, Save, Loader2,
  Phone, Mail, MapPin, Home, FileText, Archive, ChevronDown,
  ExternalLink, Building2,
} from 'lucide-react'

// ── Helpers ──────────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  'bg-violet-500', 'bg-blue-500', 'bg-emerald-500', 'bg-amber-500',
  'bg-rose-500', 'bg-cyan-500', 'bg-fuchsia-500', 'bg-teal-500',
  'bg-orange-500', 'bg-indigo-500',
]

function getAvatarColor(name = '') {
  let h = 0
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h)
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length]
}

const EMPTY_FORM = {
  name: '', phone: '', phone2: '', default_phone: '',
  email: '', address: '', notes: '',
}

// ── Skeleton card ─────────────────────────────────────────────────────────────

function OwnerCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-pulse">
      <div className="p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-14 h-14 rounded-2xl bg-gray-200 shrink-0" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="h-4 bg-gray-200 rounded-lg w-3/4" />
            <div className="h-3 bg-gray-100 rounded-lg w-1/2" />
            <div className="h-3 bg-gray-100 rounded-lg w-2/5" />
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="h-7 bg-gray-100 rounded-lg w-28" />
          <div className="h-7 bg-gray-100 rounded-lg w-20" />
        </div>
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function ProjectOwnersTab({ project, user, t, language, onProjectChange }) {
  const navigate = useNavigate()
  const { attachOwner, detachOwner } = useProjectStore()

  // ── State ──
  const [search, setSearch] = useState('')
  const [selectedOwner, setSelectedOwner] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileEditing, setProfileEditing] = useState(false)
  const [profileForm, setProfileForm] = useState(EMPTY_FORM)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileTab, setProfileTab] = useState('listings')
  const [profileStats, setProfileStats] = useState({ listings: 0, contracts: 0, archived: 0 })
  const [showAddModal, setShowAddModal] = useState(false)
  const [detachingId, setDetachingId] = useState(null)

  // ── Derived ──
  const owners = project?.owners || []

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return owners
    return owners.filter(o =>
      (o.name || '').toLowerCase().includes(q) ||
      (o.phone || '').includes(search.trim()) ||
      (o.phone2 || '').includes(search.trim())
    )
  }, [owners, search])

  /** Count listings per owner across both standalone listings and building apartments */
  const listingCountByOwner = useMemo(() => {
    const counts = {}
    const tally = (l) => {
      for (const id of [l.owner_id, l.seller_owner_id].filter(Boolean)) {
        counts[String(id)] = (counts[String(id)] || 0) + 1
      }
    }
    for (const l of (project?.listings || [])) tally(l)
    for (const b of (project?.buildings || [])) {
      for (const l of (b.apartmentListings || [])) tally(l)
    }
    return counts
  }, [project?.listings, project?.buildings])

  // ── Handlers ──

  const applyOwnerData = (data) => {
    setSelectedOwner(data)
    setProfileForm({
      name: data.name || '',
      phone: data.phone || '',
      phone2: data.phone2 || '',
      default_phone: data.default_phone || data.phone || '',
      email: data.email || '',
      address: data.address || '',
      notes: data.notes || '',
    })
  }

  const fetchStats = async (ownerId) => {
    try {
      const pid = project?.id
      const p = pid ? { project_id: pid } : {}
      const [l, c, a] = await Promise.all([
        apiClient.get('/listings', { params: { owner_id: ownerId, listing_status: 'available', per_page: 1, ...p } }),
        apiClient.get('/contracts', { params: { owner_id: ownerId, per_page: 1, ...p } }),
        apiClient.get('/listings', { params: { owner_id: ownerId, listing_status: 'archived,rented', per_page: 1, ...p } }),
      ])
      setProfileStats({
        listings: l?.total ?? l?.data?.length ?? 0,
        contracts: c?.total ?? c?.data?.length ?? 0,
        archived: a?.total ?? a?.data?.length ?? 0,
      })
    } catch { /* silent */ }
  }

  const handleSelectOwner = async (owner) => {
    // Toggle off if same owner clicked again
    if (selectedOwner?.id === owner.id) {
      setSelectedOwner(null)
      return
    }
    setProfileLoading(true)
    setProfileEditing(false)
    setProfileTab('listings')
    setProfileStats({ listings: 0, contracts: 0, archived: 0 })
    applyOwnerData(owner) // Show immediately from cached data

    try {
      const res = await apiClient.get(`/owners/${owner.id}`)
      const fresh = res?.data || res
      if (fresh?.id) applyOwnerData(fresh)
    } catch { /* keep cached data */ } finally {
      setProfileLoading(false)
    }

    fetchStats(owner.id)

    // Scroll profile panel into view
    setTimeout(() => {
      document.getElementById('project-owner-profile')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 150)
  }

  const handleAddOwner = async (owner) => {
    setShowAddModal(false)
    try {
      await attachOwner(project.id, owner.id)
      onProjectChange(prev => {
        if (!prev) return prev
        if ((prev.owners || []).some(o => String(o.id) === String(owner.id))) return prev
        return {
          ...prev,
          owners: [...(prev.owners || []), owner].sort((a, b) => (a.name || '').localeCompare(b.name || '')),
        }
      })
      handleSelectOwner(owner)
    } catch (err) {
      alert(err.message || 'Failed to add owner to project')
    }
  }

  const handleDetach = async (ownerId) => {
    if (!confirm(t('owners.confirmRemoveFromProject') || 'Remove this owner from the project?')) return
    setDetachingId(String(ownerId))
    try {
      await detachOwner(project.id, ownerId)
      if (String(selectedOwner?.id) === String(ownerId)) setSelectedOwner(null)
      onProjectChange(prev => prev ? {
        ...prev,
        owners: (prev.owners || []).filter(o => String(o.id) !== String(ownerId)),
      } : prev)
    } catch (err) {
      alert(err.message || 'Failed to remove owner')
    } finally {
      setDetachingId(null)
    }
  }

  const handleProfileSave = async (e) => {
    e.preventDefault()
    if (!selectedOwner) return
    setProfileSaving(true)
    try {
      const res = await apiClient.put(`/owners/${selectedOwner.id}`, profileForm)
      const updated = res?.data || res
      setSelectedOwner(prev => ({ ...prev, ...updated }))
      onProjectChange(prev => prev ? {
        ...prev,
        owners: (prev.owners || []).map(o =>
          String(o.id) === String(selectedOwner.id) ? { ...o, ...updated } : o
        ),
      } : prev)
      setProfileEditing(false)
    } catch (err) {
      alert(err.message || 'Failed to update owner')
    } finally {
      setProfileSaving(false)
    }
  }

  const handleProfileDelete = async () => {
    if (!selectedOwner) return
    if (!confirm(t('owners.confirmDelete') || 'Delete this owner?')) return
    try {
      await apiClient.delete(`/owners/${selectedOwner.id}`)
      onProjectChange(prev => prev ? {
        ...prev,
        owners: (prev.owners || []).filter(o => String(o.id) !== String(selectedOwner.id)),
      } : prev)
      setSelectedOwner(null)
    } catch (err) {
      alert(err.message || 'Failed to delete owner')
    }
  }

  // ── Profile hero helpers ──
  const avatarColor = selectedOwner ? getAvatarColor(selectedOwner.name || '') : ''

  const statConfig = [
    {
      key: 'listings', icon: Home,
      label: t('owners.activeListings') || 'Listings',
      count: profileStats.listings,
      iconBg: 'bg-primary/10', iconColor: 'text-primary',
      ring: 'ring-primary/25', underline: 'bg-primary',
    },
    {
      key: 'contracts', icon: FileText,
      label: t('navigation.contracts') || 'Contracts',
      count: profileStats.contracts,
      iconBg: 'bg-blue-50', iconColor: 'text-blue-500',
      ring: 'ring-blue-200', underline: 'bg-blue-500',
    },
    {
      key: 'archived', icon: Archive,
      label: t('admin.archived') || 'Archived',
      count: profileStats.archived,
      iconBg: 'bg-amber-50', iconColor: 'text-amber-500',
      ring: 'ring-amber-200', underline: 'bg-amber-500',
    },
  ]

  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">

      {/* ══ Top Bar ══════════════════════════════════════════════════════════ */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10 text-primary text-xs font-black">
              {owners.length}
            </span>
            {t('navigation.owners') || 'Owners'}
          </h3>
          <p className="text-sm text-gray-400 mt-0.5">
            {t('projects.ownersHint') || 'Owners linked to this project only'}
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {owners.length > 0 && (
            <div className="relative flex-1 sm:flex-none sm:w-60">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={t('actions.search') || 'Search by name or phone...'}
                className="w-full pl-9 pr-8 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 placeholder-gray-400 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-all shadow-sm"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 transition-colors"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          )}
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 hover:shadow-primary/35 hover:-translate-y-0.5 shrink-0"
          >
            <UserPlus size={15} />
            {t('owners.addOwner') || 'Add Owner'}
          </button>
        </div>
      </div>

      {/* ══ Empty State ══════════════════════════════════════════════════════ */}
      {owners.length === 0 && (
        <div className="bg-white rounded-3xl border border-dashed border-gray-200 py-20 text-center">
          <div className="w-20 h-20 mx-auto mb-5 rounded-3xl bg-primary/5 flex items-center justify-center">
            <Users size={32} className="text-primary/30" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">
            {t('owners.noOwners') || 'No Owners Yet'}
          </h3>
          <p className="text-sm text-gray-400 mb-7 max-w-xs mx-auto leading-relaxed">
            {t('projects.ownersHint') || 'Add owners directly or link listings with owners to auto-populate this section.'}
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-2xl text-sm font-semibold hover:bg-primary/90 transition-all shadow-lg shadow-primary/25 hover:-translate-y-0.5"
          >
            <UserPlus size={16} />
            {t('owners.addOwner') || 'Add First Owner'}
          </button>
        </div>
      )}

      {/* ══ No Search Results ════════════════════════════════════════════════ */}
      {owners.length > 0 && filtered.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 py-14 text-center">
          <Search size={28} className="text-gray-200 mx-auto mb-3" />
          <p className="text-sm font-semibold text-gray-400">
            {t('search.noResults') || 'No owners match your search'}
          </p>
          <button
            onClick={() => setSearch('')}
            className="mt-2 text-xs text-primary hover:underline font-medium"
          >
            {t('actions.clearSearch') || 'Clear search'}
          </button>
        </div>
      )}

      {/* ══ Owner Cards Grid ═════════════════════════════════════════════════ */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(owner => {
            const color = getAvatarColor(owner.name || '')
            const isSelected = selectedOwner?.id === owner.id
            const isDetaching = detachingId === String(owner.id)
            const listingCount = listingCountByOwner[String(owner.id)] || 0
            const displayPhone = owner.default_phone || owner.phone

            return (
              <div
                key={owner.id}
                onClick={() => handleSelectOwner(owner)}
                className={`group relative bg-white rounded-2xl border transition-all duration-200 cursor-pointer overflow-hidden ${
                  isSelected
                    ? 'border-primary/40 shadow-lg shadow-primary/12 ring-2 ring-primary/20'
                    : 'border-gray-100 shadow-sm hover:shadow-lg hover:border-gray-200 hover:-translate-y-0.5'
                }`}
              >
                {/* Active top-edge accent */}
                {isSelected && (
                  <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary via-primary/70 to-primary/30" />
                )}

                {/* Remove button (top-right, hover-reveal) */}
                <button
                  onClick={e => { e.stopPropagation(); handleDetach(owner.id) }}
                  disabled={isDetaching}
                  title={t('owners.removeFromProject') || 'Remove from project'}
                  className="absolute top-3 right-3 w-7 h-7 rounded-xl flex items-center justify-center z-10 bg-white border border-gray-150 text-gray-400 shadow-sm
                    opacity-0 group-hover:opacity-100 transition-all
                    hover:bg-red-50 hover:text-red-500 hover:border-red-200"
                >
                  {isDetaching
                    ? <Loader2 size={11} className="animate-spin" />
                    : <X size={11} />
                  }
                </button>

                {/* ── Card body ── */}
                <div className="p-5 pb-4">

                  {/* Avatar + info */}
                  <div className="flex items-start gap-3 mb-4">
                    <div className={`w-14 h-14 rounded-2xl ${color} flex items-center justify-center shrink-0 text-xl font-black text-white shadow-md`}>
                      {owner.name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5 pr-6">
                      <h4 className="font-bold text-gray-900 text-[15px] leading-snug truncate">
                        {owner.name}
                      </h4>
                      {owner.type === 'project' && (
                        <span className="inline-flex items-center text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 mt-0.5">
                          <Building2 size={8} className="mr-0.5" />Project Owner
                        </span>
                      )}
                      {owner.type === 'main' && (
                        <span className="inline-flex items-center text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 mt-0.5">
                          <Users size={8} className="mr-0.5" />Main Owner
                        </span>
                      )}
                      {displayPhone && (
                        <p className="text-xs text-gray-500 flex items-center gap-1 mt-1 font-mono">
                          <Phone size={10} className="text-green-500 shrink-0" />
                          {displayPhone}
                          {owner.default_phone && <span className="text-yellow-400 ml-0.5 not-italic text-[9px]">★</span>}
                        </p>
                      )}
                      {owner.phone2 && owner.phone2 !== displayPhone && (
                        <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5 font-mono">
                          <Phone size={9} className="text-gray-300 shrink-0" />
                          {owner.phone2}
                        </p>
                      )}
                      {owner.email && (
                        <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5 truncate">
                          <Mail size={9} className="text-blue-300 shrink-0" />
                          {owner.email}
                        </p>
                      )}
                      {owner.address && (
                        <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5 truncate">
                          <MapPin size={9} className="text-orange-300 shrink-0" />
                          {owner.address}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Footer row: listing count badge + action buttons */}
                  <div className="flex items-center justify-between gap-2">
                    {/* Listing count in this project */}
                    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                      listingCount > 0
                        ? 'bg-primary/8 text-primary'
                        : 'bg-gray-50 text-gray-400'
                    }`}>
                      <Building2 size={11} />
                      {listingCount} {t('navigation.listings') || 'listings'}
                    </div>

                    {/* Hover actions */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={e => { e.stopPropagation(); navigate(`/owners/${owner.id}`) }}
                        title={t('actions.viewProfile') || 'View full profile'}
                        className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-gray-400 hover:text-primary hover:bg-primary/8 rounded-xl transition-colors"
                      >
                        <ExternalLink size={11} />
                        {t('actions.viewProfile') || 'Profile'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Selected indicator arrow */}
                {isSelected && (
                  <div className="absolute bottom-3.5 right-3.5 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                    <ChevronDown size={12} className="text-white" />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* ══ Owner Profile Panel ══════════════════════════════════════════════ */}
      {selectedOwner && (
        <div
          id="project-owner-profile"
          className="rounded-3xl overflow-hidden shadow-xl border border-gray-100/80 bg-white relative"
        >
          {/* Subtle loading shimmer overlay */}
          {profileLoading && (
            <div className="absolute inset-x-0 top-0 h-0.5 z-20">
              <div className="h-full bg-gradient-to-r from-primary via-primary/50 to-transparent animate-pulse" />
            </div>
          )}

          {/* ── Hero / Header ── */}
          <div className="relative overflow-hidden bg-gradient-to-br from-gray-900 via-[#1a1a2e] to-gray-900">
            {/* Decorative blobs */}
            <div className={`absolute -top-12 -right-12 w-48 h-48 rounded-full opacity-20 blur-3xl pointer-events-none ${avatarColor}`} />
            <div className="absolute -bottom-8 -left-8 w-36 h-36 rounded-full bg-white/5 blur-2xl pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none" />

            <div className="relative px-7 pt-7 pb-6">
              {profileEditing ? (
                /* ── Edit Form ── */
                <form onSubmit={handleProfileSave}>
                  <div className="flex items-start gap-5 mb-5">
                    <div
                      className={`rounded-2xl ${avatarColor} flex items-center justify-center shrink-0 text-2xl font-black text-white shadow-2xl ring-2 ring-white/20`}
                      style={{ width: 64, height: 64 }}
                    >
                      {(profileForm.name || selectedOwner.name)?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <div className="flex-1 min-w-0 space-y-2.5">
                      <input
                        required
                        value={profileForm.name}
                        onChange={e => setProfileForm(p => ({ ...p, name: e.target.value }))}
                        placeholder={t('placeholders.fullName') || 'Full Name'}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white placeholder-white/30 font-bold text-lg outline-none focus:bg-white/15 focus:border-white/30 transition"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-white/50 text-xs">{t('placeholders.phone1') || 'Phone 1'}</span>
                            <label className="flex items-center gap-1 cursor-pointer select-none">
                              <input
                                type="radio" name="ownerEditDp"
                                checked={profileForm.default_phone === profileForm.phone || !profileForm.default_phone}
                                onChange={() => setProfileForm(p => ({ ...p, default_phone: p.phone }))}
                                className="accent-yellow-400"
                              />
                              <span className="text-yellow-300 text-xs">★</span>
                            </label>
                          </div>
                          <input
                            value={profileForm.phone}
                            onChange={e => setProfileForm(p => ({ ...p, phone: e.target.value }))}
                            placeholder="0750..."
                            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-white placeholder-white/30 text-sm outline-none focus:border-white/30 transition"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-white/50 text-xs">{t('placeholders.phone2') || 'Phone 2'}</span>
                            <label className="flex items-center gap-1 cursor-pointer select-none">
                              <input
                                type="radio" name="ownerEditDp"
                                checked={profileForm.default_phone === profileForm.phone2 && !!profileForm.phone2}
                                onChange={() => setProfileForm(p => ({ ...p, default_phone: p.phone2 }))}
                                className="accent-yellow-400"
                              />
                              <span className="text-yellow-300 text-xs">★</span>
                            </label>
                          </div>
                          <input
                            value={profileForm.phone2}
                            onChange={e => setProfileForm(p => ({ ...p, phone2: e.target.value }))}
                            placeholder="0770..."
                            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-white placeholder-white/30 text-sm outline-none focus:border-white/30 transition"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          value={profileForm.email}
                          onChange={e => setProfileForm(p => ({ ...p, email: e.target.value }))}
                          placeholder={t('user.email') || 'Email'}
                          className="px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-white placeholder-white/30 text-sm outline-none focus:border-white/30 transition"
                        />
                        <input
                          value={profileForm.address}
                          onChange={e => setProfileForm(p => ({ ...p, address: e.target.value }))}
                          placeholder={t('property.address') || 'Address'}
                          className="px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-white placeholder-white/30 text-sm outline-none focus:border-white/30 transition"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={profileForm.notes}
                        onChange={e => setProfileForm(p => ({ ...p, notes: e.target.value }))}
                        placeholder={t('property.notes') || 'Notes...'}
                        className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-white placeholder-white/30 text-sm outline-none resize-none focus:border-white/30 transition"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="flex items-center gap-2 px-5 py-2.5 bg-white text-gray-900 rounded-xl text-sm font-bold hover:bg-gray-50 disabled:opacity-60 transition-all shadow-lg shadow-black/20"
                    >
                      {profileSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                      {t('actions.save') || 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileEditing(false)}
                      className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white/70 rounded-xl text-sm transition-all"
                    >
                      <X size={14} /> {t('actions.cancel') || 'Cancel'}
                    </button>
                  </div>
                </form>
              ) : (
                /* ── View Mode ── */
                <div className="flex items-start gap-5">
                  {/* Avatar */}
                  <div
                    className={`rounded-2xl ${avatarColor} flex items-center justify-center shrink-0 text-3xl font-black text-white shadow-2xl ring-4 ring-white/10`}
                    style={{ width: 76, height: 76 }}
                  >
                    {selectedOwner.name?.charAt(0)?.toUpperCase() || '?'}
                  </div>

                  {/* Name + actions + contact chips */}
                  <div className="flex-1 min-w-0 pt-1">
                    <div className="flex items-start justify-between gap-3 mb-3.5">
                      <h2 className="text-[1.6rem] font-extrabold text-white leading-tight tracking-tight">
                        {selectedOwner.name}
                      </h2>
                      <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                        <button
                          onClick={() => navigate(`/owners/${selectedOwner.id}`)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/18 text-white/90 rounded-xl text-xs font-semibold border border-white/12 backdrop-blur-sm transition-all hover:border-white/25"
                        >
                          <ExternalLink size={12} />
                          {t('actions.viewProfile') || 'Full Profile'}
                        </button>
                        <button
                          onClick={() => setProfileEditing(true)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/18 text-white/90 rounded-xl text-xs font-semibold border border-white/12 backdrop-blur-sm transition-all hover:border-white/25"
                        >
                          <Edit3 size={12} />
                          {t('actions.edit') || 'Edit'}
                        </button>
                        {user?.role !== 'super_admin' && (
                        <button
                          onClick={handleProfileDelete}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/15 hover:bg-red-500/25 text-red-300 rounded-xl text-xs font-semibold border border-red-400/15 transition-all hover:border-red-400/30"
                        >
                          <Trash2 size={12} />
                          {t('actions.delete') || 'Delete'}
                        </button>
                        )}
                        <button
                          onClick={() => setSelectedOwner(null)}
                          title="Close profile"
                          className="p-1.5 bg-white/8 hover:bg-white/15 rounded-xl text-white/50 hover:text-white/80 border border-white/10 transition-all"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Contact chips */}
                    <div className="flex flex-wrap gap-2">
                      {(selectedOwner.default_phone || selectedOwner.phone) && (
                        <a
                          href={`tel:${selectedOwner.default_phone || selectedOwner.phone}`}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/8 hover:bg-white/14 rounded-xl text-xs text-white/75 border border-white/10 hover:border-white/20 transition-all"
                        >
                          <Phone size={11} className="text-green-400 shrink-0" />
                          <span>{selectedOwner.default_phone || selectedOwner.phone}</span>
                          <span className="text-yellow-300 text-[10px] ml-0.5">★</span>
                        </a>
                      )}
                      {selectedOwner.phone2 && selectedOwner.phone2 !== (selectedOwner.default_phone || selectedOwner.phone) && (
                        <a
                          href={`tel:${selectedOwner.phone2}`}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/8 hover:bg-white/14 rounded-xl text-xs text-white/75 border border-white/10 hover:border-white/20 transition-all"
                        >
                          <Phone size={11} className="text-green-400 shrink-0" />
                          <span>{selectedOwner.phone2}</span>
                        </a>
                      )}
                      {selectedOwner.email && (
                        <a
                          href={`mailto:${selectedOwner.email}`}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/8 hover:bg-white/14 rounded-xl text-xs text-white/75 border border-white/10 hover:border-white/20 transition-all"
                        >
                          <Mail size={11} className="text-blue-400 shrink-0" />
                          <span>{selectedOwner.email}</span>
                        </a>
                      )}
                      {selectedOwner.address && (
                        <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/8 rounded-xl text-xs text-white/75 border border-white/10">
                          <MapPin size={11} className="text-orange-400 shrink-0" />
                          <span>{selectedOwner.address}</span>
                        </span>
                      )}
                    </div>

                    {/* Notes */}
                    {selectedOwner.notes && (
                      <p className="mt-3 text-white/35 text-xs leading-relaxed italic pl-1 border-l-2 border-white/10">
                        {selectedOwner.notes}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── Stats / Tab Switcher ── */}
          <div className="grid grid-cols-3 divide-x divide-gray-100 border-b border-gray-100 bg-gray-50/40">
            {statConfig.map(({ key, icon: Icon, label, count, iconBg, iconColor, ring, underline }) => {
              const active = profileTab === key
              return (
                <button
                  key={key}
                  onClick={() => setProfileTab(key)}
                  className={`relative flex flex-col items-center gap-1.5 pt-5 pb-4 px-3 transition-all ${
                    active ? 'bg-white shadow-sm' : 'hover:bg-white/70'
                  }`}
                >
                  {active && (
                    <div className={`absolute bottom-0 left-1/4 right-1/4 h-0.5 rounded-full ${underline}`} />
                  )}
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all ${iconBg} ${active ? `ring-2 ${ring}` : ''}`}>
                    <Icon size={20} className={iconColor} />
                  </div>
                  <span className={`text-2xl font-black leading-none tracking-tighter ${active ? 'text-gray-900' : 'text-gray-500'}`}>
                    {count}
                  </span>
                  <span className={`text-xs font-medium ${active ? iconColor : 'text-gray-400'}`}>
                    {label}
                  </span>
                </button>
              )
            })}
          </div>

          {/* ── Tab Content ── */}
          <div className="px-6 py-5 bg-white">
            {profileTab === 'listings' && (
              <OwnerListingsPanel
                ownerId={String(selectedOwner.id)}
                ownerName={selectedOwner.name}
                ownerPhone={selectedOwner.default_phone || selectedOwner.phone}
                user={user}
                t={t}
                onStatsChange={() => fetchStats(selectedOwner.id)}
                projectId={project?.id}
              />
            )}
            {profileTab === 'contracts' && (
              <OwnerContractsPanel
                ownerId={String(selectedOwner.id)}
                ownerName={selectedOwner.name}
                user={user}
                t={t}
                language={language}
                projectId={project?.id}
              />
            )}
            {profileTab === 'archived' && (
              <OwnerArchivePanel
                ownerId={String(selectedOwner.id)}
                ownerName={selectedOwner.name}
                user={user}
                t={t}
                projectId={project?.id}
              />
            )}
          </div>
        </div>
      )}

      {/* ══ Add Owner Modal ════════════════════════════════════════════════ */}
      <OwnerSelectionModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSelect={handleAddOwner}
        t={t}
        preSelected={null}
        projectId={project?.id}
        projectName={project?.name}
      />
    </div>
  )
}
