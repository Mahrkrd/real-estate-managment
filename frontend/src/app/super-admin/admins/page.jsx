'use client'
// Helper to generate user number like ژ. 2026-001
function getUserNumber(index) {
  // 2026 is the current year, can be dynamic if needed
  const year = 2026;
  const num = String(index + 1).padStart(3, '0');
  return `ژ. ${year}-${num}`;
}

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '../../../lib/auth'
import { useAdminStore, usePropertyStore } from '../../../lib/data'
import {
  Users,
  AlertTriangle,
  AlertCircle,
  PauseCircle,
  Mail,
  Clock,
  Timer,
  PlayCircle,
  ArrowUpCircle,
  ArrowRight,
  Layout,
  Shield,
  Globe,
  FileText
} from 'lucide-react'
import Pagination from '../../../components/Pagination'

export default function SuperAdminAdminsPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const { fetchAdmins, admins: storeAdmins, getAdmins, addAdmin, suspendAdmin, activateAdmin, upgradeAdmin } = useAdminStore()
  const { fetchProperties, properties: storeProperties, getProperties, getArchivedProperties } = usePropertyStore()
  const [admins, setAdmins] = useState([])
  const [adminStats, setAdminStats] = useState({})
  const [loading, setLoading] = useState(true)

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 9

  // Form state for creating admin
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
    systemLanguage: 'en',
    contractLanguage: 'badini',
    accountPlan: 'yearly',
    office_name: '',
    phone_1: '',
    phone_2: '',
    manager_name: '',
    address: '',
    office_logo: ''
  })
  const [logoPreview, setLogoPreview] = useState('')
  const [isUploadingLogo, setIsUploadingLogo] = useState(false)
  const [permissions, setPermissions] = useState({
    pages: { dashboard: true, listings: true, map: true, contracts: true, archive: true, clients: true, favorites: true },
    actions: { create_listings: true, edit_listings: true, delete_listings: false, create_contracts: true, edit_contracts: true, delete_contracts: true, restore_listings: true, view_only: false },
    systemLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true },
    contractLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true }
  })
  const [formError, setFormError] = useState(null)
  const [formLoading, setFormLoading] = useState(false)

  const togglePermission = (category, key) => {
    setPermissions(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: !prev[category][key]
      }
    }))
  }

  useEffect(() => {
    if (user && user.role === 'super_admin') {
      fetchAdmins()
      fetchProperties()
    }
  }, [user, fetchAdmins, fetchProperties])

  useEffect(() => {
    // Check if super admin
    if (!user) {
      router.push('/login')
      return
    }

    if (user.role !== 'super_admin') {
      router.push('/dashboard')
      return
    }

    // Process data when store changes
    if (storeAdmins.length > 0 || !loading) {
      const allAdmins = getAdmins()
      // Sort: super_admin first, then regular admins
      const sortedAdmins = allAdmins.sort((a, b) => {
        if (a.role === 'super_admin' && b.role !== 'super_admin') return -1
        if (a.role !== 'super_admin' && b.role === 'super_admin') return 1
        return 0
      })
      setAdmins(sortedAdmins)

      const globalProperties = storeProperties || []
      const globalArchived = getArchivedProperties() || []

      // Calculate stats for each admin strictly by ownership
      const stats = {}
      sortedAdmins.forEach(admin => {
        const adminProperties = globalProperties.filter(p => String(p.addedBy) === String(admin.id))
        const archived = globalArchived.filter(item =>
          item.propertyData && String(item.propertyData.addedBy) === String(admin.id) && !item.restored
        )

        stats[admin.id] = {
          listingsCount: adminProperties.length,
          archivedCount: archived.length
        }
      })

      setAdminStats(stats)
      setLoading(false)
    }
  }, [user, storeAdmins, storeProperties, getAdmins, getProperties, getArchivedProperties, router])

  const paginatedAdmins = admins.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  const handleCreateAdmin = async (e) => {
    e.preventDefault()
    setFormError(null)

    if (!form.email || !form.password || !form.confirm) {
      setFormError('Email and password are required')
      return
    }
    if (form.password !== form.confirm) {
      setFormError('Passwords do not match')
      return
    }

    // Check uniqueness in frontend store
    const existing = getAdmins().find(a => a.email === form.email)
    if (existing) {
      setFormError('An account with this email already exists')
      return
    }

    setFormLoading(true)
    try {
      await addAdmin({
        name: form.name,
        email: form.email,
        password: form.password,
        system_language: form.systemLanguage,
        contract_language: form.contractLanguage,
        account_plan: form.accountPlan,
        permissions: permissions,
        office_name: form.office_name,
        phone_1: form.phone_1,
        phone_2: form.phone_2,
        manager_name: form.manager_name,
        address: form.address,
        office_logo: form.office_logo
      })

      setForm({
        name: '',
        email: '',
        password: '',
        confirm: '',
        systemLanguage: 'en',
        contractLanguage: 'badini',
        accountPlan: 'yearly',
        office_name: '',
        phone_1: '',
        phone_2: '',
        manager_name: '',
        address: '',
        office_logo: ''
      })
      setLogoPreview('')
      setFormLoading(false)
      // Note: useAdminStore already updates its state, so setAdmins(getAdmins()) will work via useEffect
    } catch (e) {
      setFormError(e.message || 'Failed to create admin')
      setFormLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-primary/10 rounded-xl">
              <Users size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-text">Admin Management</h1>
              <p className="text-gray-600">View and monitor all admin accounts</p>
            </div>
          </div>
          <button
            onClick={() => document.getElementById('create-form').scrollIntoView({ behavior: 'smooth' })}
            className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition-colors"
          >
            + Create New Admin
          </button>
        </div>
      </div>

      {/* Admins Grid */}
      {admins.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
          <AlertCircle size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold text-text mb-2">No Admins Found</h3>
          <p className="text-gray-600">There are no admin accounts in the system.</p>
        </div>
      ) : (
        <>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
            {paginatedAdmins.map((admin, idx) => {
              const stats = adminStats[admin.id] || { listingsCount: 0, archivedCount: 0 }
              const userNumber = getUserNumber(idx + (currentPage - 1) * itemsPerPage);
              const daysLeft = admin.days_remaining != null ? Number(admin.days_remaining) : null
              const isExpired = !!admin.is_expired
              const isSuspended = !!admin.is_suspended || admin.status === 'suspended'
              const isWarning = daysLeft !== null && daysLeft <= 30 && daysLeft > 0
              const planLabel = admin.account_plan === 'trial' ? '10-Day Trial' : '1-Year Plan'

              return (
                <div key={admin.id} className={`bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden group ${isExpired ? 'ring-2 ring-red-300' : isSuspended ? 'ring-2 ring-orange-300' : isWarning ? 'ring-2 ring-yellow-300' : ''}`}>
                  {/* Expiry / Warning Banner */}
                  {isExpired && !isSuspended && (
                    <div className="bg-red-500 text-white text-xs font-bold px-4 py-2 flex items-center gap-2">
                      <AlertCircle size={14} />
                      Plan Expired — Account Inactive
                    </div>
                  )}
                  {isSuspended && (
                    <div className="bg-orange-500 text-white text-xs font-bold px-4 py-2 flex items-center gap-2">
                      <PauseCircle size={14} />
                      Account Suspended
                    </div>
                  )}
                  {isWarning && !isExpired && !isSuspended && (
                    <div className="bg-yellow-400 text-yellow-900 text-xs font-bold px-4 py-2 flex items-center gap-2">
                      <AlertTriangle size={14} />
                      {daysLeft} days remaining — Contact admin for renewal
                    </div>
                  )}

                  <div className="p-6">
                    {/* Admin Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex gap-4">
                        {admin.office_logo ? (
                          <div className="w-12 h-12 rounded-xl overflow-hidden border border-gray-100 flex-shrink-0">
                            <img src={admin.office_logo} alt="Office Logo" className="w-full h-full object-contain" />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
                            <Building size={20} className="text-gray-400" />
                          </div>
                        )}
                        <div>
                          <h3 className="text-lg font-bold text-text mb-1">{admin.name}</h3>
                          {admin.office_name && (
                            <p className="text-sm font-semibold text-primary mb-1 flex items-center gap-1">
                              <Building size={14} />
                              {admin.office_name}
                            </p>
                          )}
                          <div className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                            <Mail size={14} />
                            <span>{admin.email}</span>
                            <span className="ms-2 px-2 py-0.5 bg-primary/10 text-primary font-bold rounded text-[10px]">{userNumber}</span>
                          </div>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${isSuspended ? 'bg-orange-100 text-orange-700' :
                        isExpired ? 'bg-red-100 text-red-700' :
                          admin.status === 'active' ? 'bg-green-100 text-green-700' :
                            'bg-gray-100 text-gray-600'
                        }`}>
                        {isSuspended ? 'Suspended' : isExpired ? 'Expired' : admin.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    {/* Plan Info */}
                    {admin.role !== 'super_admin' && (
                      <div className="bg-gray-50 rounded-xl p-3 mb-4 space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-500 flex items-center gap-1"><Clock size={12} /> Plan Started</span>
                          <span className="font-semibold text-gray-700">{admin.plan_started_at ? new Date(admin.plan_started_at).toLocaleDateString() : '—'}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-500 flex items-center gap-1"><Timer size={12} /> Expires</span>
                          <span className={`font-semibold ${isExpired ? 'text-red-600' : isWarning ? 'text-yellow-600' : 'text-gray-700'}`}>
                            {admin.plan_expires_at ? new Date(admin.plan_expires_at).toLocaleDateString() : '—'}
                          </span>
                        </div>
                        {daysLeft !== null && !isExpired && (
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-gray-500">Days Left</span>
                            <span className={`font-bold ${daysLeft <= 30 ? 'text-yellow-600' : 'text-green-600'}`}>{daysLeft} days</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Stats */}
                    <div className="space-y-2 mb-4 pb-4 border-b">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600 text-xs">Active Listings</span>
                        <span className="font-bold text-primary">{stats.listingsCount}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600 text-xs">Archived</span>
                        <span className="font-bold text-purple-600">{stats.archivedCount}</span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    {admin.role !== 'super_admin' && (
                      <div className="flex gap-2 mb-3">
                        {/* Suspend / Activate */}
                        {!isSuspended && !isExpired && (
                          <button
                            onClick={async () => {
                              if (confirm(`Suspend ${admin.name}'s account? They won't be able to log in.`)) {
                                await suspendAdmin(admin.id)
                                fetchAdmins()
                              }
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-orange-50 text-orange-600 rounded-lg hover:bg-orange-100 transition-colors"
                          >
                            <PauseCircle size={14} />
                            Suspend
                          </button>
                        )}
                        {(isSuspended || isExpired) && (
                          <button
                            onClick={async () => {
                              await activateAdmin(admin.id)
                              fetchAdmins()
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors"
                          >
                            <PlayCircle size={14} />
                            Activate
                          </button>
                        )}
                        {/* Upgrade / Renew */}
                        {(admin.account_plan === 'trial' || isExpired || daysLeft !== null && daysLeft <= 30) && (
                          <button
                            onClick={async () => {
                              const label = admin.account_plan === 'trial' ? 'Upgrade to 1-Year Plan' : 'Renew for 1 Year'
                              if (confirm(`${label} for ${admin.name}?`)) {
                                await upgradeAdmin(admin.id)
                                fetchAdmins()
                              }
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                          >
                            <ArrowUpCircle size={14} />
                            {admin.account_plan === 'trial' ? 'Upgrade' : 'Renew'}
                          </button>
                        )}
                      </div>
                    )}

                    {/* View Profile */}
                    <button
                      onClick={() => router.push(`/super-admin/admins/${admin.id}`)}
                      className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gray-50 text-primary font-semibold rounded-xl hover:bg-primary hover:text-white transition-all duration-300 border border-primary/20 group-hover:border-primary"
                    >
                      <span>View Profile Data</span>
                      <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Bottom Pagination */}
          <div className="mt-8">
            <Pagination
              currentPage={currentPage}
              totalItems={admins.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          </div>
        </>
      )}

      {/* Create Admin Form (Super Admin Only) */}
      <div id="create-form" className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-primary to-blue-700 p-6 text-white">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Users size={24} />
            Create New Admin Account
          </h2>
          <p className="text-blue-100 text-sm mt-1 opacity-90">Set identity and granular permissions for the new staff member</p>
        </div>

        <div className="p-8">
          {formError && (
            <div className="bg-red-50 border-is-4 border-ieed-500 p-4 mb-6 rounded-r-lg flex items-center gap-3">
              <AlertCircle className="text-red-500" size={20} />
              <div className="text-sm text-red-700 font-medium">{formError}</div>
            </div>
          )}

          <form onSubmit={handleCreateAdmin} className="space-y-8">
            {/* Identity Section */}
            <div>
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">1. Identity & Credentials</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1">Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Karwan Ahmed"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1">Email Address</label>
                  <input
                    type="email"
                    placeholder="admin@example.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1">System Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1">Confirm Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={form.confirm}
                    onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>

                {/* Account Plan Selector */}
                <div className="sm:col-span-2 space-y-2">
                  <label className="text-sm font-semibold text-gray-700 ms-1">Account Plan</label>
                  <div className="grid grid-cols-2 gap-4">
                    <div
                      onClick={() => setForm(f => ({ ...f, accountPlan: 'trial' }))}
                      className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 cursor-pointer transition-colors ${form.accountPlan === 'trial'
                        ? 'border-purple-500 bg-purple-50 shadow-md'
                        : 'border-gray-200 bg-gray-50 hover:border-purple-300'
                        }`}
                    >
                      <Timer size={28} className={form.accountPlan === 'trial' ? 'text-purple-600' : 'text-gray-400'} />
                      <span className={`text-sm font-bold ${form.accountPlan === 'trial' ? 'text-purple-700' : 'text-gray-600'}`}>10-Day Trial</span>
                      <span className="text-[10px] text-gray-500 text-center">Test account for new offices. Auto-expires after 10 days.</span>
                    </div>
                    <div
                      onClick={() => setForm(f => ({ ...f, accountPlan: 'yearly' }))}
                      className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 cursor-pointer transition-colors ${form.accountPlan === 'yearly'
                        ? 'border-teal-500 bg-teal-50 shadow-md'
                        : 'border-gray-200 bg-gray-50 hover:border-teal-300'
                        }`}
                    >
                      <Clock size={28} className={form.accountPlan === 'yearly' ? 'text-teal-600' : 'text-gray-400'} />
                      <span className={`text-sm font-bold ${form.accountPlan === 'yearly' ? 'text-teal-700' : 'text-gray-600'}`}>1-Year Plan</span>
                      <span className="text-[10px] text-gray-500 text-center">Full production account. Renewable annually.</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <hr className="border-gray-100" />

            {/* Office Details Section */}
            <div>
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">2. Office Information (Kurdish Context)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-sm font-semibold text-gray-700 ms-1 flex items-center gap-1">
                    <Building size={14} className="text-gray-400" /> ناڤێ نڤیسینگەهێ (Office Name)
                  </label>
                  <input
                    type="text"
                    placeholder="ناڤێ نڤیسینگەهێ"
                    value={form.office_name}
                    onChange={(e) => setForm({ ...form, office_name: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1 flex items-center gap-1">
                    <Phone size={14} className="text-gray-400" /> تەلەفۆن 1
                  </label>
                  <input
                    type="text"
                    placeholder="0751 744 7374"
                    value={form.phone_1}
                    onChange={(e) => setForm({ ...form, phone_1: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1 flex items-center gap-1">
                    <Phone size={14} className="text-gray-400" /> تەلەفۆن 2
                  </label>
                  <input
                    type="text"
                    placeholder="0750 429 5601"
                    value={form.phone_2}
                    onChange={(e) => setForm({ ...form, phone_2: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1 flex items-center gap-1">
                    <User size={14} className="text-gray-400" /> رێڤەبەر / نوێنەر (Manager Name)
                  </label>
                  <input
                    type="text"
                    placeholder="رێڤەبەر / نوێنەر"
                    value={form.manager_name}
                    onChange={(e) => setForm({ ...form, manager_name: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1 flex items-center gap-1">
                    <MapPin size={14} className="text-gray-400" /> ناڤونیشان (Address)
                  </label>
                  <input
                    type="text"
                    placeholder="دەهوك - قەسارا"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>

                {/* Logo Upload handling for New Admin */}
                <div className="sm:col-span-2 space-y-2 mt-2">
                  <label className="text-sm font-semibold text-gray-700 ms-1">لۆگۆی نڤیسینگەهێ (Office Logo)</label>
                  <div className="flex items-center gap-4 p-4 bg-gray-50 border border-dashed border-gray-300 rounded-2xl">
                    <div className="w-16 h-16 bg-white border border-gray-100 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0 relative group">
                      {logoPreview ? (
                        <img src={logoPreview} alt="Logo Preview" className="w-full h-full object-contain p-1" />
                      ) : (
                        <ImageIcon size={24} className="text-gray-300" />
                      )}
                      {logoPreview && (
                        <button
                          type="button"
                          onClick={() => { setLogoPreview(''); setForm({ ...form, office_logo: '' }) }}
                          className="absolute inset-0 bg-red-500/80 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-2">Upload logo for professional contracts</p>
                      <label className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors">
                        <Upload size={14} />
                        {isUploadingLogo ? 'Uploading...' : 'Select Logo'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files[0]
                            if (!file) return
                            setIsUploadingLogo(true)
                            try {
                              const url = await apiClient.uploadImage(file)
                              setLogoPreview(url)
                              setForm({ ...form, office_logo: url })
                            } catch (err) {
                              alert('Upload failed: ' + err.message)
                            } finally {
                              setIsUploadingLogo(false)
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <hr className="border-gray-100" />

            {/* Permissions Section */}
            <div>
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-6">3. Access Control & Permissions</h3>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Page Access */}
                <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                  <div className="flex items-center gap-2 mb-4 text-primary">
                    <Layout size={18} className="font-bold" />
                    <h4 className="font-bold">Page Access</h4>
                  </div>
                  <div className="space-y-3">
                    {Object.keys(permissions.pages).map(page => (
                      <label key={page} className="flex items-center group cursor-pointer">
                        <div className="relative">
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={permissions.pages[page]}
                            onChange={() => togglePermission('pages', page)}
                          />
                          <div className={`w-10 h-5 rounded-full transition-colors ${permissions.pages[page] ? 'bg-primary' : 'bg-gray-300'}`} />
                          <div className={`absolute start-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${permissions.pages[page] ? 'translate-x-5' : 'translate-x-0'}`} />
                        </div>
                        <span className="ms-3 text-sm font-medium text-gray-700 capitalize group-hover:text-primary transition-colors">{page}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                  <div className="flex items-center gap-2 mb-4 text-emerald-600">
                    <Shield size={18} />
                    <h4 className="font-bold">Action Permissions</h4>
                  </div>
                  <div className="space-y-3">
                    {Object.keys(permissions.actions).map(action => (
                      <label key={action} className="flex items-center group cursor-pointer">
                        <div className="relative">
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={permissions.actions[action]}
                            onChange={() => togglePermission('actions', action)}
                          />
                          <div className={`w-10 h-5 rounded-full transition-colors ${permissions.actions[action] ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                          <div className={`absolute start-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${permissions.actions[action] ? 'translate-x-5' : 'translate-x-0'}`} />
                        </div>
                        <span className="ms-3 text-sm font-medium text-gray-700 group-hover:text-emerald-600 transition-colors">
                          {action.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* System Language Settings */}
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3 mb-1 text-purple-600">
                    <div className="p-2 bg-purple-50 rounded-lg">
                      <Globe size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900">System Interface</h4>
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Which languages can the admin use for the dashboard?</p>
                    </div>
                  </div>

                  <div className="mt-6 space-y-6">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 mb-3 uppercase tracking-widest">Allowed Languages</label>
                      <div className="grid grid-cols-2 gap-3">
                        {Object.keys(permissions.systemLanguages).map(lang => (
                          <label key={lang} className="flex items-center p-3 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-purple-50 hover:border-purple-100 cursor-pointer transition-all group">
                            <div className="relative">
                              <input
                                type="checkbox"
                                className="sr-only"
                                checked={permissions.systemLanguages[lang]}
                                onChange={() => togglePermission('systemLanguages', lang)}
                              />
                              <div className={`w-10 h-5 rounded-full transition-colors ${permissions.systemLanguages[lang] ? 'bg-purple-500' : 'bg-gray-300'}`} />
                              <div className={`absolute start-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${permissions.systemLanguages[lang] ? 'translate-x-5' : 'translate-x-0'}`} />
                            </div>
                            <span className="ms-3 text-sm font-bold text-gray-600 group-hover:text-purple-700 capitalize">{lang}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-50">
                      <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-widest">Initial Default Language</label>
                      <select
                        value={form.systemLanguage}
                        onChange={(e) => setForm({ ...form, systemLanguage: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold text-gray-700 focus:ring-4 focus:ring-purple-500/10 focus:border-purple-500 outline-none transition-all"
                      >
                        {Object.keys(permissions.systemLanguages).filter(l => permissions.systemLanguages[l]).map(lang => (
                          <option key={lang} value={lang}>{lang.charAt(0).toUpperCase() + lang.slice(1)}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Contract Language Settings */}
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3 mb-1 text-emerald-600">
                    <div className="p-2 bg-emerald-50 rounded-lg">
                      <FileText size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900">Contract Papers</h4>
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Which languages can the admin use to print contracts?</p>
                    </div>
                  </div>

                  <div className="mt-6 space-y-6">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 mb-3 uppercase tracking-widest">Allowed Languages</label>
                      <div className="grid grid-cols-2 gap-3">
                        {Object.keys(permissions.contractLanguages).map(lang => (
                          <label key={lang} className="flex items-center p-3 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-emerald-50 hover:border-emerald-100 cursor-pointer transition-all group">
                            <div className="relative">
                              <input
                                type="checkbox"
                                className="sr-only"
                                checked={permissions.contractLanguages[lang]}
                                onChange={() => togglePermission('contractLanguages', lang)}
                              />
                              <div className={`w-10 h-5 rounded-full transition-colors ${permissions.contractLanguages[lang] ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                              <div className={`absolute start-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${permissions.contractLanguages[lang] ? 'translate-x-5' : 'translate-x-0'}`} />
                            </div>
                            <span className="ms-3 text-sm font-bold text-gray-600 group-hover:text-emerald-700 capitalize">{lang}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-50">
                      <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-widest">Initial Default Language</label>
                      <select
                        value={form.contractLanguage}
                        onChange={(e) => setForm({ ...form, contractLanguage: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold text-gray-700 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                      >
                        {Object.keys(permissions.contractLanguages).filter(l => permissions.contractLanguages[l]).map(lang => (
                          <option key={lang} value={lang}>{lang.charAt(0).toUpperCase() + lang.slice(1)}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-xs text-gray-500 mt-6 flex items-center gap-1 bg-gray-50 p-3 rounded-lg border border-gray-100">
                <Shield size={14} className="text-primary" />
                <span className="font-medium">Permissions are enforced across both UI and System data layers.</span>
              </p>
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="submit"
                disabled={formLoading}
                className="px-8 py-4 bg-primary text-white rounded-2xl font-bold shadow-lg shadow-primary/30 hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:translate-y-0"
              >
                {formLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Deploying Admin...
                  </div>
                ) : 'Create & Authorize Admin'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
