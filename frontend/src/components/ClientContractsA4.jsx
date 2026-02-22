"use client"
import React, { useEffect, useRef } from 'react'
import { useContractStore, useClientStore } from '../lib/data'
import { useSearchParams } from 'next/navigation'

export default function ClientContractsA4({ clientId }) {
  const client = useClientStore(s => s.getClientByPhone(clientId))
  const contracts = useContractStore(s => s.contracts.filter(c => String(c.clientId) === String(clientId)))
  const searchParams = useSearchParams()
  const contractPreviewRef = useRef(null)

  const formatDate = (dateString) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      if (searchParams && searchParams.get && searchParams.get('autoprint') === '1') {
        setTimeout(() => {
          if (window && window.print) window.print()
        }, 400)
      }
    } catch (e) {
      // ignore in SSR or unsupported env
    }
  }, [searchParams])

  if (!client) return <div className="p-6">Client not found.</div>

  const handlePrint = async () => {
    try {
      const html2canvas = (await import('html2canvas')).default
      const element = contractPreviewRef.current
      if (!element) return

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        letterRendering: true,
        scrollY: 0,
        scrollX: 0,
        backgroundColor: '#ffffff',
      })

      const imgData = canvas.toDataURL('image/png')
      const printWindow = window.open('', '_blank')
      printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>هەڤبەستا فروتنێ</title>
    <style>
        * { margin: 0; padding: 0; }
        @page { size: A4; margin: 0; }
        html, body { width: 210mm; height: 297mm; overflow: hidden; }
        body { display: flex; justify-content: center; align-items: center; }
        img { width: 210mm; height: 297mm; object-fit: fill; }
    </style>
</head>
<body>
    <img src="${imgData}" />
