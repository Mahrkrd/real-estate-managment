import { useEffect, useState, useCallback, useRef } from 'react'
import { useAuthStore } from '../lib/auth'
import { useAdminStore } from '../lib/data'
import { useLanguageStore } from '../lib/data'
import InfiniteScrollSentinel from '../components/InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'
import {
  Users,
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Save,
  Mail,
  Calendar,
  Building,
  Shield,
  UserCheck
} from 'lucide-react'

export default function AdminsPage() {
  const { user } = useAuthStore()
  const { getAdmins, addAdmin, updateAdmin, deleteAdmin, fetchPaginatedAdmins } = useAdminStore()
  const { t, dir } = useLanguageStore()
  const isRtl = dir === 'rtl'
  const [admins, setAdmins] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingAdmin, setEditingAdmin] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12
  const [hasMoreAdmins, setHasMoreAdmins] = useState(true)
  const [isFetchingAdmins, setIsFetchingAdmins] = useState(false)
  const [totalAdmins, setTotalAdmins] = useState(0)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'admin'
  })

  // Redirect if not super admin
  useEffect(() => {
    if (user && user.role !== 'super_admin') {
      window.location.href = '/dashboard'
    }
  }, [user])

  useEffect(() => {
    if (user?.role === 'super_admin') {
      fetchAdminsPage(1)
    }
  }, [user, searchTerm]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchAdminsPage = useCallback(async (pageNum = 1) => {
    if (!user || isFetchingAdmins) return
    setIsFetchingAdmins(true)
    try {
      const result = await fetchPaginatedAdmins({
        page: pageNum,
        per_page: itemsPerPage,
        search: searchTerm || undefined,
      })
      const data = result.data || []
      setAdmins(prev => pageNum === 1 ? data : [...prev, ...data])
      setTotalAdmins(result.total || 0)
      setCurrentPage(pageNum)
      const lastPage = result.lastPage || result.last_page || Math.ceil((result.total || 0) / itemsPerPage)
      setHasMoreAdmins(pageNum < lastPage && data.length > 0)
    } catch (err) {
      console.error('Failed to fetch admins:', err)
    } finally {
      setIsFetchingAdmins(false)
    }
  }, [user, searchTerm, isFetchingAdmins, fetchPaginatedAdmins])

  const fetchMoreAdmins = useCallback(() => {
    if (!isFetchingAdmins && hasMoreAdmins) {
      fetchAdminsPage(currentPage + 1)
    }
  }, [isFetchingAdmins, hasMoreAdmins, currentPage, fetchAdminsPage])

  const { sentinelRef: adminSentinelRef } = useInfiniteScroll({ fetchMore: fetchMoreAdmins, hasMore: hasMoreAdmins, isLoading: isFetchingAdmins })

  // Reset when search changes
  useEffect(() => {
    setAdmins([])
    setCurrentPage(1)
    setHasMoreAdmins(true)
    setTotalAdmins(0)
  }, [searchTerm])

  const handleSubmit = (e) => {
    e.preventDefault()

    if (editingAdmin) {
      updateAdmin(editingAdmin.id, formData)
    } else {
      addAdmin(formData)
    }

    // Refresh from server
    fetchAdminsPage(1)
    closeModal()
  }

  const openAddModal = () => {
    setFormData({ name: '', email: '', role: 'admin' })
    setEditingAdmin(null)
    setShowAddModal(true)
  }

  const openEditModal = (admin) => {
    setFormData({
      name: admin.name,
      email: admin.email,
      role: admin.role
    })
    setEditingAdmin(admin)
    setShowAddModal(true)
  }

  const closeModal = () => {
    setShowAddModal(false)
    setEditingAdmin(null)
    setFormData({ name: '', email: '', role: 'admin' })
  }

  const handleDeleteAdmin = (adminId) => {
    if (window.confirm(t('dialogs.confirmDeleteAdmin'))) {
      deleteAdmin(adminId)
      // Refresh from server
      fetchAdminsPage(1)
    }
  }


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div>
            <h1 className="text-2xl font-bold text-text mb-2">{t('admin.management')}</h1>
            <p className="text-gray-600">
              {t('admin.manageDescription')}
            </p>
          </div>
          <button
            onClick={openAddModal}
            className="flex items-center space-x-2 px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors"
          >
            <Plus size={16} />
            <span>{t('admin.addAdmin')}</span>
          </button>
        </div>

        {/* Search */}
        <div className="mt-6">
          <div className="relative max-w-md">
            <Search className={`absolute ${isRtl ? 'right-3' : 'left-3'} top-1/2 transform -translate-y-1/2 text-gray-400`} size={16} />
            <input
              type="text"
              placeholder={t('placeholders.searchAdmins')}
              className={`w-full ${isRtl ? 'pr-10 pl-4' : 'pl-10 pr-4'} py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-2xl bg-primary-100">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">{t('admin.totalAdmins')}</p>
              <p className="text-2xl font-bold text-text">{totalAdmins}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-2xl bg-green-100">
              <UserCheck className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">{t('admin.activeAdmins')}</p>
              <p className="text-2xl font-bold text-text">{admins.filter(a => a.role === 'admin').length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-2xl bg-accent-100">
              <Building className="h-6 w-6 text-accent" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">{t('admin.totalListings')}</p>
              <p className="text-2xl font-bold text-text">
                {admins.reduce((sum, admin) => sum + admin.totalListings, 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Admins Table */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-text">
            {t('admin.administrators')} ({totalAdmins})
          </h2>
        </div>


        {admins.length === 0 && !isFetchingAdmins ? (
          <div className="p-12 text-center">
            <Users className="mx-auto h-16 w-16 text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold text-text mb-2">
              {admins.length === 0 ? t('admin.noAdminsYet') : t('admin.noAdminsFound')}
            </h3>
            <p className="text-gray-600 mb-6">
              {admins.length === 0
                ? t('admin.addFirstAdmin')
                : t('admin.adjustSearch')
              }
            </p>
            <button
              onClick={openAddModal}
              className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors"
            >
              <Plus className="inline w-4 h-4 mr-2" />
              {t('admin.addAdmin')}
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('user.admin')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.role')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.listings')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.started')}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('contracts.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {admins.map((admin) => (
                      <tr key={admin.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10">
                              <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center">
                                <span className="text-white font-semibold text-sm">
                                  {admin.name.charAt(0)}
                                </span>
                              </div>
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-text">{admin.name}</div>
                              <div className="text-sm text-gray-500 flex items-center">
                                <Mail size={12} className="mr-1" />
                                {admin.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${admin.role === 'super_admin'
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-blue-100 text-blue-700'
                            }`}>
                            {admin.role === 'super_admin' ? t('user.superAdmin') : t('user.admin')}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center space-x-1">
                            <Building size={14} className="text-gray-400" />
                            <span className="text-sm text-text">{admin.totalListings}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center space-x-1">
                            <Calendar size={14} className="text-gray-400" />
                            <span className="text-sm text-gray-600">
                              {new Date(admin.dateJoined).toLocaleDateString()}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              onClick={() => openEditModal(admin)}
                              className="p-2 text-gray-500 hover:text-primary hover:bg-blue-50 rounded-lg transition-colors"
                            >
                              <Edit size={14} />
                            </button>
                            {admin.id !== user.id && (
                              <button
                                onClick={() => handleDeleteAdmin(admin.id)}
                                className="p-2 text-gray-500 hover:text-accent hover:bg-red-50 rounded-lg transition-colors"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* Infinite Scroll Sentinel */}
            <InfiniteScrollSentinel
              sentinelRef={adminSentinelRef}
              isLoading={isFetchingAdmins}
              hasMore={hasMoreAdmins}
              total={totalAdmins}
              loadedCount={admins.length}
            />
          </>
        )}
      </div>

      {/* Add/Edit Admin Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[99999] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-text">
                  {editingAdmin ? t('admin.editAdmin') : t('buttons.addNewAdmin')}
                </h2>
                <button
                  onClick={closeModal}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    {t('admin.fullName')} *
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder={t('placeholders.adminFullName')}
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    {t('admin.emailAddress')} *
                  </label>
                  <input
                    type="email"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder={t('placeholders.email')}
                  />
                </div>

                {/* Role */}
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('admin.role')}</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  >
                    <option value="admin">{t('user.admin')}</option>
                    <option value="super_admin">{t('user.superAdmin')}</option>
                  </select>
                </div>

                {/* Buttons */}
                <div className="flex space-x-4 pt-6 border-t">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    {t('actions.cancel')}
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors flex items-center justify-center space-x-2"
                  >
                    <Save size={16} />
                    <span>{editingAdmin ? t('buttons.editAdmin') : t('buttons.addAdmin')}</span>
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
