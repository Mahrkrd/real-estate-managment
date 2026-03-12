"use client"
import React, { useEffect } from 'react'
import { Building2 } from 'lucide-react'
import { useContractStore, useClientStore } from '../lib/data'
import { useSearchParams } from 'next/navigation'
import FinancialReceiptA5 from './FinancialReceiptA5'

export default function ClientContractsA4({ clientId }) {
  const client = useClientStore(s => s.getClientByPhone(clientId))
  const contracts = useContractStore(s => s.contracts.filter(c => String(c.clientId) === String(clientId)))
  const searchParams = useSearchParams()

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
              <div key={ct.id} className="contract-preview bg-white mx-auto shadow-lg overflow-hidden relative mb-6 rounded-lg text-black bg-white" style={{ width: '210mm', minHeight: '148mm', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FinancialReceiptA5 contract={ct} />
              </div>
            )
          }
          return (
            <div key={ct.id} className="contract-preview bg-white mx-auto shadow-lg overflow-hidden relative mb-6 p-6" style={{ width: '210mm', height: '297mm' }}>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="text-sm font-bold">{ct.companyName || 'Company'}</div>
                  <div className="text-lg font-bold">Contract #{ct.contractNumber || ct.id}</div>
                  <div className="text-sm text-gray-600">{ct.contractDate ? new Date(ct.contractDate).toLocaleDateString() : ''}</div>
                </div>
                <div className="text-right">
                  <div className="mb-2 h-16 w-16 float-right flex items-center justify-center rounded-md border border-gray-200">
                    {(ct.companyLogo || client.office_logo || client.logo) ? (
                      <img
                        src={ct.companyLogo || client.office_logo || client.logo}
                        alt="Company Logo"
                        crossOrigin="anonymous"
                        className="h-full w-full object-contain rounded-md"
                      />
                    ) : (
                      <Building2 className="text-gray-400 w-8 h-8" />
                    )}
                  </div>
                  <div className="text-sm">Buyer: <strong>{ct.buyerName || '-'}</strong></div>
                  <div className="text-sm">Phone: <strong>{ct.buyerPhone || '-'}</strong></div>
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
