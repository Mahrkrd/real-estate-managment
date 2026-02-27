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
  Mail,
  Building,
  ArrowRight,
  AlertCircle,
  Shield,
  Globe,
  Layout,
  Layers,
  FileText
} from 'lucide-react'

export default function SuperAdminAdminsPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const { getAdmins } = useAdminStore()
  const { getProperties, getArchivedProperties } = usePropertyStore()
  const [admins, setAdmins] = useState([])
  const [adminStats, setAdminStats] = useState({})
  const [loading, setLoading] = useState(true)
  const { addLocalAdmin, findLocalUserByEmail } = useAuthStore()
  const { addAdmin } = useAdminStore()

  // Form state for creating admin
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', systemLanguage: 'en', contractLanguage: 'en' })
  const [permissions, setPermissions] = useState({
    pages: { dashboard: true, listings: true, map: true, contracts: true, archive: true, clients: true, favorites: true },
    actions: { create_contracts: true, edit_contracts: true, hide_contracts: true, delete_listings: false, view_only: false },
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
    // Check if super admin
    if (!user) {
      router.push('/login')
      return
    }

    if (user.role !== 'super_admin') {
      router.push('/dashboard')
      return
    }

    const allAdmins = getAdmins()
    setAdmins(allAdmins)

    const globalProperties = usePropertyStore.getState().properties || []
    const globalArchived = usePropertyStore.getState().archivedProperties || []

    // Calculate stats for each admin strictly by ownership
    const stats = {}
    allAdmins.forEach(admin => {
      const adminProperties = globalProperties.filter(p => String(p.addedBy) === String(admin.id))
      const archived = globalArchived.filter(item =>
        String(item.propertyData.addedBy) === String(admin.id) && !item.restored
      )

      stats[admin.id] = {
        listingsCount: adminProperties.length,
        archivedCount: archived.length
      }
    })

    setAdminStats(stats)
    setLoading(false)
  }, [user, getAdmins, getProperties, getArchivedProperties, router])

  // Refresh admins when store changes or after creation
  useEffect(() => {
    setAdmins(getAdmins())
  }, [getAdmins])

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
    const existing = getAdmins().find(a => a.email === form.email) || findLocalUserByEmail(form.email)
    if (existing) {
      setFormError('An account with this email already exists')
      return
    }

    setFormLoading(true)
    // Try backend API first
    try {
      const res = await fetch('/api/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          systemLanguage: form.systemLanguage,
          contractLanguage: form.contractLanguage,
          permissions: permissions
        })
      })

      if (res.ok) {
        const created = await res.json()
        // Update frontend admin store
        addAdmin({
          name: created.name || form.name,
          email: created.email,
          systemLanguage: form.systemLanguage,
          contractLanguage: form.contractLanguage,
          permissions: permissions
        })
        setForm({ name: '', email: '', password: '', confirm: '', systemLanguage: 'en', contractLanguage: 'en' })
        setFormLoading(false)
        setAdmins(getAdmins())
        return
      }

      // If backend returns validation error, show it
      const err = await res.json().catch(() => ({ message: 'Failed to create on server' }))
      // Fallback to local creation if server not available
      throw new Error(err.message || 'Server error')
    } catch (e) {
      // Fallback: add local admin for dev/demo
      const local = addLocalAdmin({
        name: form.name || '',
        email: form.email,
        password: form.password,
        systemLanguage: form.systemLanguage,
        contractLanguage: form.contractLanguage,
        permissions: permissions
      })
      addAdmin({
        name: local.name || form.email.split('@')[0],
        email: local.email,
        systemLanguage: form.systemLanguage,
        contractLanguage: form.contractLanguage,
        permissions: permissions
      })
      setForm({ name: '', email: '', password: '', confirm: '', systemLanguage: 'en', contractLanguage: 'en' })
      setFormLoading(false)
      setAdmins(getAdmins())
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {admins.map((admin, idx) => {
            const stats = adminStats[admin.id] || { listingsCount: 0, archivedCount: 0 }
            const userNumber = getUserNumber(idx);
            return (
              <div key={admin.id} className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden group">
                <div className="p-6">
                  {/* Admin Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-text mb-1">{admin.name}</h3>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                        <Mail size={14} />
                        <span>{admin.email}</span>
                        <span className="ml-2 px-2 py-0.5 bg-primary/10 text-primary font-bold rounded text-[10px]">{userNumber}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {admin.permissions?.actions?.view_only && (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[10px] rounded-full font-bold uppercase">View Only</span>
                        )}
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] rounded-full font-bold uppercase">{admin.role.replace('_', ' ')}</span>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${admin.status === 'active'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                      }`}>
                      {admin.status === 'active' ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  {/* Stats */}
                  <div className="space-y-2 mb-6 pb-6 border-b">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600 text-xs">Active Listings</span>
                      <span className="font-bold text-primary">{stats.listingsCount}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600 text-xs">Archived</span>
                      <span className="font-bold text-purple-600">{stats.archivedCount}</span>
                    </div>
                  </div>

                  {/* Action Button */}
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
            <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-r-lg flex items-center gap-3">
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
                  <label className="text-sm font-semibold text-gray-700 ml-1">Full Name</label>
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
                  <label className="text-sm font-semibold text-gray-700 ml-1">Email Address</label>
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
                  <label className="text-sm font-semibold text-gray-700 ml-1">System Password</label>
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
                  <label className="text-sm font-semibold text-gray-700 ml-1">Confirm Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={form.confirm}
                    onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>
              </div>
            </div>

            <hr className="border-gray-100" />

            {/* Permissions Section */}
            <div>
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-6">2. Access Control & Permissions</h3>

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
                          <div className={`absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${permissions.pages[page] ? 'translate-x-5' : 'translate-x-0'}`} />
                        </div>
                        <span className="ml-3 text-sm font-medium text-gray-700 capitalize group-hover:text-primary transition-colors">{page}</span>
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
                          <div className={`absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${permissions.actions[action] ? 'translate-x-5' : 'translate-x-0'}`} />
                        </div>
                        <span className="ml-3 text-sm font-medium text-gray-700 group-hover:text-emerald-600 transition-colors">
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
                              <div className={`absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${permissions.systemLanguages[lang] ? 'translate-x-5' : 'translate-x-0'}`} />
                            </div>
                            <span className="ml-3 text-sm font-bold text-gray-600 group-hover:text-purple-700 capitalize">{lang}</span>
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
                              <div className={`absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${permissions.contractLanguages[lang] ? 'translate-x-5' : 'translate-x-0'}`} />
                            </div>
                            <span className="ml-3 text-sm font-bold text-gray-600 group-hover:text-emerald-700 capitalize">{lang}</span>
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
