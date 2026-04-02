'use client'

import { useState, useEffect } from 'react'
import { useLanguageStore } from '../lib/data'
import { apiClient } from '../lib/api'
import { FileText, Loader2, Printer } from 'lucide-react'

export default function ClientContractsA4({ clientId }) {
  const { t } = useLanguageStore()
  const [contracts, setContracts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!clientId) return
    apiClient.get('/contracts', { params: { client_id: clientId, per_page: 500 } })
      .then(res => setContracts(Array.isArray(res) ? res : (res?.data || [])))
      .catch(() => setContracts([]))
      .finally(() => setLoading(false))
  }, [clientId])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5 print:hidden">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <FileText size={18} className="text-blue-600" />
          {t('navigation.contracts') || 'Contracts'} — A4
        </h2>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors"
        >
          <Printer size={15} /> {t('actions.print') || 'Print'}
        </button>
      </div>

      {contracts.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <FileText size={40} className="mx-auto mb-3 opacity-30" />
          <p>{t('contracts.noContracts') || 'No contracts found'}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {contracts.map(c => (
            <div key={c.id} className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm print:shadow-none print:border print:break-after-page">
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-base font-bold text-gray-900">{c.contract_number || `#${c.id}`}</h3>
                <span className="text-sm text-gray-500">{c.contract_date || '—'}</span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-gray-400 text-xs">{t('contracts.buyerName') || 'Buyer'}</span><p className="font-semibold mt-0.5">{c.buyer_name || '—'}</p></div>
                <div><span className="text-gray-400 text-xs">{t('contracts.sellerName') || 'Seller'}</span><p className="font-semibold mt-0.5">{c.seller_name || '—'}</p></div>
                <div><span className="text-gray-400 text-xs">{t('contracts.salePrice') || 'Price'}</span><p className="font-semibold mt-0.5">{c.sale_price ? `$${Number(c.sale_price).toLocaleString()}` : '—'}</p></div>
                <div><span className="text-gray-400 text-xs">{t('property.type') || 'Type'}</span><p className="font-semibold mt-0.5 capitalize">{c.type || c.contract_type || '—'}</p></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
