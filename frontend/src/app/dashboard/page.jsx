'use client'

import { useAuthStore } from '../../lib/auth'
import DashboardView from '../../components/DashboardView'

export default function DashboardPage() {
  const { user } = useAuthStore()

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <DashboardView user={user} />
    </div>
  )
}
