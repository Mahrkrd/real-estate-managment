'use client'

import { useAuthStore } from '../../../../lib/auth'
import DashboardView from '../../../../components/DashboardView'
import { useParams } from 'next/navigation'

export default function SingleAdminDashboardPage() {
  const { user } = useAuthStore()
  const params = useParams()
  const { adminId } = params

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <DashboardView 
        user={user} 
        targetAdminId={adminId} 
        isMonitoring={true}
      />
    </div>
  )
}