</body>
</html>
`)
      printWindow.document.close()
      printWindow.focus()
      setTimeout(() => {
        printWindow.print()
        printWindow.close()
      }, 500)
    } catch (e) {
      console.error('Print failed', e)
    }
  }

  // Use the latest contract for display
  const ct = contracts.length > 0 ? contracts[contracts.length - 1] : null

  if (!ct) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl shadow p-6 text-center text-gray-600">
          No contracts found for this client.
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header bar - hidden in print */}
      <div className="print:hidden bg-white border-b px-6 py-3 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-800">هەڤبەستا فروتنێ — Contract #{ct.contractNumber || ct.id}</h1>
          <div className="text-sm text-gray-500">{client.name || client.phone} • Official A4 Format</div>
        </div>
        <div className="flex gap-2">
          <button onClick={handlePrint} className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors">
            🖨️ Print / Save PDF
          </button>
        </div>
      </div>

      {/* A4 Contract - Exact Match to Contract Archive Template */}
      <div className="flex justify-center py-8 print:py-0">
        <div ref={contractPreviewRef} className="bg-white mx-auto shadow-lg overflow-hidden relative"
          style={{ width: '210mm', height: '297mm', maxHeight: '297mm', maxWidth: '100%' }}>
          <div className="contract-preview p-[10mm]"
            style={{ position: 'relative', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '9.5pt', lineHeight: 1.45, color: '#0f172a', width: '210mm', height: '297mm', overflow: 'hidden', fontWeight: 600 }}>

            {/* Header - Simple White Design */}
            <div className="bg-white text-black border-b-2 border-black" dir="rtl">
              <div className="py-3">
                <div className="flex items-center justify-between">
                  {/* Right Side - Company Info */}
                  <div className="flex-1 text-right">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[9.5pt] font-medium text-black">مکتب</span>
                      <span className="text-[9.5pt] font-bold text-blue-900">{ct.companyName || 'ناڤئ مەکتەبئ داخلبلکە'}</span>
                    </div>
                    <p className="text-[9.5pt] text-black font-medium mt-0.5">بو کرین و فروتنا ئەرد و خانیا و شقە</p>
                    <p className="text-[9.5pt] text-black mt-0.5">ڕیقەبەڕیا : <span className="text-blue-900 font-bold">{ct.companyManager || 'ناڤئ رئڤەبەری'}</span></p>
                  </div>

                  {/* Center - Logo Space */}
                  <div className="flex-shrink-0 mx-6">
                    {ct.companyLogo ? (
                      <div style={{ width: '60pt', height: '60pt' }} className="overflow-hidden bg-white flex items-center justify-center">
                        <img src={ct.companyLogo} alt="Logo" className="w-full h-full object-contain" />
                      </div>
                    ) : (
                      <div style={{ width: '60pt', height: '60pt' }} className="border border-gray-300 flex items-center justify-center bg-gray-50">
                        <div className="text-center"><p className="text-[9.5pt] text-gray-400">Logo</p></div>
                      </div>
                    )}
                  </div>

                  {/* Left Side - Phone Numbers & Info */}
                  <div className="flex-1 text-left">
                    <div className="text-blue-900 font-bold text-sm tracking-wide font-mono leading-tight mb-1">{ct.companyPhone1 || ''}</div>
                    <div className="text-blue-900 font-bold text-sm tracking-wide font-mono leading-tight mb-1">{ct.companyPhone2 || ''}</div>
                    <div className="text-blue-900 text-[9.5pt] mt-1 font-medium">{ct.companyAddress || 'ناڤ و نیشان'}</div>
                    <div className="text-blue-900 text-[9.5pt] mt-0.5 font-mono">ژ. {ct.contractNumber || ''}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Contract Title Row - Simple B&W */}
            <div className="pt-2 pb-25 border-gray-300" dir="rtl">
              <div className="flex justify-between items-center">
                {/* Unit Type Checkboxes */}
                <div className="flex gap-4 text-xs">
                  <label className="flex items-center gap-1">
                    <input type="checkbox" checked={ct.unitType === 'donum'} readOnly className="w-3.5 h-3.5 accent-black" />
                    <span className="font-medium">دونەم</span>
                  </label>
                  <label className="flex items-center gap-1">
                    <input type="checkbox" checked={ct.unitType === 'nolk'} readOnly className="w-3.5 h-3.5 accent-black" />
                    <span className="font-medium">نولک</span>
                  </label>
                  <label className="flex items-center gap-1">
                    <input type="checkbox" checked={ct.unitType === 'meter'} readOnly className="w-3.5 h-3.5 accent-black" />
                    <span className="font-medium">مەتر</span>
                  </label>
                </div>

                {/* Title Box */}
                <div className="px-4 py-1 bg-white">
                  <span className="text-black font-bold text-lg">هەڤبەستا فروتنێ</span>
                </div>

                {/* Date */}
                <div className="flex items-center gap-1 text-sm font-medium">
                  <span>بەروار :</span>
                  <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{ct.contractDate ? new Date(ct.contractDate).getDate() : '....'}</span>
                  <span>/</span>
                  <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{ct.contractDate ? new Date(ct.contractDate).getMonth() + 1 : '....'}</span>
                  <span>/</span>
                  <span className="text-blue-900 font-bold">202{ct.contractDate ? new Date(ct.contractDate).getFullYear().toString().slice(-1) : '...'}</span>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="py-3 text-[9.5pt] leading-relaxed" dir="rtl">

              {/* Seller Info Row */}
              <div className="flex items-center gap-2 mb-2">
                <span className="font-bold text-sm">فروشیار :</span>
                <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 text-blue-900 font-bold text-sm">{ct.sellerName || '............................................................'}</span>
                <span className="font-medium">تەلەفون :</span>
                <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{ct.sellerPhone || '..........................'}</span>
              </div>

              {/* Buyer Info Row */}
              <div className="flex items-center gap-2 mb-3">
                <span className="font-bold text-sm">بکر :</span>
                <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 mr-4 text-blue-900 font-bold text-sm">{ct.buyerName || '............................................................'}</span>
                <span className="font-medium">تەلەفون :</span>
                <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{ct.buyerPhone || '..........................'}</span>
              </div>

              {/* Notice Line */}
              <div className="text-[11pt] text-gray-600 mb-3 leading-tight">
                ـ هەردوو لا سەر ناڤی هەڤبەستی ل دیڤ ئەڤان مرجان ل خوارئ رئککەفتن
              </div>

              {/* Property Details Table */}
              <div className="mb-2">
                <p className="text-[9.5pt] font-medium mb-3">
                  1. فروشیار دوپات دکەت کو ئەڤ ئاڤاهیێ ساخلەتێن وی ل خوارێ یێ فروتیە بکری.
                </p>
                <div className="border border-gray-400">
                  <table className="w-full text-[9.5pt] border-collapse">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">جورا ئاڤاهی</th>
                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">ژمارا خانی</th>
                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">زنجیره</th>
                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">تاخ</th>
                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">ژمارا پارچن</th>
                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">ژمارا کورتی</th>
                        <th className="pb-3 pt-0 px-1 font-bold">ناڤی کورتی</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-t border-gray-400 text-blue-900 font-bold">
                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center">{ct.propertyType || '............'}</td>
                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{ct.houseNumber || '............'}</td>
                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{ct.chainNumber || '............'}</td>
                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center">{ct.district || '............'}</td>
                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{ct.parcelNumber || '............'}</td>
                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{ct.sectorNumber || '............'}</td>
                        <td className="pb-3 pt-0 px-1 text-center">{ct.sectorName || '............'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Contract Terms - 9 Terms with Dotted Input Lines */}
              <div className="text-[9.5pt] leading-[1.6] space-y-1 mb-3">
                <p>2. بهایێ فروتنێ ئەو ل سەر پێک هاتین <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{ct.term2Details || '................................'}</span>  بو فروشیاری<span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{ct.term2Currency || '..................'}</span> وەک دەسیع</p>
                <p className="pr-4">ژ بکری وەرگرتن و پشتی مامەلەت و راپورت ل تاپویێ ب دوماهیک دهێن دێ پارچن وەرگریت .</p>

                <p>3. هەکە فروشیاری مامەلە برێڤە نەبر یان لێڤەبو پێتڤیە دسبعی بو بکری بزڤرینیت . ژ بلی هندێ دێ سوزێ دەت کو <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{ct.term3Penalty || '..................'}</span>  بدەتێ و پێتڤی چ هوژداریێن فەرمی نینە .</p>

                <p>4. هە کە بکر ب مەرجێن ل سەری رازی بوو . دێ سوزێ دەت کو هەقی کرینێ بدەتە فروشیاری ئەوژی پشتی مامەلەت و راپورت ل فەرمانگەها</p>
                <p className="pr-4">تاپویێ ب دوماهیک دهێن و هەکە ژ کرینێ یان هەقی لێڤەبو دێ سوزێ دەت <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{ct.guarantor || '..............................'}</span>  بدەتە فروشیاری و پێتڤی چ</p>
                <p className="pr-4">هوژداریێن فەرمی نینە داخازا دسبعی بکەت</p>

                <p>5. هەمى خویکێن فروتنێ و مەزاختنین دی دێ بو <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{ct.term5Details || '................................'}</span> کەڤن .</p>

                <p>6. باجین وەرگرتن و ژێک جوداکرن و راستکرنێ و خویکا ملکى دێ ل سەر فروشیارى بن .</p>

                <p>7. هەر دوو لا دێ سوزێ دەن کو هەر ئيک ژ وان دەلالين ب رێژا <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold" dir="ltr">{ct.commissionPercent || '........'}</span> ژ سەدێ ب دەتە دەلالى <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{ct.brokerName || '.....................'}</span> يێ کو</p>
                <p className="pr-4">ب ناڤبژێڤانى د هەڤبەستا فروتنێ دا کرى و هەکە ئيک ژ هەردوکا ل مەرجێن ڤێ هەڤبەستێ لێڤەبوو دێ سوزێ دەت کو دووجارکى دەلاليا ل سەرى</p>
                <p className="pr-4">بدەت . بەلێ هەکە هەردو لا پێک هاتن کو ل هەڤبەستێ لێ ڤەبنەڤە دێ دەلاليا ل سەرى دەن ل ديف رازيبون و پيکهاتنا هەردوو لا</p>
                <p className="pr-4">ئەڤ هەڤبەسته هاتە ئيمزاکرن .</p>

                <p>8. ژڤانێ ڤالاکرنا خانی بەر : <span className="border-b border-dotted border-gray-500 px-3 text-blue-900 font-bold">{ct.vacateDate ? formatDate(ct.vacateDate) : '......../......../20........'}</span></p>

                <p>9. فروشیار دێ سوزێ دەت کو خانی ل ژڤانێ دیارکری ل سەری ڤالاکەت بەرەڤاژى وێ دێ کریا هەيڤانه <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{ct.witnessDetails || '..................'}</span>  دەت .</p>
              </div>

              {/* Important Notice */}
              <div className="text-[9.5pt] mb-1 p-1 pb-2 bg-gray-50 border border-gray-300 rounded flex justify-center flex-col">
                <div className="flex gap-1 -mt-2"><span className="font-bold text-black">تیبینی :</span>
                  <span className="text-gray-700">هەر ژ روژا ئیمزاکرنا هەڤبەست پئتڤیە هەردولا مامەلەتا خانی د (15) روژادا ب دوماهی بینن، بەروڤاژی وئ نڤیسیگە</span></div>
                <span className="text-gray-700 pr-10">نەیا بەریسیاره.</span>
              </div>

              {/* Additional Notes */}
              {ct.notes && (
                <div className="text-[9.5pt] mb-3 p-2.5 pt-1 bg-gray-50 border border-gray-300 rounded">
                  <div className="-mt-2">
                    <div className="font-bold text-black mb-1">تئبینی :</div>
                    <pre className="text-gray-700 font-sans text-[9.5pt] whitespace-pre-wrap break-words leading-[1.5em] h-[6.2em] overflow-hidden block">{ct.notes}</pre>
                  </div>
                </div>
              )}

              {/* Signatures Section - 4 columns */}
              <table className="w-full mt-6 text-[9.5pt] border-collapse table-fixed" dir="rtl">
                <tbody>
                  <tr>
                    {/* Seller */}
                    <td className="w-1/4 text-right align-top px-2 break-words">
                      <p className="font-bold mb-1">ناڤ ونیمزا فروشیاری</p>
                      <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{ct.sellerSignatureName || ''}</p>
                    </td>
                    {/* Witness 1 */}
                    <td className="w-1/4 text-center align-top px-2 break-words">
                      <p className="font-bold mb-1">ناڤ ونیمزا شاهید 1</p>
                      <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{ct.witness1 || ''}</p>
                    </td>
                    {/* Witness 2 */}
                    <td className="w-1/4 text-center align-top px-2 break-words">
                      <p className="font-bold mb-1">ناڤ ونیمزا شاهید 2</p>
                      <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{ct.witness2 || ''}</p>
                    </td>
                    {/* Buyer */}
                    <td className="w-1/4 text-left align-top px-2 break-words">
                      <p className="font-bold mb-1">ناڤ ونیمزا بکری</p>
                      <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{ct.buyerSignatureName || ''}</p>
                    </td>
                  </tr>
                </tbody>
              </table>

            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
