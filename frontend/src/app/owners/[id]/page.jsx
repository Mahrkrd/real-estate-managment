'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useLanguageStore } from '../../../lib/data'
import { useAuthStore } from '../../../lib/auth'
import { apiClient } from '../../../lib/api'
import {
  ArrowLeft, User, Phone, Mail, MapPin, FileText,
  Edit3, Save, Loader2, X, Building2, DollarSign,
  Home, Calendar, Trash2, ChevronRight, Layers
} from 'lucide-react'

export default function OwnerDetailPage() {
  const router = useRouter()
  const params = useParams()
  const ownerId = params.id
  const { user } = useAuthStore()
  const { t } = useLanguageStore()

  const [owner, setOwner] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', phone2: '', default_phone: '', email: '', address: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('listings')

  useEffect(() => {
    if (!ownerId) return
    setLoading(true)
    apiClient.get(`/owners/${ownerId}`)
      .then(res => {
        const data = res?.data || res
        setOwner(data)
    setForm({ name: data.name || '', phone: data.phone || '', phone2: data.phone2 || '', default_phone: data.default_phone || data.phone || '', email: data.email || '', address: data.address || '', notes: data.notes || '' })
      })
      .catch(() => setOwner(null))
      .finally(() => setLoading(false))
  }, [ownerId])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await apiClient.put(`/owners/${ownerId}`, form)
      const updated = res?.data || res
      setOwner(prev => ({ ...prev, ...updated }))
      setEditing(false)
    } catch (err) {
      alert(err.message || 'Failed to update')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm(t('actions.confirmDelete') || 'Delete this owner and unlink all listings?')) return
    try {
      await apiClient.delete(`/owners/${ownerId}`)
      router.push('/owners')
    } catch (err) {
      alert(err.message || 'Failed to delete')
    }
  }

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
        <p className="text-gray-500">{t('owners.notFound') || 'Owner not found'}</p>
        <button onClick={() => router.push('/owners')} className="text-primary font-semibold text-sm hover:underline">
          {t('actions.goBack') || 'Go back'}
        </button>
      </div>
    )
  }

  const listings = owner.listings || []
  const sellerContracts = (owner.contracts || []).map(c => ({ ...c, _role: 'seller' }))
  const buyerContracts = (owner.buyer_contracts || []).map(c => ({ ...c, _role: 'buyer' }))
  const allContracts = [...sellerContracts, ...buyerContracts]
    .filter((c, i, arr) => arr.findIndex(x => x.id === c.id) === i) // dedupe if same contract
    .sort((a, b) => (b.id || 0) - (a.id || 0))
  const contracts = allContracts
  const activeListings = listings.filter(l => l.listing_status !== 'archived' && l.listing_status !== 'rented')

  // Archived: seller-side archived listings + buyer-side archived listings (from buyer contracts)
  const sellerArchivedListings = listings.filter(l => l.listing_status === 'archived' || l.listing_status === 'rented')
  const buyerArchivedListings = buyerContracts
    .filter(c => c.listing && (c.listing.listing_status === 'archived' || c.listing.listing_status === 'rented'))
    .map(c => c.listing)
    .filter((l, i, arr) => arr.findIndex(x => x.id === l.id) === i) // dedupe
    .filter(l => !sellerArchivedListings.find(sl => sl.id === l.id)) // avoid duplicates with seller side
  const archivedListings = [...sellerArchivedListings, ...buyerArchivedListings]

  const projectListingsCount = listings.filter(l => l.project_id).length
  const projectContractsCount = contracts.filter(c => c.listing?.project_id).length

  const tabs = [
    { id: 'listings', label: t('navigation.listings') || 'Listings', count: activeListings.length },
    { id: 'contracts', label: t('navigation.contracts-archive') || 'Contracts', count: contracts.length },
    { id: 'archived', label: t('navigation.archive') || 'Archived', count: archivedListings.length },
  ]

  const STATUS_COLOR = {
    Sale: 'bg-green-100 text-green-700',
    Rent: 'bg-blue-100 text-blue-700',
    Sold: 'bg-red-100 text-red-700',
    Rented: 'bg-purple-100 text-purple-700',
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-primary-700 px-6 py-8">
        <div className="max-w-5xl mx-auto">
          <button onClick={() => router.push('/owners')} className="flex items-center gap-1 text-white/70 hover:text-white text-sm mb-4 transition-colors">
            <ArrowLeft size={16} /> {t('actions.back') || 'Back to Owners'}
          </button>

          <div className="flex items-start gap-5">
            <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center border border-white/20">
              <User size={30} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              {editing ? (
                <form onSubmit={handleSave} className="space-y-3 max-w-lg">
                  <input type="text" required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-white/20 text-white placeholder-white/40 text-lg font-bold outline-none focus:bg-white/30 border border-white/20" />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="flex items-center gap-1">
                        Phone 1
                        <input type="radio" name="defaultPhone" checked={form.default_phone === form.phone || !form.default_phone}
                          onChange={() => setForm(p => ({ ...p, default_phone: p.phone }))}
                          className="ml-1 accent-white" />
                        <span className="text-yellow-300 text-xs">{(form.default_phone === form.phone || !form.default_phone) && form.phone ? '★' : ''}</span>
                      </label>
                      <input type="text" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                        className="px-3 py-2 rounded-lg bg-white/20 text-white placeholder-white/40 text-sm outline-none focus:bg-white/30 border border-white/20 w-full" placeholder="Phone 1" />
                    </div>
                    <div>
                      <label className="flex items-center gap-1">
                        Phone 2
                        <input type="radio" name="defaultPhone" checked={form.default_phone === form.phone2 && !!form.phone2}
                          onChange={() => setForm(p => ({ ...p, default_phone: p.phone2 }))}
                          className="ml-1 accent-white" />
                        <span className="text-yellow-300 text-xs">{form.default_phone === form.phone2 && form.phone2 ? '★' : ''}</span>
                      </label>
                      <input type="text" value={form.phone2} onChange={e => setForm(p => ({ ...p, phone2: e.target.value }))}
                        className="px-3 py-2 rounded-lg bg-white/20 text-white placeholder-white/40 text-sm outline-none focus:bg-white/30 border border-white/20 w-full" placeholder="Phone 2" />
                    </div>
                  </div>
                  <input type="text" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-white/20 text-white placeholder-white/40 text-sm outline-none focus:bg-white/30 border border-white/20" placeholder={t('property.address') || 'Address'} />
                  <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-white/20 text-white placeholder-white/40 text-sm outline-none focus:bg-white/30 border border-white/20" placeholder={t('user.email') || 'Email'} />
                  <textarea rows={2} value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-white/20 text-white placeholder-white/40 text-sm outline-none focus:bg-white/30 border border-white/20 resize-none" placeholder={t('property.notes') || 'Notes'} />
                  <div className="flex gap-2">
                    <button type="submit" disabled={saving}
                      className="flex items-center gap-1.5 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-60">
                      {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} {t('actions.save') || 'Save'}
                    </button>
                    <button type="button" onClick={() => { setEditing(false); setForm({ name: owner.name || '', phone: owner.phone || '', phone2: owner.phone2 || '', default_phone: owner.default_phone || '', email: owner.email || '', address: owner.address || '', notes: owner.notes || '' }) }}
                      className="flex items-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/20 text-white/70 rounded-lg text-sm transition-colors">
                      <X size={14} /> {t('actions.cancel') || 'Cancel'}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <h1 className="text-2xl font-bold text-white truncate">{owner.name}</h1>
                  <div className="flex flex-wrap items-center gap-4 mt-2 text-white/70 text-sm">
                    {(owner.default_phone || owner.phone) && <span className="flex items-center gap-1"><Phone size={14} /> {owner.default_phone || owner.phone} <span className="text-yellow-300 text-xs">★</span></span>}
                    {owner.phone2 && owner.phone2 !== owner.default_phone && <span className="flex items-center gap-1"><Phone size={14} /> {owner.phone2}</span>}
                    {owner.email && <span className="flex items-center gap-1"><Mail size={14} /> {owner.email}</span>}
                    {owner.address && <span className="flex items-center gap-1"><MapPin size={14} /> {owner.address}</span>}
                  </div>
                  {owner.notes && <p className="mt-2 text-white/50 text-sm">{owner.notes}</p>}
                  <div className="flex items-center gap-2 mt-3">
                    <button onClick={() => setEditing(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-semibold transition-colors border border-white/20">
                      <Edit3 size={12} /> {t('actions.edit') || 'Edit'}
                    </button>
                    <button onClick={handleDelete}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-lg text-xs font-semibold transition-colors border border-red-400/20">
                      <Trash2 size={12} /> {t('actions.delete') || 'Delete'}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Stats */}
            <div className="hidden sm:flex items-center gap-4">
              <div className="text-center px-4 py-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
                <p className="text-2xl font-bold text-white">{activeListings.length}</p>
                <p className="text-white/60 text-xs">{t('navigation.listings') || 'Listings'}</p>
              </div>
              <div className="text-center px-4 py-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
                <p className="text-2xl font-bold text-white">{contracts.length}</p>
                <p className="text-white/60 text-xs">{t('navigation.contracts-archive') || 'Contracts'}</p>
              </div>
              {projectListingsCount + projectContractsCount > 0 && (
                <div className="text-center px-4 py-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
                  <p className="text-2xl font-bold text-white">{projectListingsCount + projectContractsCount}</p>
                  <p className="text-white/60 text-xs">{t('navigation.projects') || 'In Projects'}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-5xl mx-auto px-6">
        <div className="flex gap-1 border-b border-gray-200 -mt-px">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
              {tab.count > 0 && (
                <span className="ml-2 px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs">{tab.count}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="max-w-5xl mx-auto px-6 py-6">
        {/* Listings Tab */}
        {activeTab === 'listings' && (
          <div>
            {activeListings.length === 0 ? (
              <div className="text-center py-12">
                <Home size={32} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 text-sm">{t('owners.noListings') || 'No active listings'}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeListings.map(listing => (
                  <div
                    key={listing.id}
                    onClick={() => listing.project_id ? router.push(`/projects/${listing.project_id}`) : router.push(`/listings`)}
                    className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer overflow-hidden group"
                  >
                    {listing.images?.[0] && (
                      <div className="h-36 overflow-hidden">
                        <img src={listing.images[0]} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-bold text-sm text-gray-900 truncate">{listing.title}</h4>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLOR[listing.status] || 'bg-gray-100 text-gray-600'}`}>
                          {listing.status}
                        </span>
                      </div>
                      {listing.project && (
                        <div className="flex items-center gap-1 mb-1.5">
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-violet-100 text-violet-700">
                            <Layers size={9} /> {listing.project.name}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        {listing.city && <span className="flex items-center gap-1"><MapPin size={10} />{listing.city}</span>}
                        {listing.price && <span className="flex items-center gap-1"><DollarSign size={10} />{Number(listing.price).toLocaleString()}</span>}
                      </div>
                      <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                        <span>{listing.type}</span>
                        {listing.area && <span>· {listing.area}m²</span>}
                        {listing.bedrooms > 0 && <span>· {listing.bedrooms} bed</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Contracts Tab */}
        {activeTab === 'contracts' && (
          <div>
            {contracts.length === 0 ? (
              <div className="text-center py-12">
                <FileText size={32} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 text-sm">{t('owners.noContracts') || 'No contracts'}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {contracts.map(contract => (
                  <div
                    key={contract.id}
                    className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 hover:shadow-md transition-all cursor-pointer flex items-center gap-4"
                    onClick={() => contract.listing?.project_id ? router.push(`/projects/${contract.listing.project_id}`) : router.push('/contracts-archive')}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      contract.contract_type === 'rent' ? 'bg-blue-100' : 'bg-green-100'
                    }`}>
                      <FileText size={18} className={contract.contract_type === 'rent' ? 'text-blue-600' : 'text-green-600'} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-gray-900">
                        #{contract.contract_number || contract.id}
                        <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-semibold ${
                          contract.contract_type === 'rent' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                        }`}>{contract.contract_type || 'sale'}</span>
                        {contract._role && (
                          <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-semibold ${
                            contract._role === 'buyer' ? 'bg-orange-100 text-orange-700' : 'bg-emerald-100 text-emerald-700'
                          }`}>{contract._role === 'buyer' ? (contract.contract_type === 'rent' ? 'Tenant' : 'Buyer') : (contract.contract_type === 'rent' ? 'Landlord' : 'Seller')}</span>
                        )}
                        {contract.listing?.project && (
                          <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-semibold bg-violet-100 text-violet-700 inline-flex items-center gap-1">
                            <Layers size={9} /> {contract.listing.project.name}
                          </span>
                        )}
                      </p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                        {contract.buyer_name && <span>{contract.buyer_name}</span>}
                        {contract.contract_date && <span className="flex items-center gap-1"><Calendar size={10} />{contract.contract_date}</span>}
                        {contract.sale_price && <span className="flex items-center gap-1"><DollarSign size={10} />{Number(contract.sale_price).toLocaleString()}</span>}
                      </div>
                      {contract.listing && (
                        <p className="mt-1 text-xs text-gray-400 truncate">{contract.listing.title}</p>
                      )}
                    </div>
                    <ChevronRight size={16} className="text-gray-300" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Archived Tab */}
        {activeTab === 'archived' && (
          <div>
            {archivedListings.length === 0 ? (
              <div className="text-center py-12">
                <Building2 size={32} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 text-sm">{t('owners.noArchived') || 'No archived listings'}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {archivedListings.map(listing => (
                  <div key={listing.id}
                    onClick={() => listing.project_id ? router.push(`/projects/${listing.project_id}`) : router.push('/archive')}
                    className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 opacity-75 cursor-pointer hover:opacity-100 transition-opacity">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-bold text-sm text-gray-700 truncate">{listing.title}</h4>
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-500">
                        {listing.listing_status === 'rented' ? 'Rented' : 'Archived'}
                      </span>
                    </div>
                    {listing.project && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-violet-100 text-violet-700 w-fit mb-1.5">
                        <Layers size={9} /> {listing.project.name}
                      </span>
                    )}
                    <div className="flex items-center gap-3 text-xs text-gray-400">
                      {listing.city && <span>{listing.city}</span>}
                      {listing.type && <span>· {listing.type}</span>}
                      {listing.price && <span>· ${Number(listing.price).toLocaleString()}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
