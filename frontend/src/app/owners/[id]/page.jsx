'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useLanguageStore } from '../../../lib/data'
import { useAuthStore } from '../../../lib/auth'
import { apiClient } from '../../../lib/api'
import OwnerListingsPanel from '../../../components/OwnerListingsPanel'
import OwnerContractsPanel from '../../../components/OwnerContractsPanel'
import OwnerArchivePanel from '../../../components/OwnerArchivePanel'
import {
  ArrowLeft, User, Phone, Mail, MapPin, FileText,
  Edit3, Save, Loader2, X, Home, Trash2, Archive
} from 'lucide-react'

export default function OwnerDetailPage() {
  const router = useRouter()
  const params = useParams()
  const ownerId = params.id
  const { user } = useAuthStore()
  const { t, language } = useLanguageStore()

  const [owner, setOwner] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', phone2: '', default_phone: '', email: '', address: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('listings')
  const [stats, setStats] = useState({ listings: 0, contracts: 0, archived: 0 })

  // ─── Fetch Owner ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!ownerId) return
    setLoading(true)
    apiClient.get(`/owners/${ownerId}`)
      .then(res => {
        const data = res?.data || res
        setOwner(data)
        setForm({
          name: data.name || '',
          phone: data.phone || '',
          phone2: data.phone2 || '',
          default_phone: data.default_phone || data.phone || '',
          email: data.email || '',
          address: data.address || '',
          notes: data.notes || ''
        })
      })
      .catch(() => setOwner(null))
      .finally(() => setLoading(false))
  }, [ownerId])

  // ─── Fetch Stats ─────────────────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    if (!ownerId) return
    try {
      const [l, c, a] = await Promise.all([
        apiClient.get('/listings', { params: { owner_id: ownerId, listing_status: 'available', per_page: 1 } }),
        apiClient.get('/contracts', { params: { owner_id: ownerId, per_page: 1 } }),
        apiClient.get('/listings', { params: { owner_id: ownerId, listing_status: 'archived,rented', per_page: 1 } }),
      ])
      setStats({
        listings: l?.total || 0,
        contracts: c?.total || 0,
        archived: a?.total || 0,
      })
    } catch { /* silent */ }
  }, [ownerId])

  useEffect(() => { fetchStats() }, [fetchStats])

  // ─── Owner Handlers ──────────────────────────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await apiClient.put(`/owners/${ownerId}`, form)
      setOwner(prev => ({ ...prev, ...(res?.data || res) }))
      setEditing(false)
    } catch (err) {
      alert(err.message || 'Failed to update')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteOwner = async () => {
    if (!confirm(t('owners.confirmDelete') || 'Delete this owner and unlink all listings?')) return
    try {
      await apiClient.delete(`/owners/${ownerId}`)
      router.push('/owners')
    } catch (err) {
      alert(err.message || 'Failed to delete')
    }
  }

  // ─── Loading / Not Found ─────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 size={36} className="animate-spin text-primary" />
      </div>
    )
  }

  if (!owner) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4">
        <User size={48} className="text-gray-300" />
        <p className="text-gray-500">{t('errors.ownerNotFound')}</p>
        <button onClick={() => router.push('/owners')} className="text-primary font-semibold text-sm hover:underline">
          {t('actions.goBack')}
        </button>
      </div>
    )
  }

  const tabConfig = [
    { key: 'listings', label: t('owners.activeListings'), count: stats.listings, icon: Home, activeIconColor: 'text-primary', activeBg: 'bg-primary/10' },
    { key: 'contracts', label: t('navigation.contracts') || t('contracts.title'), count: stats.contracts, icon: FileText, activeIconColor: 'text-blue-600', activeBg: 'bg-blue-50' },
    { key: 'archived', label: t('admin.archived'), count: stats.archived, icon: Archive, activeIconColor: 'text-orange-600', activeBg: 'bg-orange-50' },
  ]

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── HEADER ──────────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-br from-primary via-primary to-primary-700 px-6 pt-6 pb-0">
        <div className="max-w-7xl mx-auto">

          {/* Back */}
          <button
            onClick={() => router.push('/owners')}
            className="flex items-center gap-1.5 text-white/60 hover:text-white text-sm mb-5 transition-colors"
          >
            <ArrowLeft size={15} /> {t('owners.backToOwners') || 'Back to Owners'}
          </button>

          {/* Owner info row */}
          <div className="flex items-start gap-5 mb-6">

            {/* Avatar */}
            <div className="w-20 h-20 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center flex-shrink-0 text-2xl font-bold text-white shadow-lg">
              {owner.name?.charAt(0)?.toUpperCase() || <User size={32} />}
            </div>

            {/* Info or Edit form */}
            <div className="flex-1 min-w-0">
              {editing ? (
                <form onSubmit={handleSave} className="space-y-3 max-w-xl">
                  <input
                    required
                    value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    placeholder={t('placeholders.fullName') || 'Full Name'}
                    className="w-full px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white placeholder-white/40 font-bold text-lg outline-none focus:bg-white/25"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-white/60 text-xs">{t('placeholders.phone1') || 'Phone 1'}</span>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="radio" name="dp"
                            checked={form.default_phone === form.phone || !form.default_phone}
                            onChange={() => setForm(p => ({ ...p, default_phone: p.phone }))}
                            className="accent-yellow-400"
                          />
                          <span className="text-yellow-300 text-xs">★ default</span>
                        </label>
                      </div>
                      <input
                        value={form.phone}
                        onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                        placeholder={t('placeholders.phone1') || 'Phone 1'}
                        className="w-full px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white placeholder-white/40 text-sm outline-none"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-white/60 text-xs">{t('placeholders.phone2') || 'Phone 2'}</span>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="radio" name="dp"
                            checked={form.default_phone === form.phone2 && !!form.phone2}
                            onChange={() => setForm(p => ({ ...p, default_phone: p.phone2 }))}
                            className="accent-yellow-400"
                          />
                          <span className="text-yellow-300 text-xs">★ default</span>
                        </label>
                      </div>
                      <input
                        value={form.phone2}
                        onChange={e => setForm(p => ({ ...p, phone2: e.target.value }))}
                        placeholder={t('placeholders.phone2') || 'Phone 2'}
                        className="w-full px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white placeholder-white/40 text-sm outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      value={form.email}
                      onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                      placeholder={t('user.email') || 'Email'}
                      className="px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white placeholder-white/40 text-sm outline-none"
                    />
                    <input
                      value={form.address}
                      onChange={e => setForm(p => ({ ...p, address: e.target.value }))}
                      placeholder={t('property.address') || 'Address'}
                      className="px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white placeholder-white/40 text-sm outline-none"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                    placeholder={t('property.notes') || 'Notes...'}
                    className="w-full px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white placeholder-white/40 text-sm outline-none resize-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit" disabled={saving}
                      className="flex items-center gap-1.5 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg text-sm font-semibold disabled:opacity-60"
                    >
                      {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />} {t('actions.save')}
                    </button>
                    <button
                      type="button" onClick={() => setEditing(false)}
                      className="flex items-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/20 text-white/70 rounded-lg text-sm"
                    >
                      <X size={13} /> {t('actions.cancel')}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <h1 className="text-2xl font-bold text-white mb-2">{owner.name}</h1>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-white/70 text-sm">
                    {(owner.default_phone || owner.phone) && (
                      <span className="flex items-center gap-1.5">
                        <Phone size={13} /> {owner.default_phone || owner.phone}
                        <span className="text-yellow-300 text-xs">★</span>
                      </span>
                    )}
                    {owner.phone2 && owner.phone2 !== (owner.default_phone || owner.phone) && (
                      <span className="flex items-center gap-1.5"><Phone size={13} /> {owner.phone2}</span>
                    )}
                    {owner.email && <span className="flex items-center gap-1.5"><Mail size={13} /> {owner.email}</span>}
                    {owner.address && <span className="flex items-center gap-1.5"><MapPin size={13} /> {owner.address}</span>}
                  </div>
                  {owner.notes && <p className="mt-2 text-white/40 text-xs italic">{owner.notes}</p>}
                  <div className="flex items-center gap-2 mt-3">
                    <button
                      onClick={() => setEditing(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-semibold border border-white/20 transition-colors"
                    >
                      <Edit3 size={11} /> {t('actions.edit')}
                    </button>
                    <button
                      onClick={handleDeleteOwner}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-lg text-xs font-semibold border border-red-400/20 transition-colors"
                    >
                      <Trash2 size={11} /> {t('actions.delete')}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Stats / Tab navigation */}
          <div className="grid grid-cols-3 gap-3 mb-0">
            {tabConfig.map(({ key, label, count, icon: Icon, activeIconColor, activeBg }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex items-center gap-3 p-3 rounded-t-xl transition-all ${
                  activeTab === key ? 'bg-white shadow-lg' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  activeTab === key ? activeBg : 'bg-white/15'
                }`}>
                  <Icon size={16} className={activeTab === key ? activeIconColor : 'text-white'} />
                </div>
                <div className="text-left">
                  <div className={`text-lg font-bold ${activeTab === key ? 'text-gray-900' : 'text-white'}`}>
                    {count}
                  </div>
                  <div className={`text-xs ${activeTab === key ? 'text-gray-500' : 'text-white/60'}`}>
                    {label}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── TAB CONTENT ─────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {activeTab === 'listings' && (
          <OwnerListingsPanel
            ownerId={ownerId}
            ownerName={owner.name}
            ownerPhone={owner.default_phone || owner.phone}
            user={user}
            t={t}
            onStatsChange={fetchStats}
          />
        )}
        {activeTab === 'contracts' && (
          <OwnerContractsPanel
            ownerId={ownerId}
            ownerName={owner.name}
            user={user}
            t={t}
            language={language}
          />
        )}
        {activeTab === 'archived' && (
          <OwnerArchivePanel
            ownerId={ownerId}
            ownerName={owner.name}
            user={user}
            t={t}
          />
        )}
      </div>
    </div>
  )
}
