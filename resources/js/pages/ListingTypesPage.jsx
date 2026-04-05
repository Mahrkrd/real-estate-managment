import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { useLanguageStore, useListingTypeStore } from '../lib/data'
import { apiClient } from '../lib/api'
import {
  ArrowLeft,
  Plus,
  Edit2,
  Eye,
  EyeOff,
  X,
  Save,
  Loader2,
  Tag,
  CheckCircle,
  XCircle,
} from 'lucide-react'

const ALL_FIELDS = [
  { key: 'area',        label: 'listingTypes.fieldArea' },
  { key: 'price',       label: 'listingTypes.fieldPrice' },
  { key: 'bedrooms',    label: 'listingTypes.fieldBedrooms' },
  { key: 'bathrooms',   label: 'listingTypes.fieldBathrooms' },
  { key: 'rooms',       label: 'listingTypes.fieldRooms' },
  { key: 'floors',      label: 'listingTypes.fieldFloors' },
  { key: 'facing',      label: 'listingTypes.fieldFacing' },
  { key: 'furnished',   label: 'listingTypes.fieldFurnished' },
  { key: 'year_built',  label: 'listingTypes.fieldYearBuilt' },
  { key: 'balcony',     label: 'listingTypes.fieldBalcony' },
  { key: 'unit_number', label: 'listingTypes.fieldUnitNumber' },
  { key: 'area_number', label: 'listingTypes.fieldAreaNumber' },
]

const CATEGORY_OPTIONS = ['residential', 'commercial', 'land']
const CATEGORY_COLORS = {
  residential: 'bg-emerald-100 text-emerald-700',
  commercial:  'bg-blue-100 text-blue-700',
  land:        'bg-amber-100 text-amber-700',
}

const EMOJI_OPTIONS = [
  '🏠','🏡','🏢','🏗️','🏘️','🏚️','🏨','🏩','🏪','🏫','🏬','🏭',
  '🏥','🏦','🏛️','🏤','🛋️','🌆','🌇','🪟','💼','🏋️','💇',
  '🍽️','📦','🅿️','🛒','🏕️','🌳','🌾','🌍','🌏','🏗️',
  '🏰','🏯','⛪','🕌','🕍','⛩️','🗼','🗽','🎪','🎭',
]

const emptyForm = {
  name: '', slug: '', category: 'residential', icon: '🏠',
  sort_order: 0, is_active: true, is_subunit: false, parent_type_slug: '',
  allowed_fields: ['area', 'price', 'bedrooms', 'bathrooms', 'rooms', 'floors', 'facing', 'year_built'],
}

function slugify(str) {
  return str.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
}

