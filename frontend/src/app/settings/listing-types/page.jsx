'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '../../../lib/auth'
import { useLanguageStore, useListingTypeStore } from '../../../lib/data'
import { apiClient } from '../../../lib/api'
import {
  ArrowLeft,
  Plus,
  Edit2,
  Trash2,
  X,
  Save,
  Loader2,
  Tag,
  CheckCircle,
  XCircle,
  GripVertical,
} from 'lucide-react'

const ALL_FIELDS = [
  { key: 'area',        label: 'Area (m²)' },
  { key: 'price',       label: 'Price' },
  { key: 'bedrooms',    label: 'Bedrooms' },
  { key: 'bathrooms',   label: 'Bathrooms' },
  { key: 'rooms',       label: 'Rooms' },
  { key: 'floors',      label: 'Floors' },
  { key: 'facing',      label: 'Facing / Direction' },
  { key: 'furnished',   label: 'Furnished' },
  { key: 'year_built',  label: 'Year Built' },
  { key: 'balcony',     label: 'Balcony' },
  { key: 'unit_number', label: 'Unit Number' },
  { key: 'area_number', label: 'Area / Plot Number' },
]

const CATEGORY_OPTIONS = ['residential', 'commercial', 'land']
const CATEGORY_LABELS = { residential: 'Residential', commercial: 'Commercial', land: 'Land' }
const CATEGORY_COLORS = {
  residential: 'bg-emerald-100 text-emerald-700',
  commercial:  'bg-blue-100 text-blue-700',
  land:        'bg-amber-100 text-amber-700',
}

const emptyForm = {
  name: '', slug: '', category: 'residential', icon: '',
  sort_order: 0, is_active: true,
  allowed_fields: ['area', 'price', 'bedrooms', 'bathrooms', 'rooms', 'floors', 'facing', 'year_built'],
}

function slugify(str) {
  return str.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
}

