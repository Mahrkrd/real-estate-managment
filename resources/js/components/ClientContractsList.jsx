import { useState, useEffect, useCallback } from 'react'
import { useLanguageStore } from '../lib/data'
import { useAuthStore } from '../lib/auth'
import { apiClient } from '../lib/api'
import { FileText, Loader2, Search, X } from 'lucide-react'

export default function ClientContractsList({ clientId }) {
  const { t } = useLanguageStore()
  const { user } = useAuthStore()
  const [contracts, setContracts] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const fetchContracts = useCallback(async () => {
    if (!clientId) return
    setLoading(true)
    try {
      const res = await apiClient.get('/contracts', { params: { client_id: clientId, per_page: 500, sort_by: 'id', sort_order: 'desc' } })
      const items = Array.isArray(res) ? res : (res?.data || [])
      setContracts(items)
    } catch { /* silent */ }
    finally { setLoading(false) }
  }, [clientId])

  useEffect(() => { fetchContracts() }, [fetchContracts])

  const filtered = contracts.filter(c => {
    const q = search.toLowerCase()
    return !q || (c.contract_number || '').toLowerCase().includes(q) || (c.buyer_name || '').toLowerCase().includes(q)
  })

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <FileText size={18} className="text-blue-600" />
          {t('navigation.contracts') || 'Contracts'}
        </h2>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder={t('actions.search') || 'Search…'}
            className="pl-8 pr-8 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <Loader2 size={28} className="animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <FileText size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">{t('contracts.noContracts') || 'No contracts found'}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(c => (
            <div key={c.id} className="flex items-center justify-between p-4 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all">
              <div>
                <p className="font-bold text-sm text-gray-900">{c.contract_number || `#${c.id}`}</p>
                <p className="text-xs text-gray-500 mt-0.5">{c.buyer_name || c.seller_name || '—'}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-700">{c.sale_price ? `$${Number(c.sale_price).toLocaleString()}` : '—'}</p>
                <p className="text-xs text-gray-400 mt-0.5">{c.contract_date || '—'}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
