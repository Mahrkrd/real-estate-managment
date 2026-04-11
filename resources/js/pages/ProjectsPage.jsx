import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { useProjectStore, useLanguageStore } from '../lib/data'
import { apiClient } from '../lib/api'
import InfiniteScrollSentinel from '../components/InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'
import {
  Building2,
  Plus,
  MapPin,
  Users,
  ChevronRight,
  X,
  Upload,
  Save,
  Loader2,
  Search,
  Home,
} from 'lucide-react'

export default function ProjectsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user, can } = useAuthStore()
  const { t, dir } = useLanguageStore()
  const isRtl = dir === 'rtl'
  const { createProject, deleteProject } = useProjectStore()

  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [selectedImages, setSelectedImages] = useState([])
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    city: '',
    lat: '',
    lng: '',
    status: 'active',
  })
  const itemsPerPage = 12

  // Server-side paginated state
  const [allProjects, setAllProjects] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [isFetching, setIsFetching] = useState(false)
  const [totalProjects, setTotalProjects] = useState(0)
  const [initialLoading, setInitialLoading] = useState(true)

  const fetchProjectsPage = useCallback(async (pageNum = 1) => {
    if (!user || isFetching) return
    setIsFetching(true)
    try {
      const result = await useProjectStore.getState().fetchPaginatedProjects({
        page: pageNum,
        per_page: itemsPerPage,
        search: search || undefined,
      })
      const newData = result.data || []
      setAllProjects(prev => pageNum === 1 ? newData : [...prev, ...newData])
      setTotalProjects(result.total || 0)
      setCurrentPage(pageNum)
      setHasMore(pageNum < (result.lastPage || 1) && newData.length > 0)
      setInitialLoading(false)
    } catch (err) {
      console.error('Failed to fetch projects:', err)
      setInitialLoading(false)
    } finally {
      setIsFetching(false)
    }
  }, [user, search, isFetching])

  // Reset when search changes
  useEffect(() => {
    setAllProjects([])
    setCurrentPage(1)
    setHasMore(true)
    setTotalProjects(0)
    setInitialLoading(true)
  }, [search])

  useEffect(() => {
    if (user) fetchProjectsPage(1)
  }, [user, search]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchMore = useCallback(() => {
    if (!isFetching && hasMore) {
      fetchProjectsPage(currentPage + 1)
    }
  }, [isFetching, hasMore, currentPage, fetchProjectsPage])

  const { sentinelRef } = useInfiniteScroll({ fetchMore, hasMore, isLoading: isFetching })

  useEffect(() => {
    // Handle redirect from map with coordinates
    const lat = searchParams.get('lat')
    const lng = searchParams.get('lng')
    if (lat && lng) {
      setFormData(prev => ({
        ...prev,
        lat,
        lng,
      }))
      setShowCreateModal(true)
    }
  }, [searchParams])

  const canCreate = user?.role === 'admin'

  const filteredProjects = allProjects

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return
    const file = files[0]
    const reader = new FileReader()
    reader.onload = (ev) => {
      setSelectedImages([{ id: Date.now(), url: ev.target.result, file }])
    }
    reader.readAsDataURL(file)
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) return
    setSaving(true)
    try {
      let imageUrls = []
      if (selectedImages.length > 0) {
        imageUrls = await Promise.all(
          selectedImages.map(img =>
            img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url)
          )
        )
      }
      const newProject = await createProject({
        ...formData,
        lat: formData.lat ? parseFloat(formData.lat) : null,
        lng: formData.lng ? parseFloat(formData.lng) : null,
        images: imageUrls,
      })
      setShowCreateModal(false)
      resetForm()
      // Prepend new project to local list
      if (newProject?.id) {
        setAllProjects(prev => [newProject, ...prev])
        setTotalProjects(prev => prev + 1)
      }
    } catch (err) {
      alert((t('errors.failedSave') || 'Failed to save') + ': ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const resetForm = () => {
    setFormData({ name: '', description: '', city: '', lat: '', lng: '', status: 'active' })
    setSelectedImages([])
  }

  const handleDelete = async (id, e) => {
    e.stopPropagation()
    if (!confirm(t('projects.confirmDelete') || 'Delete this project?')) return
    try {
      await deleteProject(id)
      setAllProjects(prev => prev.filter(p => p.id !== id))
      setTotalProjects(prev => Math.max(0, prev - 1))
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div className="h-full flex flex-col gap-4 overflow-hidden">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-5 flex-shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/10 border border-primary/20 rounded-xl">
              <Building2 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-text">
                {t('projects.title') || 'Residential Projects'}
              </h1>
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
                {totalProjects} {t('projects.projects') || 'projects'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative hidden sm:block">
              <Search size={16} className={`absolute ${isRtl ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-gray-400`} />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={t('actions.search') || 'Search...'}
                className={`${isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'} py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none w-48`}
              />
            </div>
            {canCreate && (
              <button
                onClick={() => navigate('/map?mode=create-project')}
                className="flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors text-sm font-medium shadow-lg shadow-primary/20"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">{t('projects.create') || 'New Project'}</span>
              </button>
            )}
          </div>
        </div>
        {/* Mobile search */}
        <div className="mt-3 sm:hidden relative">
          <Search size={16} className={`absolute ${isRtl ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-gray-400`} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t('actions.search') || 'Search...'}
            className={`w-full ${isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'} py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none`}
          />
        </div>
      </div>

      {/* Projects Grid */}
      <div className="flex-1 overflow-y-auto">
        {initialLoading ? (
          <div className="flex items-center justify-center h-48">
            <Loader2 size={32} className="animate-spin text-primary" />
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center bg-white rounded-2xl shadow-lg">
            <Building2 size={40} className="text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">
              {search ? (t('actions.noResults') || 'No results found') : (t('projects.noProjects') || 'No projects yet')}
            </p>
            {canCreate && !search && (
              <button
                onClick={() => navigate('/map?mode=create-project')}
                className="mt-3 flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-700 transition-colors"
              >
                <Plus size={14} /> {t('projects.create') || 'Create First Project'}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredProjects.map(project => (
              <div
                key={project.id}
                onClick={() => navigate(`/projects/${project.id}`)}
                className="bg-white rounded-2xl shadow-lg overflow-hidden cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all duration-200 group"
              >
                {/* Project Image */}
                <div className="relative h-44 bg-gradient-to-br from-primary/10 to-blue-100 overflow-hidden">
                  {project.images && project.images.length > 0 ? (
                    <img
                      src={project.images[0]}
                      alt={project.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Building2 size={48} className="text-primary/30" />
                    </div>
                  )}
                  {/* Status badge */}
                  <div className="absolute top-3 start-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      project.status === 'completed'
                        ? 'bg-green-500 text-white'
                        : 'bg-blue-500 text-white'
                    }`}>
                      {project.status === 'completed'
                        ? (t('projects.completed') || 'Completed')
                        : (t('projects.active') || 'Active')}
                    </span>
                  </div>
                  {/* Image count */}
                  {project.images && project.images.length > 1 && (
                    <div className="absolute top-3 end-3 bg-black/50 text-white text-xs px-2 py-0.5 rounded-full">
                      +{project.images.length - 1}
                    </div>
                  )}
                  {/* Delete button for owners */}
                  {(user?.role !== 'super_admin' && project.addedBy === user?.id) && (
                    <button
                      onClick={(e) => handleDelete(project.id, e)}
                      className="absolute bottom-3 end-3 p-1.5 bg-red-500 hover:bg-red-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Project Info */}
                <div className="p-4">
                  <h3 className="font-bold text-text text-base mb-1 truncate">{project.name}</h3>

                  {project.developerName && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-2">
                      <Users size={12} className="text-primary flex-shrink-0" />
                      <span className="truncate">{project.developerName}</span>
                    </div>
                  )}

                  {project.city && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-3">
                      <MapPin size={12} className="text-red-400 flex-shrink-0" />
                      <span className="truncate">{project.city}{project.country && `, ${project.country}`}</span>
                    </div>
                  )}

                  {project.description && (
                    <p className="text-xs text-gray-500 line-clamp-2 mb-3">{project.description}</p>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Home size={12} className="text-primary" />
                      <span className="font-semibold text-text">{project.listingsCount}</span>
                      <span>{t('projects.listings') || 'listings'}</span>
                    </div>
                    <div className="flex items-center gap-1 text-primary text-xs font-semibold">
                      {t('actions.view') || 'View'}
                      <ChevronRight size={14} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <InfiniteScrollSentinel
          sentinelRef={sentinelRef}
          isLoading={isFetching}
          hasMore={hasMore}
          total={totalProjects}
          loadedCount={allProjects.length}
        />
      </div>

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-text">
                  {t('projects.create') || 'New Residential Project'}
                </h2>
                <button onClick={() => { setShowCreateModal(false); resetForm() }} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                {/* Project Name */}
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    {t('projects.name') || 'Project Name'} *
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                    placeholder={t('projects.name')}
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                {/* City */}
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.city') || 'City'}</label>
                  <input
                    type="text"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                    placeholder={t('projects.city')}
                    value={formData.city}
                    onChange={e => setFormData({ ...formData, city: e.target.value })}
                  />
                </div>

                {/* Location — auto-filled from map */}
                {formData.lat && formData.lng && (
                  <div className="flex items-center gap-2 px-3 py-2 bg-indigo-50 border border-indigo-200 rounded-xl text-sm text-indigo-700">
                    <MapPin size={14} className="flex-shrink-0" />
                    <span className="font-mono text-xs">{parseFloat(formData.lat).toFixed(5)}, {parseFloat(formData.lng).toFixed(5)}</span>
                  </div>
                )}

                {/* Status */}
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.status') || 'Status'}</label>
                  <select
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option value="active">{t('projects.active') || 'Active'}</option>
                    <option value="completed">{t('projects.completed') || 'Completed'}</option>
                  </select>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.description') || 'Description'}</label>
                  <textarea
                    rows={3}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none resize-none"
                    placeholder={t('projects.descriptionPlaceholder') || 'Project description...'}
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                {/* Images */}
                <div>
                  <label className="block text-sm font-medium text-text mb-2">{t('property.image') || 'Profile Image'} <span className="text-xs text-gray-400">(max 1)</span></label>
                  <input type="file" accept="image/*" className="hidden" id="project-img-upload"
                    onChange={handleImageSelect} />
                  <label htmlFor="project-img-upload" className="flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors">
                    <Upload size={18} className="text-gray-400" />
                    <span className="text-sm text-gray-500">{t('forms.selectImages') || 'Select Images'}</span>
                  </label>
                  {selectedImages.length > 0 && (
                    <div className="mt-2 grid grid-cols-4 gap-2">
                      {selectedImages.map(img => (
                        <div key={img.id} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 group">
                          <img src={img.url} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setSelectedImages(prev => prev.filter(i => i.id !== img.id))}
                            className="absolute top-1 right-1 p-0.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Buttons */}
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => { setShowCreateModal(false); resetForm() }}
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
    </div>
  )
}
