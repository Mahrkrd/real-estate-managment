'use client'
import React, { useEffect, useState } from 'react'
import { useClientStore } from '../lib/data'
import { Download, Printer, Users } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function ClientProfileDetail({ clientId }) {
  const getClientByPhone = useClientStore(s => s.getClientByPhone)
  const [client, setClient] = useState(null)
  const router = useRouter()

  useEffect(() => {
    if (!clientId) return
    const c = getClientByPhone(clientId)
    setClient(c)
  }, [clientId, getClientByPhone])

  if (!client) return <div className="p-6">Client not found.</div>

  const handleDownload = (pdfData, filename = 'contract.pdf') => {
    if (!pdfData) return
    const a = document.createElement('a')
    a.href = pdfData
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  const handlePrint = (pdfData) => {
    if (!pdfData) return
    const w = window.open('')
    if (!w) return
    w.document.write(`<iframe src="${pdfData}" frameborder="0" style="width:100%;height:100%;"></iframe>`)
    w.document.close()
    w.focus()
    setTimeout(() => { w.print() }, 500)
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-primary/10 rounded-lg flex items-center justify-center">
              <Users size={28} className="text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">{client.name || '—'}</h1>
              <div className="text-sm text-gray-600">{client.phone}</div>
              {client.address && <div className="text-sm text-gray-600 mt-1">{client.address}</div>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a href={`/clients/${client.id}/contracts`} className="px-3 py-2 bg-blue-600 text-white rounded inline-flex items-center gap-2">
              View Contracts
            </a>
            
            <button onClick={() => { alert('Download all not implemented') }} className="px-3 py-2 bg-green-600 text-white rounded inline-flex items-center gap-2">
              <Download size={16} /> Download All
            </button>
            <button onClick={() => { window.print() }} className="px-3 py-2 bg-gray-800 text-white rounded inline-flex items-center gap-2">
              <Printer size={16} /> Print
            </button>
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="bg-white rounded-2xl shadow p-6 mb-6">
        <h2 className="text-lg font-medium mb-2">Notes</h2>
        <div className="text-sm text-gray-700 min-h-[54px]">{client.notes || 'No notes.'}</div>
      </div>

      {/* Purchase / Contract List - styled like contract cards */}
      <div className="space-y-4">
        {(client.purchases || []).length === 0 ? (
          <div className="bg-white rounded-2xl shadow p-6 text-center text-gray-600">No purchases recorded.</div>
        ) : (
          client.purchases.map((p, idx) => (
            <div key={p.contractId || idx} className="bg-white rounded-2xl shadow p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-lg font-semibold">{p.propertyTitle || p.propertyId || 'Property'}</div>
                    <div className="text-sm text-gray-600 mt-1">Date: {p.date ? new Date(p.date).toLocaleDateString() : '—'}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-600">Final Price</div>
                    <div className="text-xl font-bold">{p.finalPrice != null ? p.finalPrice : '—'}</div>
                  </div>
                </div>
                {p.notes && <div className="mt-3 text-sm text-gray-700">{p.notes}</div>}
              </div>

              <div className="flex items-center gap-2">
                {p.contractPdf ? (
                  <>
                    <button onClick={() => handleDownload(p.contractPdf, `contract-${p.contractId || idx}.pdf`)} className="px-3 py-2 bg-primary text-white rounded inline-flex items-center gap-2">
                      <Download size={16} />
                    </button>
                    <button onClick={() => handlePrint(p.contractPdf)} className="px-3 py-2 bg-gray-800 text-white rounded inline-flex items-center gap-2">
                      <Printer size={16} />
                    </button>
                    <button onClick={() => router.push(`/contracts-archive?contract=${p.contractId}`)} className="px-3 py-2 text-blue-600 underline">View</button>
                  </>
                ) : (
                  <div className="text-sm text-gray-500">No contract</div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
      {/* Inline contract viewer removed — View redirects to contracts-archive */}
    </div>
  )
}
