"use client"
import React, { useEffect } from 'react'
import { Building2 } from 'lucide-react'
import { useContractStore, useClientStore, useLanguageStore } from '../lib/data'
import { useAuthStore } from '../lib/auth'
import { useSearchParams } from 'next/navigation'
import FinancialReceiptA5 from './FinancialReceiptA5'

export default function ClientContractsA4({ clientId }) {
  const client = useClientStore(s => s.getClientByPhone(clientId))
  const contracts = useContractStore(s => s.contracts.filter(c => String(c.clientId) === String(clientId)))
  const searchParams = useSearchParams()
  const { language, tForLang } = useLanguageStore()
  const { user } = useAuthStore()

  const getBrandedData = (data) => {
    if (!data || !user) return data;
    return {
      ...data,
      companyName: data.companyName || user.office_name,
      companyLogo: data.companyLogo || data.office_logo || user.office_logo,
      companyPhone1: data.companyPhone1 || user.phone_1,
      companyPhone2: data.companyPhone2 || user.phone_2,
      companyManager: data.companyManager || user.manager_name,
      companyAddress: data.companyAddress || user.address,
      companySubtitle: data.companySubtitle || tForLang(language, 'rentContract.subtitle') || tForLang(language, 'contracts.subtitle')
    };
  }

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      if (searchParams && searchParams.get && searchParams.get('autoprint') === '1') {
        setTimeout(() => {
          if (window && window.print) window.print()
        }, 250)
      }
    } catch (e) {
      // ignore in SSR or unsupported env
    }
  }, [searchParams])

  if (!client) return <div className="p-6">Client not found.</div>

  const handlePrint = () => window.print()

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold">Contract Archive — ئەرشیڤی گرێبەس</h1>
          <div className="text-sm text-gray-600">{client.name || client.phone} • {contracts.length} contracts</div>
        </div>
        <div>
          <button onClick={handlePrint} className="px-3 py-2 bg-emerald-600 text-white rounded">Print / Save PDF</button>
        </div>
      </div>

      <div>
        {contracts.length === 0 && (
          <div className="bg-white rounded-2xl shadow p-6 text-center text-gray-600">No contracts found for this client.</div>
        )}

        {contracts.map((ct) => {
          if (ct.type === 'financial_receipt') {
            return (
              <div key={ct.id} className="contract-preview bg-white mx-auto shadow-lg overflow-hidden relative mb-6 rounded-lg text-black" style={{ width: '210mm', minHeight: '148mm', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FinancialReceiptA5 contract={ct} />
              </div>
            )
          }
          return (
            <div key={ct.id} className="contract-preview bg-white mx-auto shadow-lg overflow-hidden relative mb-6 p-6" style={{ width: '210mm', height: '297mm' }}>
              {/* Header - Premium 3-Column Letterhead Design */}
              <div className="bg-white text-black border-b-2 border-black -mx-6 -mt-6 mb-4 px-6 pt-4 pb-2" dir={language === 'en' ? 'ltr' : 'rtl'}>
                <div className="flex items-center justify-between gap-4">
                  {/* Right Side - Office Info (RTL) */}
                  <div className="flex-1 text-right space-y-0.5">
                    <div className="pt-2"></div>
                    <div className="text-[20pt] font-black text-blue-900 leading-none py-1">
                      مكتب {getBrandedData(ct).companyName || 'ابو یوسف'}
                    </div>
                    <div className="text-[10pt] font-bold text-gray-700 leading-tight">
                      {getBrandedData(ct).companySubtitle || 'بو کرین و فروتنا ئەرد و خانیا و شقە'}
                    </div>
                    <div className="text-[10pt] font-bold text-gray-800 pt-0.5">
                      ڕێڤەبەریا : <span className="text-blue-900 font-bold">{getBrandedData(ct).companyManager || 'ناڤێ رێڤەبەری'}</span>
                    </div>
                  </div>

                  {/* Center - Logo Section */}
                  <div className="flex-shrink-0 px-4">
                    <div className="w-[28mm] h-[28mm] border-2 border-gray-300 flex flex-col items-center justify-center bg-white rounded-lg shadow-sm overflow-hidden">
                      {getBrandedData(ct).companyLogo ? (
                        <img src={getBrandedData(ct).companyLogo} alt="Logo" className="w-full h-full object-contain" crossOrigin="anonymous" />
                      ) : (
                        <Building2 className="w-12 h-12 text-gray-300" />
                      )}
                    </div>
                  </div>

                  {/* Left Side - Contact Info & Contract No (RTL) */}
                  <div className="flex-1 text-left space-y-1 ps-4">
                    <div className="text-[11.5pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                      {getBrandedData(ct).companyPhone1 || '0750 000 0000'}
                    </div>
                    <div className="text-[11.5pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                      {getBrandedData(ct).companyPhone2 || '0751 000 0000'}
                    </div>
                    <div className="text-[9.5pt] font-bold text-gray-700 pt-1">
                      {getBrandedData(ct).companyAddress || 'دەهوك - ناڤ و نیشان'}
                    </div>
                    <div className="text-[11.5pt] font-black text-blue-900/80 uppercase">
                      ژ. {ct.contractNumber || ct.id}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <table className="w-full text-left table-auto border-collapse" style={{ borderCollapse: 'collapse' }}>
                  <thead>
                    <tr className="bg-amber-50">
                      <th className="p-2 border">Property</th>
                      <th className="p-2 border">Type</th>
                      <th className="p-2 border">Price</th>
                      <th className="p-2 border">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-2 border">{ct.propertyTitle || ct.propertyId || '—'}</td>
                      <td className="p-2 border">{ct.type || ct.contractType || (ct.salePrice ? 'Sale' : 'Rent')}</td>
                      <td className="p-2 border">{ct.salePrice != null ? `$${Number(ct.salePrice).toLocaleString()}` : '—'}</td>
                      <td className="p-2 border">{ct.contractDate ? new Date(ct.contractDate).toLocaleDateString() : (ct.createdAt ? new Date(ct.createdAt).toLocaleDateString() : '')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-6 text-sm">
                <div className="mb-2">Notes: {ct.notes || '—'}</div>
              </div>

              <div className="signatures-section absolute bottom-6 left-6 right-6 flex justify-between text-center">
                <div>
                  <div className="border-t pt-2 mt-4 px-6 text-sm">Seller Signature<br /><br />{ct.sellerSignatureName || ct.sellerName}</div>
                </div>
                <div>
                  <div className="border-t pt-2 mt-4 px-6 text-sm">Buyer Signature<br /><br />{ct.buyerSignatureName || ct.buyerName}</div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