export default function ListingTypesAdminPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { t } = useLanguageStore()

  const [types, setTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingType, setEditingType] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [hideTarget, setHideTarget] = useState(null)
  const [hiding, setHiding] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)

  // Guard: super_admin only
  useEffect(() => {
    if (user && user.role !== 'super_admin') {
      navigate('/settings')
    }
  }, [user, navigate])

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
    setShowEmojiPicker(false)
    setShowModal(true)
  }

  const openEdit = (type) => {
    setEditingType(type)
    setForm({
      name: type.name,
      slug: type.slug,
      category: type.category,
      icon: type.icon || '🏠',
      sort_order: type.sort_order ?? 0,
      is_active: type.is_active ?? true,
      is_subunit: type.is_subunit ?? false,
      parent_type_slug: type.parent_type_slug || '',
      allowed_fields: Array.isArray(type.allowed_fields) ? [...type.allowed_fields] : [],
    })
    setError('')
    setShowEmojiPicker(false)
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
      is_subunit: form.is_subunit,
      parent_type_slug: form.is_subunit ? (form.parent_type_slug || 'building') : null,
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

  const confirmHide = async () => {
    if (!hideTarget) return
    setHiding(true)
    try {
      await apiClient.put(`/listing-types/${hideTarget.id}`, { is_active: false })
      setHideTarget(null)
      await loadTypes()
      useListingTypeStore.setState({ isLoaded: false })
    } catch (err) {
      console.error(err)
    } finally {
      setHiding(false)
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

  const mainTypes = types.filter(tp => !tp.is_subunit)
  const subunitTypes = types.filter(tp => tp.is_subunit)

  const getCategoryLabel = (cat) => {
    if (cat === 'residential') return `🏠 ${t('listingTypes.residential')}`
    if (cat === 'commercial') return `🏢 ${t('listingTypes.commercial')}`
    if (cat === 'land') return `🌍 ${t('listingTypes.landCategory')}`
    return cat
  }

  if (!user || user.role !== 'super_admin') return null

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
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
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin text-emerald-500" />
          </div>
        ) : (
          <>
            {/* Main Listing Types */}
            <div>
              <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                🏠 {t('listingTypes.mainTypes')}
                <span className="text-xs font-normal text-gray-400">({mainTypes.length})</span>
              </h2>
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-gray-100">
                  {mainTypes.map((type) => (
                    <div key={type.id} className="bg-white p-4 hover:bg-gray-50/50 transition-colors">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{type.icon || '🏠'}</span>
                          <div>
                            <span className="font-semibold text-gray-900 text-sm">{type.name}</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${CATEGORY_COLORS[type.category] || 'bg-gray-100 text-gray-600'}`}>
                                {getCategoryLabel(type.category)}
                              </span>
                              {type.is_active
                                ? <span className="flex items-center gap-0.5 text-[10px] text-emerald-600 font-medium"><CheckCircle size={10} /> {t('listingTypes.activeLabel')}</span>
                                : <span className="flex items-center gap-0.5 text-[10px] text-gray-400 font-medium"><XCircle size={10} /> {t('listingTypes.inactiveLabel')}</span>
                              }
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5">
                          <button onClick={() => openEdit(type)} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">
                            <Edit2 size={14} />
                          </button>
                          {!type.is_active && (
                            <button onClick={() => apiClient.put(`/listing-types/${type.id}`, { is_active: true }).then(() => loadTypes()).catch(e => console.error(e))} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title={t('tooltips.edit')}>
                              <Eye size={14} />
                            </button>
                          )}
                          {type.is_active && (
                            <button onClick={() => setHideTarget(type)} className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors" title={t('listingTypes.hideBtn')}>
                              <EyeOff size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {Array.isArray(type.allowed_fields) && type.allowed_fields.slice(0, 4).map(f => (
                          <span key={f} className="px-1.5 py-0.5 bg-gray-100 rounded text-[10px] text-gray-500">{f}</span>
                        ))}
                        {type.allowed_fields?.length > 4 && (
                          <span className="px-1.5 py-0.5 bg-gray-100 rounded text-[10px] text-gray-400">+{type.allowed_fields.length - 4}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sub-Unit Types */}
            {subunitTypes.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                  🏢 {t('listingTypes.subUnitTypes')} <span className="text-xs font-normal text-gray-400">({t('listingTypes.insideBuildings')})</span>
                  <span className="text-xs font-normal text-gray-400">({subunitTypes.length})</span>
                </h2>
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-gray-100">
                    {subunitTypes.map((type) => (
                      <div key={type.id} className="bg-white p-4 hover:bg-gray-50/50 transition-colors">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2.5">
                            <span className="text-2xl">{type.icon || '🏠'}</span>
                            <div>
                              <span className="font-semibold text-gray-900 text-sm">{type.name}</span>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${CATEGORY_COLORS[type.category] || 'bg-gray-100 text-gray-600'}`}>
                                  {getCategoryLabel(type.category)}
                                </span>
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-100 text-purple-600">{t('listingTypes.subUnitBadge')}</span>
                                {type.is_active
                                  ? <span className="flex items-center gap-0.5 text-[10px] text-emerald-600 font-medium"><CheckCircle size={10} /></span>
                                  : <span className="flex items-center gap-0.5 text-[10px] text-gray-400 font-medium"><XCircle size={10} /></span>
                                }
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5">
                            <button onClick={() => openEdit(type)} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">
                              <Edit2 size={14} />
                            </button>
                            {!type.is_active && (
                              <button onClick={() => apiClient.put(`/listing-types/${type.id}`, { is_active: true }).then(() => loadTypes()).catch(e => console.error(e))} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title={t('tooltips.edit')}>
                                <Eye size={14} />
                              </button>
                            )}
                            {type.is_active && (
                              <button onClick={() => setHideTarget(type)} className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors" title={t('listingTypes.hideBtn')}>
                                <EyeOff size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {Array.isArray(type.allowed_fields) && type.allowed_fields.slice(0, 4).map(f => (
                            <span key={f} className="px-1.5 py-0.5 bg-gray-100 rounded text-[10px] text-gray-500">{f}</span>
                          ))}
                          {type.allowed_fields?.length > 4 && (
                            <span className="px-1.5 py-0.5 bg-gray-100 rounded text-[10px] text-gray-400">+{type.allowed_fields.length - 4}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {types.length === 0 && (
              <div className="text-center py-20 text-gray-400">
                <Tag size={48} className="mx-auto mb-4 opacity-30" />
                <p className="text-lg font-semibold">{t('settings.noListingTypes')}</p>
              </div>
            )}
          </>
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

                {/* Icon + Name */}
                <div className="flex gap-3">
                  <div className="flex-shrink-0">
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('listingTypes.iconLabel')}</label>
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      className="w-14 h-14 border-2 border-gray-300 rounded-xl flex items-center justify-center text-3xl hover:border-emerald-400 transition-colors bg-gray-50"
                    >
                      {form.icon || '🏠'}
                    </button>
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('listingTypes.nameLabel')} <span className="text-red-400">*</span></label>
                    <input
                      required
                      value={form.name}
                      onChange={e => setForm(p => ({ ...p, name: e.target.value, slug: slugify(e.target.value) }))}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm"
                      placeholder={t('listingTypes.namePlaceholder')}
                    />
                    <p className="text-[10px] text-gray-400 mt-1 font-mono">slug: {form.slug || slugify(form.name || '')}</p>
                  </div>
                </div>

                {/* Emoji Picker */}
                {showEmojiPicker && (
                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                    <p className="text-xs font-medium text-gray-500 mb-2">{t('listingTypes.chooseIcon')}</p>
                    <div className="grid grid-cols-10 gap-1.5">
                      {EMOJI_OPTIONS.map((emoji, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => { setForm(p => ({ ...p, icon: emoji })); setShowEmojiPicker(false) }}
                          className={`w-9 h-9 rounded-lg flex items-center justify-center text-xl hover:bg-emerald-100 transition-all ${form.icon === emoji ? 'bg-emerald-200 ring-2 ring-emerald-500' : 'bg-white'}`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 pt-2 border-t border-gray-200">
                      <input
                        value={form.icon}
                        onChange={e => setForm(p => ({ ...p, icon: e.target.value }))}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-center"
                        placeholder={t('listingTypes.pasteEmoji')}
                        maxLength={4}
                      />
                    </div>
                  </div>
                )}

                {/* Category + Sort Order */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('listingTypes.categoryLabel')} <span className="text-red-400">*</span></label>
                    <select
                      required
                      value={form.category}
                      onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm bg-white"
                    >
                      {CATEGORY_OPTIONS.map(c => (
                        <option key={c} value={c}>{getCategoryLabel(c)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('listingTypes.sortOrderLabel')}</label>
                    <input
                      type="number"
                      min="0"
                      value={form.sort_order}
                      onChange={e => setForm(p => ({ ...p, sort_order: e.target.value }))}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm"
                    />
                  </div>
                </div>

                {/* Sub-unit toggle */}
                <div className="p-3 bg-purple-50 rounded-xl border border-purple-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-700">{t('listingTypes.subUnitTypeLabel')}</p>
                      <p className="text-xs text-gray-400">{t('listingTypes.subUnitHint')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setForm(p => ({ ...p, is_subunit: !p.is_subunit, parent_type_slug: !p.is_subunit ? 'building' : '' }))}
                      className={`relative w-11 h-6 rounded-full transition-colors ${form.is_subunit ? 'bg-purple-500' : 'bg-gray-300'}`}
                    >
                      <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.is_subunit ? 'translate-x-5' : 'translate-x-0.5'}`} />
                    </button>
                  </div>
                  {form.is_subunit && mainTypes.length > 0 && (
                    <div className="mt-3">
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('listingTypes.parentTypeLabel')}</label>
                      <select
                        value={form.parent_type_slug}
                        onChange={e => setForm(p => ({ ...p, parent_type_slug: e.target.value }))}
                        className="w-full px-3 py-2 border border-purple-200 rounded-lg text-sm bg-white"
                      >
                        <option value="building">{t('listingTypes.buildingOption')}</option>
                        {mainTypes.filter(tp => tp.slug !== 'building').map(tp => (
                          <option key={tp.slug} value={tp.slug}>{tp.icon} {tp.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Active toggle */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-gray-700">{t('listingTypes.activeLabel')}</p>
                    <p className="text-xs text-gray-400">{t('listingTypes.inactiveHint')}</p>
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
                  <label className="block text-sm font-medium text-gray-700 mb-2">{t('listingTypes.allowedFieldsLabel')}</label>
                  <p className="text-xs text-gray-400 mb-3">{t('listingTypes.allowedFieldsHint')}</p>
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
                        <span className="truncate text-xs">{t(label)}</span>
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

      {/* Hide Confirmation */}
      {hideTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center">
            <div className="w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <EyeOff size={24} className="text-amber-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">{t('listingTypes.hideTypeTitle').replace('{name}', hideTarget.name)}</h3>
            <p className="text-sm text-gray-500 mb-6">
              {t('listingTypes.hideTypeDesc')}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setHideTarget(null)} className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors text-sm">
                {t('actions.cancel')}
              </button>
              <button
                onClick={confirmHide}
                disabled={hiding}
                className="flex-1 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl transition-colors text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {hiding ? <Loader2 size={16} className="animate-spin" /> : <EyeOff size={16} />}
                {t('listingTypes.hideBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
