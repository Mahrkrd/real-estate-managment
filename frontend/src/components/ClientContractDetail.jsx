"use client"
import React, { useRef } from 'react'
import { useContractStore, useClientStore, useLanguageStore } from '../lib/data'
import { useAuthStore } from '../lib/auth'
import { Building2 } from 'lucide-react'
import FinancialReceiptA5 from './FinancialReceiptA5'
import ContractLogo from './ContractLogo'

export default function ClientContractDetail({ clientId, contractId }) {
  const contract = useContractStore(s => s.getContractById(parseInt(contractId, 10)))
  const client = useClientStore(s => s.getClientByPhone(clientId))
  const { t, language, tForLang } = useLanguageStore()
  const { user } = useAuthStore()
  const ref = useRef(null)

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

  const detectTextDirection = (text) => {
    if (!text || typeof text !== 'string') return 'ltr'
    const rtlRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
    return rtlRegex.test(text) ? 'rtl' : 'ltr'
  }

  const getTextAlign = (text) => {
    return detectTextDirection(text) === 'rtl' ? 'right' : 'left'
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '../../....'
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return '../../....'
    return `${d.getDate()} / ${d.getMonth() + 1} / ${d.getFullYear()}`
  }

  if (!contract) return <div className="p-6">{t('errors.contractNotFound')}</div>

  const isReceipt = contract.type === 'financial_receipt'
  const isRent = contract.type === 'rent' || contract.monthlyRent
  const contractLang = language

  // Helper function to wait for all images to load
  const waitForImagesToLoad = (element) => {
    return new Promise((resolve) => {
      const images = element.querySelectorAll('img')
      if (images.length === 0) {
        resolve()
        return
      }

      let loadedCount = 0
      const totalImages = images.length

      const checkComplete = () => {
        loadedCount++
        if (loadedCount === totalImages) {
          resolve()
        }
      }

      images.forEach((img) => {
        if (img.complete && img.naturalHeight !== 0) {
          checkComplete()
        } else {
          img.addEventListener('load', checkComplete)
          img.addEventListener('error', checkComplete) // Continue even if image fails
        }
      })

      // Timeout fallback after 5 seconds
      setTimeout(resolve, 5000)
    })
  }

  const handleDownloadPDF = async () => {
    try {
      if (!ref.current) {
        alert(t('errors.openContractFirst'))
        return
      }

      // Wait for all images to load before capturing
      await waitForImagesToLoad(ref.current)

      const html2canvas = (await import('html2canvas')).default
      const { jsPDF } = await import('jspdf')

      // Clone the element to avoid scroll/clipping issues
      const clone = ref.current.cloneNode(true)
      clone.style.position = 'fixed'
      clone.style.top = '0'
      clone.style.left = '0'
      clone.style.width = '210mm'
      clone.style.minHeight = isReceipt ? '148mm' : '297mm'
      clone.style.zIndex = '-9999'
      clone.style.overflow = 'visible'
      clone.style.transform = 'none'
      clone.style.transformOrigin = 'top left'
      clone.style.background = '#ffffff'
      document.body.appendChild(clone)

      // Wait for cloned images to load as well
      await waitForImagesToLoad(clone)

      const canvas = await html2canvas(clone, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        letterRendering: true,
        scrollY: 0,
        scrollX: 0,
        windowWidth: clone.scrollWidth,
        windowHeight: clone.scrollHeight,
        backgroundColor: '#ffffff',
      })

      document.body.removeChild(clone)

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
      console.error('PDF generation failed:', e)
      alert(t('errors.pdfFailed') + '\n\nError: ' + (e.message || e))
    }
  }

  const handlePrint = async () => {
    try {
      if (!ref.current) {
        alert(t('errors.openContractFirst'))
        return
      }

      // Open print window synchronously FIRST to avoid popup blocker
      const w = window.open('', '_blank')
      if (!w) {
        alert(t('errors.popupBlocked'))
        return
      }

      w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Preparing...</title></head><body style="display:flex;justify-content:center;align-items:center;height:100vh;font-family:sans-serif;font-size:18px;color:#666;">Preparing contract for print...</body></html>')
      w.document.close()

      // Wait for all images to load before capturing
      await waitForImagesToLoad(ref.current)

      const html2canvas = (await import('html2canvas')).default

      // Clone element to avoid scroll/clipping issues
      const clone = ref.current.cloneNode(true)
      clone.style.position = 'fixed'
      clone.style.top = '0'
      clone.style.left = '0'
      clone.style.width = '210mm'
      clone.style.minHeight = isReceipt ? '148mm' : '297mm'
      clone.style.zIndex = '-9999'
      clone.style.overflow = 'visible'
      clone.style.transform = 'none'
      clone.style.transformOrigin = 'top left'
      clone.style.background = '#ffffff'
      document.body.appendChild(clone)

      // Wait for cloned images to load as well
      await waitForImagesToLoad(clone)

      const canvas = await html2canvas(clone, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        letterRendering: true,
        scrollY: 0,
        scrollX: 0,
        windowWidth: clone.scrollWidth,
        windowHeight: clone.scrollHeight,
        backgroundColor: '#ffffff',
      })

      document.body.removeChild(clone)

      const imgData = canvas.toDataURL('image/png')

      w.document.open()
      if (isReceipt) {
        w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Contract #${contract.contractNumber || contract.id}</title><style>*{margin:0;padding:0;box-sizing:border-box}@page{size:A4 portrait;margin:0}html,body{width:100%;height:100%;margin:0;padding:0;overflow:hidden}body{display:flex;justify-content:center;align-items:flex-start;background:white}img{width:100vw;max-width:210mm;height:auto;max-height:148mm;object-fit:contain;margin:0 auto;display:block}</style></head><body><img src="${imgData}" onload="setTimeout(function(){window.print();},500)" /></body></html>`)
      } else {
        w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Contract #${contract.contractNumber || contract.id}</title><style>*{margin:0;padding:0;box-sizing:border-box}@page{size:A4;margin:0}html,body{width:210mm;height:297mm;overflow:hidden}body{display:flex;justify-content:center;align-items:center;padding:1px}img{width:calc(210mm - 2px);height:calc(297mm - 2px);object-fit:fill}</style></head><body><img src="${imgData}" onload="setTimeout(function(){window.print();},500)" /></body></html>`)
      }

      w.document.close()
      w.focus()
    } catch (e) {
      console.error('Print failed:', e)
      alert(t('errors.printFailed') + '\n\nError: ' + (e.message || e))
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold">{t('property.contract')} #{contract.contractNumber || contract.id}</h1>
          <div className="text-sm text-gray-600">{t('navigation.clients')}: {client?.name || clientId} — {contract.buyerPhone || ''}</div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleDownloadPDF} className="px-3 py-2 bg-emerald-600 text-white rounded">{t('actions.downloadPdf')}</button>
          <button onClick={handlePrint} className="px-3 py-2 bg-gray-200 rounded">{t('actions.print')}</button>
        </div>
      </div>

      <div className="overflow-x-auto bg-gray-100 p-6 mt-6">
        <div ref={ref} className="bg-white shadow-2xl relative shrink-0 flex flex-col items-center" style={{ width: '210mm', minHeight: '297mm' }}>
          {isReceipt ? (
            <FinancialReceiptA5 contract={contract} />
          ) : (
            <div className="contract-preview p-[15px]" style={{ position: 'relative', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '9.5pt', lineHeight: 1.45, color: '#0f172a', fontWeight: 600 }}>
              
              {/* Header - Premium 3-Column Letterhead Design */}
              <div className="bg-white text-black border-b-2 border-black" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                <div className="py-3 px-2">
                  <div className="flex items-center justify-between gap-4">
                    {/* Right Side - Office Info (RTL) */}
                    <div className="flex-1 text-right space-y-0.5">
                      <div className="pt-2"></div>
                      <div className="text-[20pt] font-black text-blue-900 leading-none py-1">
                        مكتب {getBrandedData(contract).companyName || 'ابو یوسف'}
                      </div>
                      <div className="text-[10pt] font-bold text-gray-700 leading-tight">
                        {getBrandedData(contract).companySubtitle || 'بو کرین و فروتنا ئەرد و خانیا و شقە'}
                      </div>
                      <div className="text-[10pt] font-bold text-gray-800 pt-0.5">
                        رێڤەبەریا : <span className="text-blue-900 font-bold">{getBrandedData(contract).companyManager || 'ناڤێ رێڤەبەری'}</span>
                      </div>
                    </div>

                    {/* Center - Logo Section */}
                    <div className="flex-shrink-0 px-4">
                      <ContractLogo logoUrl={getBrandedData(contract).companyLogo} className="w-[28mm] h-[28mm] border-2 border-gray-300 flex flex-col items-center justify-center bg-white rounded-lg shadow-sm overflow-hidden" />
                    </div>

                    {/* Left Side - Contact Info & Contract No (RTL) */}
                    <div className="flex-1 text-left space-y-1 ps-4">
                      <div className="text-[11.5pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                        {getBrandedData(contract).companyPhone1 || '0750 000 0000'}
                      </div>
                      <div className="text-[11.5pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                        {getBrandedData(contract).companyPhone2 || '0751 000 0000'}
                      </div>
                      <div className="text-[9.5pt] font-bold text-gray-700 pt-1">
                        {getBrandedData(contract).companyAddress || 'دەهوك - ناڤ و نیشان'}
                      </div>
                      <div className="text-[11.5pt] font-black text-blue-900/80 uppercase">
                        ژ. {contract.contractNumber || contract.id}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sub-Header: Date, Title, payment method */}
              <div className="py-2 border-b border-gray-200 mb-4" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                <div className="flex justify-between items-center px-2">
                  {/* Date */}
                  <div className="flex items-center gap-1 text-[10pt] font-bold">
                    <span>بەروار :</span>
                    <span className="text-blue-900 font-black">
                      {contract.contractDate ? new Date(contract.contractDate).toLocaleDateString('en-GB').replace(/\//g, ' / ') : '../../....'}
                    </span>
                  </div>

                  {/* Title in Center */}
                  <div className="text-[18pt] font-black text-black">{isRent ? 'هەڤبەستا کرێگریێ' : 'هەڤبەستا فروتنێ'}</div>

                  {/* Payment methods/Units */}
                  {isRent ? (
                    <div className="flex gap-4 text-[9.5pt] font-bold">
                      {['cash', 'bank', 'check'].map(m => (
                        <label key={m} className="flex items-center gap-1.5">
                          <input type="checkbox" checked={contract.paymentMethod === m} readOnly className="w-4 h-4 accent-black" />
                          <span className="capitalize">{m}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="flex gap-4 text-[9.5pt] font-bold">
                      <label className="flex items-center gap-1.5">
                        <input type="checkbox" checked={contract.unitType === 'donum'} readOnly className="w-4 h-4 accent-black" />
                        <span>دونەم</span>
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input type="checkbox" checked={contract.unitType === 'nolk'} readOnly className="w-4 h-4 accent-black" />
                        <span>نولک</span>
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input type="checkbox" checked={contract.unitType === 'meter' || !contract.unitType} readOnly className="w-4 h-4 accent-black" />
                        <span>مەتر</span>
                      </label>
                    </div>
                  )}
                </div>
              </div>

              {/* Main Content */}
              <div className="py-2 text-[9.5pt] leading-relaxed" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                {/* Parties Section */}
                <div className="space-y-4 mb-3 px-2">
                  <div className="flex items-center gap-4">
                    <div className="flex-[2] flex items-center gap-2">
                      <span className="font-black text-[11pt] whitespace-nowrap">{isRent ? tForLang(contractLang, 'rentContract.landlord') : 'فروشیار'} :</span>
                      <span className="flex-1 border-b-2 border-dotted border-gray-400 min-h-[22pt] px-2 text-blue-900 font-black text-[12pt]">
                        {contract.landlordName || contract.sellerName || '................................................'}
                      </span>
                    </div>
                    <div className="flex-1 flex items-center gap-2 justify-end">
                      <span className="font-bold text-[10pt]">تەلەفون :</span>
                      <span className="w-40 border-b-2 border-dotted border-gray-400 px-2 text-blue-900 font-black text-[11pt] text-center" dir="ltr">
                        {contract.landlordPhone || contract.sellerPhone || '..............'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex-[2] flex items-center gap-2">
                      <span className="font-black text-[11pt] whitespace-nowrap">{isRent ? tForLang(contractLang, 'rentContract.tenant') : 'بکر'} :</span>
                      <span className="flex-1 border-b-2 border-dotted border-gray-400 min-h-[22pt] px-2 text-blue-900 font-black text-[12pt]">
                        {contract.tenantName || contract.buyerName || '................................................'}
                      </span>
                    </div>
                    <div className="flex-1 flex items-center gap-2 justify-end">
                      <span className="font-bold text-[10pt]">تەلەفون :</span>
                      <span className="w-40 border-b-2 border-dotted border-gray-400 px-2 text-blue-900 font-black text-[11pt] text-center" dir="ltr">
                        {contract.tenantPhone || contract.buyerPhone || '..............'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-[10pt] text-gray-700 mb-4 leading-tight ps-2">
                  {tForLang(contractLang, 'contracts.template.agreementNotice')}
                </div>

                {/* Property Details Table */}
                <div className="mb-4">
                  <p className="text-[10pt] font-black mb-3 ps-2">
                    {tForLang(contractLang, 'contracts.template.propertyClause')}
                  </p>
                  <div className="mx-2">
                    <table className="w-full text-[10pt] text-center">
                      <thead>
                        <tr>
                          <th className="font-black">{tForLang(contractLang, 'contracts.template.propertyTable.type')}</th>
                          <th className="font-black">{tForLang(contractLang, 'contracts.template.propertyTable.houseNo')}</th>
                          <th className="font-black">{tForLang(contractLang, 'contracts.template.propertyTable.chain')}</th>
                          <th className="font-black">تاخ</th>
                          <th className="font-black">ژمارا پارچن</th>
                          <th className="font-black">{tForLang(contractLang, 'contracts.template.propertyTable.sectorNo')}</th>
                          <th className="font-black">{tForLang(contractLang, 'contracts.template.propertyTable.sectorName')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="text-blue-900 font-black">
                          <td>{contract.propertyType || '....'}</td>
                          <td dir="ltr">{contract.houseNumber || '....'}</td>
                          <td dir="ltr">{contract.chainNumber || '....'}</td>
                          <td>{contract.district || '....'}</td>
                          <td dir="ltr">{contract.parcelNumber || '....'}</td>
                          <td dir="ltr">{contract.sectorNumber || '....'}</td>
                          <td>{contract.sectorName || '....'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Rent Details or Sale Terms */}
                {isRent ? (
                  <>
                    {/* Rent Details Box */}
                    <div className="border border-gray-400 rounded p-2 mb-2 bg-blue-50/30">
                      <div className="grid grid-cols-3 gap-2 text-[9.5pt]">
                        <div className="flex items-center gap-1">
                          <span className="font-bold">{tForLang(contractLang, 'rentContract.monthlyRent')}:</span>
                          <span className="text-blue-900 font-bold">{contract.monthlyRent ? Number(contract.monthlyRent).toLocaleString() : '............'}</span>
                          <span className="text-[8pt] text-gray-600">{contract.rentCurrency === 'Dinar' ? tForLang(contractLang, 'contracts.dinar') : tForLang(contractLang, 'contracts.dollar')}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="font-bold">{tForLang(contractLang, 'rentContract.deposit')}:</span>
                          <span className="text-blue-900 font-bold">{contract.depositAmount ? Number(contract.depositAmount).toLocaleString() : '............'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="font-bold">{tForLang(contractLang, 'rentContract.duration')}:</span>
                          <span className="text-blue-900 font-bold">{contract.rentDurationMonths || '....'} {tForLang(contractLang, 'rentContract.months')}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="font-bold">{tForLang(contractLang, 'rentContract.startDate')}:</span>
                          <span className="text-blue-900 font-bold">{contract.rentStartDate ? formatDate(contract.rentStartDate) : '../../....'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="font-bold">{tForLang(contractLang, 'rentContract.endDate')}:</span>
                          <span className="text-blue-900 font-bold">{contract.rentEndDate ? formatDate(contract.rentEndDate) : '../../....'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="font-bold">{tForLang(contractLang, 'rentContract.paymentMethod')}:</span>
                          <span className="text-blue-900 font-bold capitalize">{contract.paymentMethod || 'cash'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Rent Terms */}
                    <div className="text-[9.5pt] leading-[1.6] space-y-1 mb-2">
                      <p>{tForLang(contractLang, 'rentContract.term2', { amount: contract.monthlyRent ? Number(contract.monthlyRent).toLocaleString() : '................', currency: contract.rentCurrency === 'Dinar' ? tForLang(contractLang, 'contracts.dinar') : tForLang(contractLang, 'contracts.dollar') })}</p>
                      <p>{tForLang(contractLang, 'rentContract.term3', { deposit: contract.depositAmount ? Number(contract.depositAmount).toLocaleString() : '................' })}</p>
                      <p>{tForLang(contractLang, 'rentContract.term4', { start: contract.rentStartDate ? formatDate(contract.rentStartDate) : '../../....', end: contract.rentEndDate ? formatDate(contract.rentEndDate) : '../../....' })}</p>
                      {contract.term1Details && <p>{tForLang(contractLang, 'rentContract.term5_special', { details: contract.term1Details })}</p>}
                      {contract.term2Utilities && <p>{tForLang(contractLang, 'rentContract.term6_utilities', { details: contract.term2Utilities })}</p>}
                      {contract.term3Maintenance && <p>{tForLang(contractLang, 'rentContract.term7_maintenance', { details: contract.term3Maintenance })}</p>}
                      {contract.term4Penalty && <p>{tForLang(contractLang, 'rentContract.term8_penalty', { details: contract.term4Penalty })}</p>}
                      {contract.term5Renewal && <p>{tForLang(contractLang, 'rentContract.term9_renewal', { details: contract.term5Renewal })}</p>}
                    </div>

                    {/* Notice */}
                    <div className="text-[9.5pt] mb-1 p-1 pb-2 bg-gray-50 border border-gray-300 rounded flex justify-center flex-col">
                      <div className="flex gap-1 -mt-2">
                        <span className="font-bold text-black">{tForLang(contractLang, 'contracts.template.noteLabel')}</span>
                        <span className="text-gray-700">{tForLang(contractLang, 'rentContract.validityNote')}</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Sale Contract Terms - 9 Terms */}
                    <div className="text-[9.5pt] leading-[1.6] space-y-1 mb-3">
                      <p>{tForLang(contractLang, 'contracts.template.term2', { price: contract.term2Details || '................................', deposit: contract.term2Currency || '..................' })}</p>
                      <p className="pe-4">{tForLang(contractLang, 'contracts.template.term2Part2')}</p>
                      <p>{tForLang(contractLang, 'contracts.template.term3', { penalty: contract.term3Penalty || '..................' })}</p>
                      <p>{tForLang(contractLang, 'contracts.template.term4', { penalty: contract.guarantor || '..............................' })}</p>
                      <p>{tForLang(contractLang, 'contracts.template.term5', { person: contract.term5Details || '................................' })}</p>
                      <p>{tForLang(contractLang, 'contracts.template.term6')}</p>
                      <p>{tForLang(contractLang, 'contracts.template.term7', { percent: contract.commissionPercent || '........', name: contract.brokerName || '.....................' })}</p>
                      <p>{tForLang(contractLang, 'contracts.template.term8', { date: contract.vacateDate ? formatDate(contract.vacateDate) : '......../......../20........' })}</p>
                      <p>{tForLang(contractLang, 'contracts.template.term9', { rent: contract.witnessDetails || '..................' })}</p>
                    </div>

                    {/* Important Notice */}
                    <div className="text-[9.5pt] mb-1 p-1 pb-2 bg-gray-50 border border-gray-300 rounded flex justify-center flex-col">
                      <div className="flex gap-1 -mt-2">
                        <span className="font-bold text-black">{tForLang(contractLang, 'contracts.template.noteLabel')}</span>
                        <span className="text-gray-700">{tForLang(contractLang, 'contracts.template.validityNote')}</span>
                      </div>
                    </div>
                  </>
                )}

                {/* Notes */}
                {contract.notes && (
                  <div className="text-[9.5pt] mb-2 p-2.5 pt-1 bg-gray-50 border border-gray-300 rounded">
                    <div className="-mt-2">
                      <div className="font-bold text-black mb-1">{tForLang(contractLang, 'contracts.template.noteLabel')}</div>
                      <pre className="text-red-600 font-sans text-[9.5pt] whitespace-pre-wrap break-words leading-[1.5em] min-h-[4em] block" dir={detectTextDirection(contract.notes)} style={{ textAlign: getTextAlign(contract.notes) }}>{contract.notes}</pre>
                    </div>
                  </div>
                )}

                {/* Signatures */}
                <div className="contract-signatures">
                <table className="w-full mt-4 text-[9.5pt] border-collapse table-fixed" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                  <tbody>
                    <tr>
                      <td className="w-1/4 text-center align-top px-2 break-words">
                        <p className="font-bold mb-1">{isRent ? tForLang(contractLang, 'rentContract.landlordSig') : tForLang(contractLang, 'contracts.sellerSig')}</p>
                        <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words text-center" dir={detectTextDirection(contract.landlordSignatureName || contract.sellerSignatureName)} style={{ textAlign: 'center' }}>{contract.landlordSignatureName || contract.sellerSignatureName || ''}</p>
                      </td>
                      <td className="w-1/4 text-center align-top px-2 break-words">
                        <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness1Sig')}</p>
                        <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words text-center" dir={detectTextDirection(contract.witness1)} style={{ textAlign: 'center' }}>{contract.witness1 || ''}</p>
                      </td>
                      <td className="w-1/4 text-center align-top px-2 break-words">
                        <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness2Sig')}</p>
                        <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words text-center" dir={detectTextDirection(contract.witness2)} style={{ textAlign: 'center' }}>{contract.witness2 || ''}</p>
                      </td>
                      <td className="w-1/4 text-center align-top px-2 break-words">
                        <p className="font-bold mb-1">{isRent ? tForLang(contractLang, 'rentContract.tenantSig') : tForLang(contractLang, 'contracts.buyerSig')}</p>
                        <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words text-center" dir={detectTextDirection(contract.tenantSignatureName || contract.buyerSignatureName)} style={{ textAlign: 'center' }}>{contract.tenantSignatureName || contract.buyerSignatureName || ''}</p>
                      </td>
                    </tr>
                  </tbody>
                </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
