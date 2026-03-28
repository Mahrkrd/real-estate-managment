'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuthStore } from '../../../lib/auth'
import { useProjectStore, usePropertyStore, useLanguageStore } from '../../../lib/data'
import { apiClient } from '../../../lib/api'
import {
  Building2,
  MapPin,
  Users,
  ChevronLeft,
  ChevronRight,
  X,
  Edit3,
  Save,
  Loader2,
  Upload,
  Home,
  DollarSign,
  Calendar,
  CheckCircle,
  Clock,
  Plus,
  Layers,
  Phone,
  Heart,
} from 'lucide-react'

const STATUS_COLOR = {
  Sale: 'bg-green-100 text-green-700',
  Rent: 'bg-blue-100 text-blue-700',
  Sold: 'bg-red-100 text-red-700',
  Rented: 'bg-purple-100 text-purple-700',
}

export default function ProjectDetailPage() {
  const router = useRouter()
  const params = useParams()
  const projectId = params.id
  const { user } = useAuthStore()
  const { t } = useLanguageStore()
  const { fetchProject, updateProject, removeListing } = useProjectStore()
  const { addProperty } = usePropertyStore()

  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [imageIndex, setImageIndex] = useState(0)
  const [activeTab, setActiveTab] = useState('all')
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [editImages, setEditImages] = useState([])
  const [saving, setSaving] = useState(false)
  const [showAddListingModal, setShowAddListingModal] = useState(false)
  const [addListingForm, setAddListingForm] = useState({
    type: 'Villa', status: 'Sale', price: '', area: '', areaNumber: '',
    rooms: '', bedrooms: '', bathrooms: '', floors: '',
    facing: 'North', ownerName: '', ownerPhone: '', description: '',
  })
  const [addListingImages, setAddListingImages] = useState([])
  const [addListingImageError, setAddListingImageError] = useState('')
  const [addListingSaving, setAddListingSaving] = useState(false)

  useEffect(() => {
    if (user && projectId) {
      loadProject()
    }
  }, [user, projectId])

  const loadProject = async () => {
    setLoading(true)
    try {
      const data = await fetchProject(projectId)
      setProject(data)
      setEditForm({
        name: data.name,
        description: data.description || '',
        city: data.city || '',
        lat: data.lat || '',
        lng: data.lng || '',
        status: data.status || 'active',
      })
      setEditImages((data.images || []).map(url => ({ url, file: null })))
    } catch (err) {
      console.error('Failed to load project', err)
    } finally {
      setLoading(false)
    }
  }

  const canEdit = user?.role === 'super_admin' || project?.addedBy === user?.id

  // Filter listings by tab
  const listingsByTab = () => {
    if (!project?.listings) return []
    const all = project.listings.filter(l => l.listingStatus !== 'archived')
    if (activeTab === 'all') return all
    return all.filter(l => l.type?.toLowerCase() === activeTab)
  }

  const tabs = [
    { id: 'all', label: t('projects.all') || 'All' },
    { id: 'villa', label: t('property.villa') || 'Villas' },
    { id: 'building', label: t('property.building') || 'Buildings' },
  ]

  const tabCounts = {
    all: project?.listings?.filter(l => l.listingStatus !== 'archived').length || 0,
    villa: project?.listings?.filter(l => l.type?.toLowerCase() === 'villa' && l.listingStatus !== 'archived').length || 0,
    building: project?.listings?.filter(l => l.type?.toLowerCase() === 'building' && l.listingStatus !== 'archived').length || 0,
  }

  const handleEditSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      let imageUrls = await Promise.all(
        editImages.map(img => img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url))
      )
      const updated = await updateProject(projectId, { ...editForm, images: imageUrls })
      setProject(prev => ({ ...prev, ...updated }))
      setShowEditModal(false)
    } catch (err) {
      alert(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleAddListingSubmit = async (e) => {
    e.preventDefault()
    setAddListingSaving(true)
    setAddListingImageError('')
    try {
      const imageUrls = await Promise.all(
        addListingImages.map(img => img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url))
      )
      await addProperty({
        ...addListingForm,
        title: addListingForm.title || project.name,
        projectId: parseInt(projectId),
        lat: project.lat,
        lng: project.lng,
        city: project.city,
        images: imageUrls,
      })
      setShowAddListingModal(false)
      setAddListingForm({
        type: 'Villa', status: 'Sale', price: '', area: '', areaNumber: '',
        rooms: '', bedrooms: '', bathrooms: '', floors: '',
        facing: 'North', ownerName: '', ownerPhone: '', description: '',
      })
      setAddListingImages([])
      await loadProject()
    } catch (err) {
      setAddListingImageError(err.message || 'Failed to save listing')
    } finally {
      setAddListingSaving(false)
    }
  }

  const handleRemove = async (listingId) => {
    if (!confirm(t('projects.confirmRemoveListing') || 'Remove this listing from project?')) return
    try {
      await removeListing(projectId, listingId)
      setProject(prev => ({
        ...prev,
        listings: prev.listings.filter(l => l.id !== listingId),
      }))
    } catch (err) {
      alert(err.message)
    }
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 size={36} className="animate-spin text-primary" />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3">
        <Building2 size={48} className="text-gray-300" />
        <p className="text-gray-500">{t('projects.notFound') || 'Project not found'}</p>
        <button onClick={() => router.push('/projects')} className="px-4 py-2 bg-primary text-white rounded-xl text-sm">
          {t('projects.backToProjects') || '← Back to Projects'}
        </button>
      </div>
    )
  }

  const displayedListings = listingsByTab()

  return (
    <div className="h-full flex flex-col gap-4 overflow-hidden">
      {/* Back Button + Header */}
      <div className="bg-white rounded-2xl shadow-lg flex-shrink-0 overflow-hidden">
        {/* Hero Image */}
        {project.images && project.images.length > 0 && (
          <div className="relative h-52 sm:h-64 bg-gray-200 overflow-hidden">
            <img
              src={project.images[imageIndex]}
              alt={project.name}
              className="w-full h-full object-cover"
            />
            {project.images.length > 1 && (
              <>
                <button onClick={() => setImageIndex(prev => prev === 0 ? project.images.length - 1 : prev - 1)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-black/40 hover:bg-black/60 text-white rounded-full">
                  <ChevronLeft size={20} />
                </button>
                <button onClick={() => setImageIndex(prev => prev === project.images.length - 1 ? 0 : prev + 1)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-black/40 hover:bg-black/60 text-white rounded-full">
                  <ChevronRight size={20} />
                </button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/50 text-white text-xs px-3 py-1 rounded-full">
                  {imageIndex + 1} / {project.images.length}
                </div>
              </>
            )}
            {/* Back */}
            <button onClick={() => router.push('/projects')}
              className="absolute top-3 start-3 flex items-center gap-1.5 bg-black/50 hover:bg-black/70 text-white px-3 py-1.5 rounded-xl text-sm transition-colors">
              <ChevronLeft size={16} />
              {t('actions.back') || 'Back'}
            </button>
            {/* Status */}
            <div className="absolute top-3 end-3">
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                project.status === 'completed' ? 'bg-green-500 text-white' : 'bg-blue-500 text-white'
              }`}>
                {project.status === 'completed' ? (t('projects.completed') || 'Completed') : (t('projects.active') || 'Active')}
              </span>
            </div>
          </div>
        )}

        {/* Project Info */}
        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              {/* Back button (when no image) */}
              {(!project.images || project.images.length === 0) && (
                <button onClick={() => router.push('/projects')}
                  className="flex items-center gap-1 text-sm text-primary mb-2 hover:underline">
                  <ChevronLeft size={14} />
                  {t('projects.backToProjects') || 'Back to Projects'}
                </button>
              )}
              <h1 className="text-xl sm:text-2xl font-bold text-text mb-1">{project.name}</h1>
              <div className="flex flex-wrap gap-3 text-sm text-gray-500">
                {project.developerName && (
                  <span className="flex items-center gap-1.5">
                    <Users size={14} className="text-primary" />
                    {project.developerName}
                  </span>
                )}
                {project.city && (
                  <span className="flex items-center gap-1.5">
                    <MapPin size={14} className="text-red-400" />
                    {project.city}{project.country && `, ${project.country}`}
                  </span>
                )}
                {project.lat && project.lng && (
                  <span className="flex items-center gap-1.5">
                    <Layers size={14} className="text-gray-400" />
                    <span className="font-mono text-xs">{project.lat.toFixed(4)}, {project.lng.toFixed(4)}</span>
                  </span>
                )}
              </div>
              {project.description && (
                <p className="text-sm text-gray-600 mt-2">{project.description}</p>
              )}
            </div>
            {/* Stats */}
            <div className="flex flex-col items-end gap-1 flex-shrink-0">
              <div className="text-2xl font-bold text-primary">{tabCounts.all}</div>
              <div className="text-xs text-gray-400 font-medium uppercase">{t('projects.listings') || 'Listings'}</div>
              {canEdit && (
                <button onClick={() => setShowEditModal(true)}
                  className="mt-1 flex items-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-medium transition-colors">
                  <Edit3 size={12} /> {t('actions.edit') || 'Edit'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs + Listings */}
      <div className="flex-1 flex flex-col min-h-0 bg-white rounded-2xl shadow-lg overflow-hidden">
        {/* Tabs */}
        <div className="flex items-center gap-1 p-3 border-b border-gray-100 overflow-x-auto flex-shrink-0">
          {tabs.filter(tab => tab.id === 'all' || tabCounts[tab.id] > 0).map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tab.label}
              <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
                activeTab === tab.id ? 'bg-white/20' : 'bg-white text-gray-600'
              }`}>
                {tabCounts[tab.id]}
              </span>
            </button>
          ))}
          {/* Assign listing button */}
          {canEdit && (
            <button
              onClick={() => setShowAddListingModal(true)}
              className="ms-auto flex items-center gap-1 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Plus size={14} /> {t('projects.addListing') || 'Add Listing'}
            </button>
          )}
        </div>

        {/* Listings Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {displayedListings.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-center">
              <Home size={32} className="text-gray-300 mb-2" />
              <p className="text-gray-500 text-sm">{t('projects.noListingsInTab') || 'No listings in this category'}</p>
              {canEdit && (
                <button onClick={() => setShowAddListingModal(true)}
                  className="mt-2 flex items-center gap-1 px-3 py-1.5 bg-primary text-white rounded-xl text-xs font-medium">
                  <Plus size={12} /> {t('projects.addListing') || 'Add Listing'}
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedListings.map(listing => (
                <div key={listing.id} className="bg-gray-50 border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow group">
                  {/* Image */}
                  <div className="relative h-36 bg-gray-200 overflow-hidden">
                    {listing.images && listing.images.length > 0 ? (
                      <img src={listing.images[0]} alt={listing.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-100">
                        <Home size={28} className="text-gray-300" />
                      </div>
                    )}
                    {/* Type badge */}
                    <div className="absolute top-2 start-2">
                      <span className="px-2 py-0.5 bg-primary text-white text-xs font-bold rounded-full">
                        {t(`property.${listing.type?.toLowerCase()}`) || listing.type}
                      </span>
                    </div>
                    {/* Status badge */}
                    <div className="absolute top-2 end-2">
                      <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${STATUS_COLOR[listing.status] || 'bg-gray-100 text-gray-600'}`}>
                        {listing.status}
                      </span>
                    </div>
                    {/* Remove button */}
                    {canEdit && (
                      <button
                        onClick={() => handleRemove(listing.id)}
                        className="absolute bottom-2 end-2 p-1 bg-red-500 hover:bg-red-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                        title={t('projects.removeListing') || 'Remove from project'}
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                  {/* Info */}
                  <div className="p-3 space-y-2">
                    <h4 className="font-bold text-sm text-text truncate">{listing.title}</h4>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-sm font-bold text-primary">
                        <DollarSign size={13} />
                        {listing.price?.toLocaleString()}
                      </span>
                      <span className="text-xs text-gray-500 bg-gray-200 px-2 py-0.5 rounded">{listing.area} m²</span>
                    </div>
                    {/* Stats row */}
                    <div className="flex flex-wrap gap-1">
                      {listing.rooms > 0 && (
                        <span className="text-[10px] bg-white border border-gray-200 text-gray-600 px-1.5 py-0.5 rounded">
                          {listing.rooms} {t('property.rooms') || 'Rooms'}
                        </span>
                      )}
                      {listing.bedrooms > 0 && (
                        <span className="text-[10px] bg-white border border-gray-200 text-gray-600 px-1.5 py-0.5 rounded">
                          {listing.bedrooms} {t('property.beds') || 'Beds'}
                        </span>
                      )}
                      {listing.bathrooms > 0 && (
                        <span className="text-[10px] bg-white border border-gray-200 text-gray-600 px-1.5 py-0.5 rounded">
                          {listing.bathrooms} {t('property.baths') || 'Baths'}
                        </span>
                      )}
                    </div>
                    {/* Owner */}
                    {listing.ownerName && (
                      <div className="flex items-center gap-1.5 pt-1 border-t border-gray-200">
                        <Users size={11} className="text-gray-400" />
                        <span className="text-xs text-gray-600 font-medium truncate">{listing.ownerName}</span>
                        {listing.ownerPhone && (
                          <a href={`tel:${listing.ownerPhone}`} className="ms-auto">
                            <Phone size={11} className="text-green-500 hover:text-green-600" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-text">{t('projects.editProject') || 'Edit Project'}</h2>
                <button onClick={() => setShowEditModal(false)} className="p-2 hover:bg-gray-100 rounded-xl"><X size={20} /></button>
              </div>
              <form onSubmit={handleEditSave} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('projects.name') || 'Project Name'} *</label>
                  <input type="text" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                    value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.city') || 'City'}</label>
                  <input type="text" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                    value={editForm.city} onChange={e => setEditForm({ ...editForm, city: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('map.latitude') || 'Latitude'}</label>
                    <input type="number" step="0.000001" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={editForm.lat} onChange={e => setEditForm({ ...editForm, lat: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('map.longitude') || 'Longitude'}</label>
                    <input type="number" step="0.000001" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={editForm.lng} onChange={e => setEditForm({ ...editForm, lng: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.status') || 'Status'}</label>
                  <select className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                    value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value })}>
                    <option value="active">{t('projects.active') || 'Active'}</option>
                    <option value="completed">{t('projects.completed') || 'Completed'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.description') || 'Description'}</label>
                  <textarea rows={3} className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none resize-none"
                    value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                {/* Images */}
                <div>
                  <label className="block text-sm font-medium text-text mb-2">{t('property.images') || 'Images'}</label>
                  <input type="file" accept="image/*" multiple className="hidden" id="edit-project-img"
                    onChange={e => {
                      Array.from(e.target.files).forEach(file => {
                        const reader = new FileReader()
                        reader.onload = ev => setEditImages(prev => [...prev, { url: ev.target.result, file }])
                        reader.readAsDataURL(file)
                      })
                    }} />
                  <label htmlFor="edit-project-img" className="flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors">
                    <Upload size={16} className="text-gray-400" />
                    <span className="text-sm text-gray-500">{t('actions.add') || 'Add'} Images</span>
                  </label>
                  {editImages.length > 0 && (
                    <div className="mt-2 grid grid-cols-4 gap-2">
                      {editImages.map((img, idx) => (
                        <div key={idx} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 group">
                          <img src={img.url} alt="" className="w-full h-full object-cover" />
                          <button type="button" onClick={() => setEditImages(prev => prev.filter((_, i) => i !== idx))}
                            className="absolute top-1 right-1 p-0.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowEditModal(false)}
                    className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
                    {t('actions.cancel') || 'Cancel'}
                  </button>
                  <button type="submit" disabled={saving}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-60">
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    {t('actions.save') || 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Add Listing Modal */}
      {showAddListingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <h2 className="text-lg font-bold text-text">{t('projects.addListing') || 'Add Listing'}</h2>
              <button onClick={() => { setShowAddListingModal(false); setAddListingImageError('') }} className="p-2 hover:bg-gray-100 rounded-xl"><X size={20} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <form id="add-listing-form" onSubmit={handleAddListingSubmit} className="space-y-4">
                {/* Type */}
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.type') || 'Type'} *</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['Villa', 'Building'].map(typeOption => (
                      <button key={typeOption} type="button"
                        onClick={() => setAddListingForm(prev => ({ ...prev, type: typeOption }))}
                        className={`py-2 rounded-xl border-2 text-sm font-semibold transition-colors ${addListingForm.type === typeOption ? 'border-primary bg-primary text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-primary/50'}`}>
                        {typeOption === 'Villa' ? (t('property.villa') || 'Villa') : (t('property.building') || 'Building')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Images */}
                <div>
                  <label className="block text-sm font-medium text-text mb-2">{t('property.images') || 'Images'}</label>
                  <input type="file" accept="image/*" multiple id="add-listing-img" className="hidden"
                    onChange={e => {
                      Array.from(e.target.files).forEach(file => {
                        const reader = new FileReader()
                        reader.onload = ev => setAddListingImages(prev => [...prev, { url: ev.target.result, file }])
                        reader.readAsDataURL(file)
                      })
                    }} />
                  <label htmlFor="add-listing-img" className="flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors">
                    <Upload size={16} className="text-gray-400" />
                    <span className="text-sm text-gray-500">{t('actions.add') || 'Add'} Images</span>
                  </label>
                  {addListingImages.length > 0 && (
                    <div className="mt-2 grid grid-cols-5 gap-2">
                      {addListingImages.map((img, idx) => (
                        <div key={idx} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 group">
                          <img src={img.url} alt="" className="w-full h-full object-cover" />
                          <button type="button" onClick={() => setAddListingImages(prev => prev.filter((_, i) => i !== idx))}
                            className="absolute top-1 right-1 p-0.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Status & Price */}
                <div className={`grid gap-3 ${addListingForm.type === 'Building' ? 'grid-cols-1' : 'grid-cols-2'}`}>
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('property.status') || 'Status'} *</label>
                    <select required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={addListingForm.status} onChange={e => setAddListingForm(prev => ({ ...prev, status: e.target.value }))}>
                      <option value="Sale">Sale</option>
                      <option value="Rent">Rent</option>
                    </select>
                  </div>
                  {addListingForm.type !== 'Building' && (
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.price') || 'Price'} *</label>
                      <input type="number" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={addListingForm.price} onChange={e => setAddListingForm(prev => ({ ...prev, price: e.target.value }))} />
                    </div>
                  )}
                </div>

                {/* Area */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('property.area') || 'Area'} (m²) *</label>
                    <input type="number" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={addListingForm.area} onChange={e => setAddListingForm(prev => ({ ...prev, area: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('property.areaNumber') || 'Plot / Area No.'}</label>
                    <input type="text" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={addListingForm.areaNumber} onChange={e => setAddListingForm(prev => ({ ...prev, areaNumber: e.target.value }))} />
                  </div>
                </div>

                {/* Rooms / Beds / Baths (hidden for Building) */}
                {addListingForm.type !== 'Building' && (
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.rooms') || 'Rooms'}</label>
                      <input type="number" min="0" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={addListingForm.rooms} onChange={e => setAddListingForm(prev => ({ ...prev, rooms: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.bedrooms') || 'Beds'}</label>
                      <input type="number" min="0" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={addListingForm.bedrooms} onChange={e => setAddListingForm(prev => ({ ...prev, bedrooms: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.bathrooms') || 'Baths'}</label>
                      <input type="number" min="0" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={addListingForm.bathrooms} onChange={e => setAddListingForm(prev => ({ ...prev, bathrooms: e.target.value }))} />
                    </div>
                  </div>
                )}

                {/* Floors */}
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.floors') || 'Floors'}</label>
                  <input type="number" min="0" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                    value={addListingForm.floors} onChange={e => setAddListingForm(prev => ({ ...prev, floors: e.target.value }))} />
                </div>

                {/* Facing */}
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.facing') || 'Facing'}</label>
                  <select className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                    value={addListingForm.facing} onChange={e => setAddListingForm(prev => ({ ...prev, facing: e.target.value }))}>
                    {['North', 'South', 'East', 'West', 'NE', 'NW', 'SE', 'SW'].map(dir => (
                      <option key={dir} value={dir}>{dir}</option>
                    ))}
                  </select>
                </div>

                {/* Owner Name & Phone */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('property.ownerName') || 'Owner Name'} *</label>
                    <input type="text" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={addListingForm.ownerName} onChange={e => setAddListingForm(prev => ({ ...prev, ownerName: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('property.ownerPhone') || 'Owner Phone'} *</label>
                    <input type="text" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={addListingForm.ownerPhone} onChange={e => setAddListingForm(prev => ({ ...prev, ownerPhone: e.target.value }))} />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.description') || 'Description'}</label>
                  <textarea rows={3} className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none resize-none"
                    value={addListingForm.description} onChange={e => setAddListingForm(prev => ({ ...prev, description: e.target.value }))} />
                </div>

                {addListingImageError && (
                  <p className="text-red-500 text-sm">{addListingImageError}</p>
                )}
              </form>
            </div>

            <div className="p-5 border-t border-gray-100 flex gap-3 flex-shrink-0">
              <button type="button" onClick={() => { setShowAddListingModal(false); setAddListingImageError('') }}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
                {t('actions.cancel') || 'Cancel'}
              </button>
              <button type="submit" form="add-listing-form" disabled={addListingSaving}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-60">
                {addListingSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {t('actions.save') || 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
