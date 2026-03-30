'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useOwnerStore, useLanguageStore } from '../../lib/data'
import { useAuthStore } from '../../lib/auth'
import {
  Search, Plus, User, Phone, Mail, MapPin, FileText,
  Trash2, Edit3, X, Save, Loader2, Eye, Building2, ChevronRight, CheckCircle2
} from 'lucide-react'

export default function OwnersPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user } = useAuthStore()
  const { t } = useLanguageStore()
  const { owners, fetchOwners, addOwner, updateOwner, deleteOwner, isLoading } = useOwnerStore()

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

  useEffect(() => {
    fetchOwners()
  }, [fetchOwners])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return owners
    return owners.filter(o =>
      (o.name || '').toLowerCase().includes(q) ||
      (o.phone || '').toLowerCase().includes(q) ||
      (o.email || '').toLowerCase().includes(q)
    )
  }, [owners, query])

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setSaving(true)
    setError('')
    try {
      // Resolve default_phone from radio label to actual phone value
      const defaultPhone = form.default_phone === 'phone2'
        ? (form.phone2.trim() || form.phone.trim())
        : (form.phone.trim() || form.phone2.trim())
      const newOwner = await addOwner({
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        phone2: form.phone2.trim() || null,
        default_phone: defaultPhone || null,
        email: form.email.trim() || null,
        address: form.address.trim() || null,
        notes: form.notes.trim() || null,
      })
      setShowAddModal(false)
      setForm({ name: '', phone: '', phone2: '', default_phone: 'phone', email: '', address: '', notes: '' })
      
      // If in selection mode, auto-select the new owner and redirect back
      if (selectionMode && newOwner?.id) {
        const separator = returnUrl.includes('?') ? '&' : '?'
        router.push(`${returnUrl}${separator}owner_id=${newOwner.id}`)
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
      // Resolve default_phone from radio state to actual phone value
      const defaultPhone = form.default_phone === 'phone2'
        ? (form.phone2.trim() || form.phone.trim())
        : form.default_phone === 'phone'
          ? (form.phone.trim() || form.phone2.trim())
          : form.default_phone // already a real value from DB
      await updateOwner(editOwner.id, {
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        phone2: form.phone2.trim() || null,
        default_phone: defaultPhone || null,
        email: form.email.trim() || null,
        address: form.address.trim() || null,
        notes: form.notes.trim() || null,
      })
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

  const handleDelete = async (id) => {
    if (!confirm(t('actions.confirmDelete') || 'Delete this owner?')) return
    try {
      await deleteOwner(id)
    } catch (err) {
      alert(err.message || 'Failed to delete')
    }
  }

  const openEdit = (owner) => {
    setEditOwner(owner)
    setForm({ name: owner.name || '', phone: owner.phone || '', phone2: owner.phone2 || '', default_phone: owner.default_phone || owner.phone || '', email: owner.email || '', address: owner.address || '', notes: owner.notes || '' })
    setError('')
    setShowEditModal(true)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50">
      {/* Header */}
      <div className={`${selectionMode ? 'bg-gradient-to-r from-emerald-600 to-emerald-700' : 'bg-gradient-to-r from-primary to-primary-700'} px-6 py-8`}>
        <div className="max-w-7xl mx-auto">
          {selectionMode && (
            <div className="mb-4 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4">
              <p className="text-white font-semibold flex items-center gap-2">
                <CheckCircle2 size={18} />
                {t('owners.contractSelectionMode') || 'Contract Creation: Select or Create Owner Profile'}
              </p>
              <p className="text-white/70 text-xs mt-1">{t('owners.selectionHint') || 'Choose an existing owner or create a new one to continue with contract creation'}</p>
            </div>
          )}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">{selectionMode ? (t('owners.selectOwner') || 'Select Owner Profile') : (t('navigation.owners') || 'Owners')}</h1>
              <p className="text-white/70 text-sm mt-1">{filtered.length} {t('owners.total') || 'owner profiles'}</p>
            </div>
            <button
              onClick={() => { setForm({ name: '', phone: '', phone2: '', default_phone: 'phone', email: '', address: '', notes: '' }); setError(''); setShowAddModal(true) }}
              className="flex items-center gap-2 px-5 py-2.5 bg-white/15 hover:bg-white/25 text-white rounded-xl font-semibold text-sm transition-all backdrop-blur-sm border border-white/20"
            >
              <Plus size={18} /> {selectionMode ? (t('owners.createAndSelect') || 'Create & Select') : (t('actions.add') || 'Add Owner')}
            </button>
          </div>

          {/* Search */}
          <div className="mt-5 relative max-w-lg">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={t('actions.search') || 'Search owners...'}
              className="w-full pl-10 pr-4 py-2.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl text-white placeholder-white/40 outline-none focus:bg-white/20 focus:border-white/40 transition-all text-sm"
            />
          </div>
        </div>
      </div>

      {/* Owner Cards Grid */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {isLoading && owners.length === 0 ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gray-100 flex items-center justify-center">
              <User size={28} className="text-gray-300" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">{t('owners.noOwners') || 'No Owners Found'}</h3>
            <p className="text-sm text-gray-500">{query ? (t('owners.noSearchResults') || 'Try a different search') : (t('owners.addFirst') || 'Add your first owner profile')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map(owner => (
              <div
                key={owner.id}
                className={`group bg-white rounded-2xl border shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden cursor-pointer ${
                  selectionMode 
                    ? 'border-emerald-200 hover:border-emerald-400 hover:ring-2 hover:ring-emerald-200' 
                    : 'border-gray-100 hover:border-primary/20'
                }`}
                onClick={() => {
                  if (selectionMode) {
                    const separator = returnUrl.includes('?') ? '&' : '?'
                    router.push(`${returnUrl}${separator}owner_id=${owner.id}`)
                  } else {
                    router.push(`/owners/${owner.id}`)
                  }
                }}
              >
                {/* Card Header */}
                <div className="p-5 pb-3">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/10 to-primary/20 flex items-center justify-center shrink-0 group-hover:from-primary/20 group-hover:to-primary/30 transition-colors">
                      <User size={22} className="text-primary" />
                    </div>
                  <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-900 truncate text-sm">{owner.name}</h3>
                      {(owner.default_phone || owner.phone) && (
                        <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                          <Phone size={10} /> {owner.default_phone || owner.phone}
                          {owner.phone2 && <span className="text-gray-300 ml-1">· {owner.phone2}</span>}
                        </p>
                      )}
                      {owner.email && (
                        <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5 truncate">
                          <Mail size={10} /> {owner.email}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-5 pb-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-gray-400">
                    {owner.address && (
                      <span className="flex items-center gap-1 truncate max-w-[120px]">
                        <MapPin size={10} /> {owner.address}
                      </span>
                    )}
                  </div>
                  {selectionMode ? (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-lg text-xs font-bold border border-emerald-200">
                      <CheckCircle2 size={14} /> {t('actions.select') || 'Select'}
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => { e.stopPropagation(); openEdit(owner) }}
                        className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                        title={t('actions.edit') || 'Edit'}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(owner.id) }}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title={t('actions.delete') || 'Delete'}
                      >
                        <Trash2 size={14} />
                      </button>
                      <ChevronRight size={14} className="text-gray-300 ml-1" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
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
                    <input type="radio" name="addDefaultPhone" checked={form.default_phone === 'phone' || form.default_phone === form.phone}
                      onChange={() => setForm(p => ({ ...p, default_phone: p.phone }))}
                      className="accent-primary" />
                    <span className="text-xs text-primary">{(form.default_phone === form.phone || form.default_phone === 'phone') ? '★ default' : ''}</span>
                  </label>
                  <input type="tel" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" placeholder={t('placeholders.phone') || '+964...'} />
                </div>
                <div>
                  <label className="flex items-center gap-2">
                    {t('contracts.phone') || 'Phone'} 2
                    <input type="radio" name="addDefaultPhone" checked={form.default_phone === form.phone2 && !!form.phone2}
                      onChange={() => setForm(p => ({ ...p, default_phone: p.phone2 }))}
                      className="accent-primary" />
                    <span className="text-xs text-primary">{form.default_phone === form.phone2 && form.phone2 ? '★ default' : ''}</span>
                  </label>
                  <input type="tel" value={form.phone2} onChange={e => setForm(p => ({ ...p, phone2: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" placeholder={t('placeholders.phone2') || 'Optional'} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('user.email') || 'Email'}</label>
                <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" placeholder="email@example.com" />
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
                    <input type="radio" name="editDefaultPhone" checked={form.default_phone === form.phone || !form.default_phone}
                      onChange={() => setForm(p => ({ ...p, default_phone: p.phone }))}
                      className="accent-primary" />
                    <span className="text-xs text-primary">{(form.default_phone === form.phone || !form.default_phone) && form.phone ? '★ default' : ''}</span>
                  </label>
                  <input type="tel" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" />
                </div>
                <div>
                  <label className="flex items-center gap-2">
                    {t('contracts.phone') || 'Phone'} 2
                    <input type="radio" name="editDefaultPhone" checked={form.default_phone === form.phone2 && !!form.phone2}
                      onChange={() => setForm(p => ({ ...p, default_phone: p.phone2 }))}
                      className="accent-primary" />
                    <span className="text-xs text-primary">{form.default_phone === form.phone2 && form.phone2 ? '★ default' : ''}</span>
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
