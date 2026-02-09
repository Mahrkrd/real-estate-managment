'use client'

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
          {admins.map(admin => {
            const stats = adminStats[admin.id] || { listingsCount: 0, archivedCount: 0 }
            
            return (
              <div key={admin.id} className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden group">
                <div className="p-6">
                  {/* Admin Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-text mb-1">{admin.name}</h3>
                      <div className="flex items-center space-x-1 text-sm text-gray-600 mb-2">
                        <Mail size={14} />
                        <span>{admin.email}</span>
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
    </div>
  )
}
