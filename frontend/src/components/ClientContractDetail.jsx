"use client"
import React, { useRef } from 'react'
import { useContractStore, useClientStore } from '../lib/data'

export default function ClientContractDetail({ clientId, contractId }) {
  const contract = useContractStore(s => s.getContractById(parseInt(contractId, 10)))
  const client = useClientStore(s => s.getClientByPhone(clientId))
  const ref = useRef(null)

  if (!contract) return <div className="p-6">Contract not found.</div>

  const handleDownloadPDF = async () => {
    try {
      const html2canvas = (await import('html2canvas')).default
      const { jsPDF } = await import('jspdf')
      const canvas = await html2canvas(ref.current, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
      const imgData = canvas.toDataURL('image/jpeg', 0.95)
      const pdf = new jsPDF('p', 'mm', 'a4')
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297)
      const filename = `Contract_${contract.contractNumber || contract.id}_${contract.buyerName || 'buyer'}.pdf`
      pdf.save(filename)
    } catch (e) {
      console.error(e)
      alert('Failed to generate PDF')
    }
  }

  const handlePrint = async () => {
    try {
      const html2canvas = (await import('html2canvas')).default
      const canvas = await html2canvas(ref.current, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
      const imgData = canvas.toDataURL('image/png')
      const w = window.open('', '_blank')
      w.document.write(`<img src="${imgData}" style="width:210mm;height:297mm;object-fit:cover;"/>`)
      w.document.close()
      setTimeout(() => { w.print(); w.close() }, 500)
    } catch (e) {
      console.error(e)
      alert('Failed to print')
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold">Contract #{contract.contractNumber || contract.id}</h1>
          <div className="text-sm text-gray-600">Client: {client?.name || clientId} — {contract.buyerPhone || ''}</div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleDownloadPDF} className="px-3 py-2 bg-emerald-600 text-white rounded">Download PDF</button>
          <button onClick={handlePrint} className="px-3 py-2 bg-gray-200 rounded">Print</button>
        </div>
      </div>

      <div ref={ref} className="bg-white rounded shadow p-6 contract-preview" style={{ width: '210mm', height: '297mm' }}>
        <div className="mb-4">
          <div className="text-sm font-semibold">Company: {contract.companyName || ''}</div>
          <div className="text-lg font-bold">Contract #{contract.contractNumber || contract.id}</div>
          <div className="text-sm text-gray-600">Date: {contract.contractDate ? new Date(contract.contractDate).toLocaleDateString() : ''}</div>
        </div>

        <div className="mb-3">
          <div className="text-sm">Seller: <strong>{contract.sellerName || ''}</strong></div>
          <div className="text-sm">Buyer: <strong>{contract.buyerName || ''}</strong> — {contract.buyerPhone || ''}</div>
        </div>

        <table className="w-full border-collapse" style={{ borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th className="border p-2">Property</th>
              <th className="border p-2">Type</th>
              <th className="border p-2">Price</th>
              <th className="border p-2">Date</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border p-2">{contract.propertyTitle || contract.propertyId || '—'}</td>
              <td className="border p-2">{contract.type || contract.contractType || (contract.salePrice ? 'Sale' : 'Rent')}</td>
              <td className="border p-2">{contract.salePrice != null ? `$${Number(contract.salePrice).toLocaleString()}` : '—'}</td>
              <td className="border p-2">{contract.contractDate ? new Date(contract.contractDate).toLocaleDateString() : ''}</td>
            </tr>
          </tbody>
        </table>

        <div className="mt-4 text-sm">Notes: {contract.notes || '—'}</div>

        <div className="signatures-section mt-12 flex justify-between text-center">
          <div className="w-1/2">
            <div className="border-t pt-2">Seller Signature</div>
          </div>
          <div className="w-1/2">
            <div className="border-t pt-2">Buyer Signature</div>
          </div>
        </div>
      </div>
    </div>
  )
}
