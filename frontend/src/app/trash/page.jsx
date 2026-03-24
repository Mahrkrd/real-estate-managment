'use client'

import { useAuthStore } from '../../lib/auth'
import { useLanguageStore } from '../../lib/data'

export default function TrashPage() {
  const { user } = useAuthStore()
  const { t } = useLanguageStore()

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold">{t('navigation.trash')}</h1>
      <p className="text-gray-600">{t('status.noItemsInTrash')}</p>
    </div>
  )
}