export default function ListingTypesAdminPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const { t } = useLanguageStore()
  const { fetchTypes, isLoaded } = useListingTypeStore()

  const [types, setTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingType, setEditingType] = useState(null) // null = add, obj = edit
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Guard: super_admin only
  useEffect(() => {
    if (user && user.role !== 'super_admin') {
      router.replace('/settings')
    }
  }, [user, router])

  const loadTypes = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiClient.get('/listing-types')
      const data = Array.isArray(res) ? res : (res?.data || [])
      setTypes(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadTypes() }, [loadTypes])

  const openAdd = () => {
    setEditingType(null)
    setForm(emptyForm)
    setError('')
    setShowModal(true)
  }

  const openEdit = (type) => {
    setEditingType(type)
    setForm({
      name: type.name,
      slug: type.slug,
      category: type.category,
      icon: type.icon || '',
      sort_order: type.sort_order ?? 0,
      is_active: type.is_active ?? true,
      allowed_fields: Array.isArray(type.allowed_fields) ? [...type.allowed_fields] : [],
    })
    setError('')
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    const payload = {
      name: form.name,
      slug: form.slug || slugify(form.name),
      category: form.category,
      icon: form.icon,
      sort_order: parseInt(form.sort_order) || 0,
      is_active: form.is_active,
      allowed_fields: form.allowed_fields,
    }
    try {
      if (editingType) {
        await apiClient.put(`/listing-types/${editingType.id}`, payload)
      } else {
        await apiClient.post('/listing-types', payload)
      }
      setShowModal(false)
      await loadTypes()
      // Invalidate shared store so other pages refetch
      useListingTypeStore.setState({ isLoaded: false })
    } catch (err) {
      const msgs = err?.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(', ')
        : (err.message || 'Save failed')
      setError(msgs)
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await apiClient.delete(`/listing-types/${deleteTarget.id}`)
      setDeleteTarget(null)
      await loadTypes()
      useListingTypeStore.setState({ isLoaded: false })
    } catch (err) {
      console.error(err)
    } finally {
      setDeleting(false)
    }
  }

  const toggleField = (field) => {
    setForm(prev => ({
      ...prev,
      allowed_fields: prev.allowed_fields.includes(field)
        ? prev.allowed_fields.filter(f => f !== field)
        : [...prev.allowed_fields, field],
    }))
  }

  if (!user || user.role !== 'super_admin') return null

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
          <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Tag size={20} className="text-emerald-600" />
              {t('settings.listingTypes')}
            </h1>
            <p className="text-xs text-gray-500">{t('settings.listingTypesDesc')}</p>
          </div>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl transition-colors text-sm font-semibold"
          >
            <Plus size={16} />
            {t('actions.addType')}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin text-emerald-500" />
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('table.order')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('table.icon')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('table.name')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('table.category')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('table.allowedFields')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('table.status')}</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {types.map((type, i) => (
                  <tr key={type.id} className={`border-b border-gray-50 hover:bg-gray-50/50 transition-colors ${i % 2 === 0 ? '' : 'bg-gray-50/30'}`}>
                    <td className="px-4 py-3 text-sm text-gray-400 font-mono">{type.sort_order}</td>
                    <td className="px-4 py-3 text-xl">{type.icon || '🏠'}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-gray-900">{type.name}</span>
                      <span className="ml-2 text-xs text-gray-400 font-mono">{type.slug}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${CATEGORY_COLORS[type.category] || 'bg-gray-100 text-gray-600'}`}>
                        {CATEGORY_LABELS[type.category] || type.category}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {Array.isArray(type.allowed_fields) && type.allowed_fields.map(f => (
                          <span key={f} className="px-1.5 py-0.5 bg-gray-100 rounded text-xs text-gray-600">{f}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {type.is_active
                        ? <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium"><CheckCircle size={13} /> {t('status.active')}</span>
                        : <span className="flex items-center gap-1 text-xs text-gray-400 font-medium"><XCircle size={13} /> {t('status.inactive')}</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => openEdit(type)} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => setDeleteTarget(type)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {types.length === 0 && (
                  <tr><td colSpan="7" className="px-4 py-12 text-center text-gray-400">{t('settings.noListingTypes')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <h2 className="text-lg font-bold text-gray-900">
                {editingType ? t('actions.editType') : t('actions.addListingType')}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded-xl"><X size={20} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">{error}</div>
              )}
              <form id="type-form" onSubmit={handleSave} className="space-y-4">

                {/* Name + Icon */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-400">*</span></label>
                    <input
                      required
                      value={form.name}
                      onChange={e => setForm(p => ({ ...p, name: e.target.value, slug: slugify(e.target.value) }))}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm"
                      placeholder="e.g. Villa"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Icon (emoji)</label>
                    <input
                      value={form.icon}
                      onChange={e => setForm(p => ({ ...p, icon: e.target.value }))}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm"
                      placeholder="🏡"
                      maxLength={4}
                    />
                  </div>
                </div>

                {/* Slug */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
                  <input
                    value={form.slug}
                    onChange={e => setForm(p => ({ ...p, slug: slugify(e.target.value) }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm font-mono"
                    placeholder="auto-generated from name"
                  />
                </div>

                {/* Category + Sort Order */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Category <span className="text-red-400">*</span></label>
                    <select
                      required
                      value={form.category}
                      onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm bg-white"
                    >
                      {CATEGORY_OPTIONS.map(c => (
                        <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Sort Order</label>
                    <input
                      type="number"
                      min="0"
                      value={form.sort_order}
                      onChange={e => setForm(p => ({ ...p, sort_order: e.target.value }))}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm"
                    />
                  </div>
                </div>

                {/* Active toggle */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Active</p>
                    <p className="text-xs text-gray-400">Inactive types won't appear in forms</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm(p => ({ ...p, is_active: !p.is_active }))}
                    className={`relative w-11 h-6 rounded-full transition-colors ${form.is_active ? 'bg-emerald-500' : 'bg-gray-300'}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.is_active ? 'translate-x-5' : 'translate-x-0.5'}`} />
                  </button>
                </div>

                {/* Allowed Fields */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Allowed Fields</label>
                  <p className="text-xs text-gray-400 mb-3">Select which fields are shown in forms for this type</p>
                  <div className="grid grid-cols-2 gap-2">
                    {ALL_FIELDS.map(({ key, label }) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleField(key)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 text-sm transition-all ${
                          form.allowed_fields.includes(key)
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                            : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'
                        }`}
                      >
                        <span className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center ${
                          form.allowed_fields.includes(key) ? 'bg-emerald-500 border-emerald-500' : 'border-gray-300'
                        }`}>
                          {form.allowed_fields.includes(key) && <svg viewBox="0 0 10 8" className="w-2.5 h-2.5 text-white fill-current"><path d="M1 4l2.5 2.5L9 1" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                        </span>
                        <span className="truncate text-xs">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

              </form>
            </div>

            <div className="p-4 border-t border-gray-100 flex gap-3 flex-shrink-0">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors text-sm">
                {t('actions.cancel')}
              </button>
              <button
                form="type-form"
                type="submit"
                disabled={saving}
                className="flex-1 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl transition-colors text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {editingType ? t('actions.saveChanges') : t('actions.addType')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center">
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 size={24} className="text-red-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete &quot;{deleteTarget.name}&quot;?</h3>
            <p className="text-sm text-gray-500 mb-6">
              If this type is used by any listings it will be deactivated instead of permanently deleted.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors text-sm">
                {t('actions.cancel')}
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl transition-colors text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                {t('actions.delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
