"use client"
import React, { useRef } from 'react'
import { useContractStore, useClientStore, useLanguageStore } from '../lib/data'
import FinancialReceiptA5 from './FinancialReceiptA5'

export default function ClientContractDetail({ clientId, contractId }) {
  const contract = useContractStore(s => s.getContractById(parseInt(contractId, 10)))
  const client = useClientStore(s => s.getClientByPhone(clientId))
  const { t, language, tForLang } = useLanguageStore()
  const ref = useRef(null)

  if (!contract) return <div className="p-6">Contract not found.</div>

  const isReceipt = contract.type === 'financial_receipt'

  const handleDownloadPDF = async () => {
    try {
      const html2canvas = (await import('html2canvas')).default
      const { jsPDF } = await import('jspdf')
      const canvas = await html2canvas(ref.current, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
      const imgData = canvas.toDataURL('image/jpeg', 0.95)

      const pdf = isReceipt ? new jsPDF('l', 'mm', 'a5') : new jsPDF('p', 'mm', 'a4')
      if (isReceipt) {
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 148)
      } else {
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297)
      }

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

      if (isReceipt) {
        w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Contract #${contract.contractNumber || contract.id}</title><style>*{margin:0;padding:0;box-sizing:border-box}@page{size:A4 portrait;margin:0}html,body{width:100%;height:100%;margin:0;padding:0;overflow:hidden}body{display:flex;justify-content:center;align-items:flex-start;background:white}img{width:100vw;max-width:210mm;height:auto;max-height:148mm;object-fit:contain;margin:0 auto;display:block}</style></head><body><img src="${imgData}" onload="setTimeout(function(){window.print();window.close()},300)" /></body></html>`)
      } else {
        w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Contract #${contract.contractNumber || contract.id}</title><style>*{margin:0;padding:0;box-sizing:border-box}@page{size:A4;margin:0}html,body{width:210mm;height:297mm;overflow:hidden}body{display:flex;justify-content:center;align-items:center;padding:1px}img{width:calc(210mm - 2px);height:calc(297mm - 2px);object-fit:fill}</style></head><body><img src="${imgData}" /></body></html>`)
      }

      w.document.close()
      if (!isReceipt) {
        setTimeout(() => { w.print(); w.close() }, 500)
      }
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
          <div className="text-sm text-gray-600">{t('navigation.clients')}: {client?.name || clientId} — {contract.buyerPhone || ''}</div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleDownloadPDF} className="px-3 py-2 bg-emerald-600 text-white rounded">Download PDF</button>
          <button onClick={handlePrint} className="px-3 py-2 bg-gray-200 rounded">Print</button>
        </div>
      </div>

      <div className="overflow-x-auto bg-gray-200 p-4 mt-6 rounded-lg">
        <div ref={ref} className="mx-auto bg-white shadow-lg w-fit">
          {isReceipt ? (
            <FinancialReceiptA5 contract={contract} />
          ) : (
            <div className="bg-white" style={{ width: '210mm', minHeight: '297mm', boxSizing: 'border-box' }}>
              {/* Header - Premium 3-Column Letterhead Design */}
              <div className="bg-white text-black border-b-2 border-black mb-6 px-10 pt-8 pb-4" dir={language === 'en' ? 'ltr' : 'rtl'}>
                <div className="flex items-center justify-between gap-6">
                  {/* Right Side - Contact Info (Now Right in RTL) */}
                  <div className="flex-1 text-right space-y-1">
                    <div className="text-[13pt] font-black tracking-widest font-mono text-gray-900 leading-tight">
                      {contract.companyPhone1 || '075# ### ####'}
                    </div>
                    <div className="text-[13pt] font-black tracking-widest font-mono text-gray-900 leading-tight">
                      {contract.companyPhone2 || '075# ### ####'}
                    </div>
                    <div className="text-[11pt] font-bold text-gray-700 pt-2">
                      {contract.companyAddress || 'دەهوك - قەسارا'}
                    </div>
                    <div className="text-[11pt] font-black text-blue-900/80 uppercase mt-1">
                      Ref: {contract.contractNumber || contract.id}
                    </div>
                  </div>

                  {/* Center - Logo Section */}
                  <div className="flex-shrink-0 px-4">
                    <div className="w-[30mm] h-[30mm] border border-gray-200 flex flex-col items-center justify-center bg-gray-50/50 rounded-sm shadow-inner overflow-hidden">
                      {contract.companyLogo ? (
                        <img src={contract.companyLogo} alt="Logo" className="w-full h-full object-contain" crossOrigin="anonymous" />
                      ) : (
                        <span className="text-[9pt] text-gray-400 font-bold uppercase tracking-[0.4em]">Logo</span>
                      )}
                    </div>
                  </div>

                  {/* Left Side - Branding (Now Left in RTL) */}
                  <div className="flex-1 text-left space-y-1">
                    <div className="text-[20pt] font-black text-blue-900 leading-none py-1">
                      {contract.companyName || 'ناڤئ مەکتەبئ'}
                    </div>
                    <div className="text-[11pt] font-bold text-gray-700 leading-tight">
                      بو کرین و فروتنا ئەرد و خانیا و شقە
                    </div>
                    <div className="text-[11pt] font-bold text-gray-800 pt-1">
                      {t('contracts.template.manager')} : <span className="text-blue-900 font-black">{contract.companyManager || 'ناڤئ رئڤەبەری'}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-10 pb-10">
                <div className="mb-6 flex justify-between items-center border-b border-gray-100 pb-4">
                  <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight">{t('contracts.title')}</h2>
                  <div className="text-lg font-bold text-blue-900">{contract.contractDate ? new Date(contract.contractDate).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}</div>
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

              <div className="mt-4 text-sm" dir={language === 'en' ? 'ltr' : 'rtl'}>
                <span className="font-bold">{t('contracts.template.noteLabel')}</span> {contract.notes || '—'}
              </div>

              <div className="signatures-section mt-12 flex justify-between text-center" dir={language === 'en' ? 'ltr' : 'rtl'}>
                <div className="w-1/2">
                  <div className="border-t border-black pt-2 mx-8">{t('contracts.template.sellerSig')}<br /><br />{contract.sellerSignatureName || contract.sellerName}</div>
                </div>
                <div className="w-1/2">
                  <div className="border-t border-black pt-2 mx-8">{t('contracts.template.buyerSig')}<br /><br />{contract.buyerSignatureName || contract.buyerName}</div>
                </div>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  )
}
