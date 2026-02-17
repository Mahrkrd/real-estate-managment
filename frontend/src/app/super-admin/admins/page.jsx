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
  AlertCircle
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
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [formError, setFormError] = useState(null)
  const [formLoading, setFormLoading] = useState(false)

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

    // Calculate stats for each admin
    const stats = {}
    allAdmins.forEach(admin => {
      const adminProperties = getProperties(admin)
      const archived = getArchivedProperties(admin)
      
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
        body: JSON.stringify({ name: form.name, email: form.email, password: form.password })
      })

      if (res.ok) {
        const created = await res.json()
        // Update frontend admin store
        addAdmin({ name: created.name || form.name, email: created.email })
        setForm({ name: '', email: '', password: '', confirm: '' })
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
      const local = addLocalAdmin({ name: form.name || '', email: form.email, password: form.password })
      addAdmin({ name: local.name || form.email.split('@')[0], email: local.email })
      setForm({ name: '', email: '', password: '', confirm: '' })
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
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex items-center space-x-3 mb-2">
          <div className="p-3 bg-primary/10 rounded-xl">
            <Users size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-text">Admin Management</h1>
            <p className="text-gray-600">View and monitor all admin accounts</p>
          </div>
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
                        <span className="ml-2 px-2 py-0.5 bg-primary/10 text-primary font-bold rounded">{userNumber}</span>
                      </div>
                      {admin.office && (
                        <div className="flex items-center space-x-1 text-sm text-gray-600">
                          <Building size={14} />
                          <span>{admin.office}</span>
                        </div>
                      )}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      admin.status === 'active'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {admin.status === 'active' ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  {/* Stats */}
                  <div className="space-y-2 mb-6 pb-6 border-b">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Active Listings</span>
                      <span className="font-bold text-primary">{stats.listingsCount}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Archived</span>
                      <span className="font-bold text-purple-600">{stats.archivedCount}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Total</span>
                      <span className="font-bold text-gray-700">{stats.listingsCount + stats.archivedCount}</span>
                    </div>
                  </div>

                  {/* Join Date */}
                  <div className="flex justify-between items-center text-xs text-gray-500 mb-6">
                    <span>Joined</span>
                    <span>{new Date(admin.dateJoined).toLocaleDateString()}</span>
                  </div>

                  {/* Action Button */}
                  <button
                    onClick={() => router.push(`/super-admin/admins/${admin.id}`)}
                    className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-primary text-white rounded-xl hover:bg-primary-600 transition-colors group-hover:shadow-lg"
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
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h2 className="text-lg font-semibold mb-3">Create New Admin</h2>
        {formError && <div className="text-sm text-red-600 mb-2">{formError}</div>}
        <form onSubmit={handleCreateAdmin} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Admin Name (optional)"
            value={form.name}
            onChange={(e) => setForm({...form, name: e.target.value})}
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="email"
            placeholder="Admin Email"
            value={form.email}
            onChange={(e) => setForm({...form, email: e.target.value})}
            className="px-3 py-2 border rounded-lg"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({...form, password: e.target.value})}
            className="px-3 py-2 border rounded-lg"
            required
          />
          <input
            type="password"
            placeholder="Confirm Password"
            value={form.confirm}
            onChange={(e) => setForm({...form, confirm: e.target.value})}
            className="px-3 py-2 border rounded-lg"
            required
          />
          <div className="sm:col-span-2">
            <button type="submit" disabled={formLoading} className="px-4 py-2 bg-primary text-white rounded-lg">
              {formLoading ? 'Creating...' : 'Create Admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
