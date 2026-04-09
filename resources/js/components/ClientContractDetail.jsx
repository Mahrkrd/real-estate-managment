import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguageStore } from '../lib/data'
import { apiClient } from '../lib/api'
import { ArrowLeft, FileText, Loader2 } from 'lucide-react'

export default function ClientContractDetail({ clientId, contractId }) {
  const navigate = useNavigate()
  const { t } = useLanguageStore()
  const [contract, setContract] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!contractId) return
    apiClient.get(`/contracts/${contractId}`)
      .then(res => setContract(res?.data || res))
      .catch(() => setContract(null))
      .finally(() => setLoading(false))
  }, [contractId])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    )
  }

  if (!contract) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3 text-gray-400">
        <FileText size={40} className="opacity-30" />
        <p>{t('errors.contractNotFound') || 'Contract not found'}</p>
        <button onClick={() => navigate(-1)} className="text-primary text-sm font-semibold hover:underline flex items-center gap-1">
          <ArrowLeft size={14} /> {t('actions.goBack') || 'Go Back'}
        </button>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-5">
        <ArrowLeft size={15} /> {t('actions.goBack') || 'Back'}
      </button>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
            <FileText size={22} className="text-blue-600" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">{contract.contract_number || `${t('contracts.contract')} #${contract.id}`}</h1>
            <p className="text-sm text-gray-500">{contract.contract_date || '—'}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><span className="text-gray-400 block text-xs mb-1">{t('contracts.buyerName') || 'Buyer'}</span><span className="font-semibold">{contract.buyer_name || '—'}</span></div>
          <div><span className="text-gray-400 block text-xs mb-1">{t('contracts.sellerName') || 'Seller'}</span><span className="font-semibold">{contract.seller_name || '—'}</span></div>
          <div><span className="text-gray-400 block text-xs mb-1">{t('contracts.salePrice') || 'Price'}</span><span className="font-semibold">{contract.sale_price ? `$${Number(contract.sale_price).toLocaleString()}` : '—'}</span></div>
          <div><span className="text-gray-400 block text-xs mb-1">{t('property.type') || 'Type'}</span><span className="font-semibold capitalize">{contract.type || contract.contract_type || '—'}</span></div>
        </div>
      </div>
    </div>
  )
}
