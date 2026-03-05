'use client'

import { useAuthStore } from '../../lib/auth'

export default function TrashPage() {
  const { user } = useAuthStore()

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold">Trash</h1>
      <p className="text-gray-600">No items in trash.</p>
    </div>
  )
}
