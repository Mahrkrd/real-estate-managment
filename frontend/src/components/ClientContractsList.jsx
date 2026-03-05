"use client"
import React, { useState, useRef, useEffect } from 'react'
import { useContractStore, useClientStore, useLanguageStore } from '../lib/data'
import { useSearchParams, useRouter } from 'next/navigation'
import {
  X, Eye, Download, Printer, FileText, User, Calendar,
  DollarSign, Building2
} from 'lucide-react'
import Pagination from './Pagination'

export default function ClientContractsList({ clientId }) {
  const router = useRouter()
  // clientId comes from the URL as a string — compare with DB id (number or string)
  const client = useClientStore(s => s.clients.find(c => String(c.id) === String(clientId)))
  const fetchClients = useClientStore(s => s.fetchClients)
  const fetchContracts = useContractStore(s => s.fetchContracts)
  const { language, tForLang } = useLanguageStore()
  const searchParams = useSearchParams && useSearchParams()
  const filterType = searchParams ? searchParams.get('type') : null

  const [selectedContract, setSelectedContract] = useState(null)
  const [showContractPreview, setShowContractPreview] = useState(null)
  const contractPreviewRef = useRef(null)

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 8

  // Ensure data is loaded when navigating directly to this page
  useEffect(() => {
    fetchClients()
    fetchContracts()
  }, [fetchClients, fetchContracts])

  const contracts = useContractStore(s => s.contracts.filter(c => {
    // Match by clientId (camelCase, set during normalization) OR client_id (snake_case fallback)
    const cid = c.clientId ?? c.client_id
    if (String(cid) !== String(clientId)) return false
    if (filterType) {
      const ct = c.type || c.contractType || 'sale'
      return ct === filterType
    }
    return true
  }))

  if (!client) return (
    <div className="p-8 text-center">
      <div className="text-gray-400 text-4xl mb-4">👤</div>
      <p className="text-gray-600 font-medium">Loading client data...</p>
      <p className="text-gray-400 text-sm mt-1">Client ID: {clientId}</p>
    </div>
  )

  const formatCurrency = (amount) => new Intl.NumberFormat('en-US').format(amount || 0)
  const formatDate = (dateString) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }

  const handleDownloadRawPdf = (contract) => {
    try {
      if (!contract || !contract.contractPdf) return
      const a = document.createElement('a')
      a.href = contract.contractPdf
      a.download = `Contract_${contract.contractNumber || contract.id}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
    } catch (e) { console.error('Download PDF failed', e) }
  }

  const handlePrintRawPdf = (contract) => {
    try {
      if (!contract || !contract.contractPdf) return
      const w = window.open(contract.contractPdf, '_blank')
      if (!w) return
      w.onload = () => { try { w.print() } catch (e) { console.error(e) } }
    } catch (e) { console.error('Print PDF failed', e) }
  }

  const handleDownloadPDF = async (contract) => {
    try {
      const html2canvas = (await import('html2canvas')).default
      const { jsPDF } = await import('jspdf')
      const element = contractPreviewRef.current
      const filename = `Contract_${contract.contractNumber || contract.id}_${contract.sellerName || 'seller'}.pdf`
      const canvas = await html2canvas(element, {
        scale: 2, useCORS: true, letterRendering: true,
        scrollY: 0, scrollX: 0, backgroundColor: '#ffffff',
      })
      const pdf = new jsPDF('p', 'mm', 'a4')
      const imgData = canvas.toDataURL('image/jpeg', 0.95)
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297)
      pdf.save(filename)
    } catch (error) {
      console.error('PDF generation failed:', error)
      alert('PDF generation failed — please try again.')
    }
  }

  const handlePrintContract = async (contract) => {
    const element = contractPreviewRef.current
    const printWindow = window.open('', '_blank')
    const html2canvas = (await import('html2canvas')).default
    const canvas = await html2canvas(element, {
      scale: 2, useCORS: true, letterRendering: true,
      scrollY: 0, scrollX: 0, backgroundColor: '#ffffff',
    })
    const imgData = canvas.toDataURL('image/png')
    printWindow.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Contract #${contract.contractNumber || contract.id}</title><style>*{margin:0;padding:0;box-sizing:border-box}@page{size:A4;margin:0}html,body{width:210mm;height:297mm;overflow:hidden}body{display:flex;justify-content:center;align-items:center;padding:1px}img{width:calc(210mm - 2px);height:calc(297mm - 2px);object-fit:fill}</style></head><body><img src="${imgData}" /></body></html>`)
    printWindow.document.close()
    printWindow.focus()
    setTimeout(() => { printWindow.print(); printWindow.close() }, 500)
  }

  const [typeTab, setTypeTab] = useState('all') // 'all' | 'rent' | 'sold'
  const visibleContracts = typeTab === 'rent'
    ? contracts.filter(c => c.type === 'rent')
    : typeTab === 'sold'
      ? contracts.filter(c => c.type !== 'rent')
      : contracts

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1)
  }, [typeTab])

  const paginatedContracts = visibleContracts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="bg-white rounded-2xl shadow p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Contracts for {client.name || client.phone}</h1>
            <div className="text-sm text-gray-600">Total: {visibleContracts.length} contracts</div>
          </div>
          <div className="flex items-center gap-3">
            {/* Rent / Sold filter tabs */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
              {[
                { value: 'all', label: '📋 All' },
                { value: 'rent', label: '🏠 Rent' },
                { value: 'sold', label: '🏷️ Sold' },
              ].map(opt => (
                <button key={opt.value} onClick={() => setTypeTab(opt.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${typeTab === opt.value
                    ? opt.value === 'rent' ? 'bg-blue-500 text-white shadow-sm'
                      : opt.value === 'sold' ? 'bg-emerald-500 text-white shadow-sm'
                        : 'bg-white text-gray-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}>{opt.label}</button>
              ))}
            </div>
            <button onClick={() => router.back()} className="px-3 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 transition-colors">← Back</button>
          </div>
        </div>
      </div>


      <div className="bg-white rounded-2xl shadow overflow-auto">
        <table className="w-full text-left table-auto">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3 text-sm font-semibold text-gray-600">Contract ID</th>
              <th className="p-3 text-sm font-semibold text-gray-600">Property</th>
              <th className="p-3 text-sm font-semibold text-gray-600">Type</th>
              <th className="p-3 text-sm font-semibold text-gray-600">Price</th>
              <th className="p-3 text-sm font-semibold text-gray-600">Date</th>
              <th className="p-3 text-sm font-semibold text-gray-600">Status</th>
              <th className="p-3 text-sm font-semibold text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedContracts.map(ct => (
              <tr key={ct.id} className={`border-b transition-colors ${ct.type === 'rent' ? 'hover:bg-blue-50/40' : 'hover:bg-emerald-50/30'}`}>
                <td className="p-3 align-top">
                  <span className={`font-mono text-sm px-2 py-0.5 rounded ${ct.type === 'rent' ? 'bg-blue-50 text-blue-800' : 'bg-emerald-50 text-emerald-800'}`}>
                    #{ct.contractNumber || ct.id}
                  </span>
                </td>
                <td className="p-3 align-top">{ct.propertyTitle || ct.propertyId || '—'}</td>
                <td className="p-3 align-top">
                  {ct.type === 'rent'
                    ? <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded-full border border-blue-200">🏠 Rent</span>
                    : <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200">🏷️ Sold</span>
                  }
                </td>
                <td className="p-3 align-top font-semibold text-emerald-700">{ct.salePrice != null ? `$${formatCurrency(ct.salePrice)}` : '—'}</td>
                <td className="p-3 align-top text-sm">{ct.contractDate ? formatDate(ct.contractDate) : ct.createdAt ? formatDate(ct.createdAt) : '—'}</td>
                <td className="p-3 align-top">
                  {ct.financeContract || ct.type === 'financial_receipt' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold border border-emerald-200 whitespace-nowrap">
                      <span>✅</span> Completed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-100 text-amber-800 rounded-lg text-xs font-bold border border-amber-200 whitespace-nowrap">
                      <span>⚠️</span> Step 2 Pending
                    </span>
                  )}
                </td>
                <td className="p-3 align-top">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setSelectedContract(ct)}
                      className="px-3 py-1.5 text-sm bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1 font-medium"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {visibleContracts.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-sm text-gray-500">
                  {typeTab !== 'all' ? `No ${typeTab} contracts for this client.` : 'No contracts for this client.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-8">
        <Pagination
          currentPage={currentPage}
          totalItems={visibleContracts.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* ─── Contract Details Modal (matches Contract Archive page exactly) ─── */}
      {selectedContract && !showContractPreview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className={`px-6 py-4 text-white flex items-center justify-between sticky top-0 z-10 rounded-t-2xl bg-gradient-to-r ${selectedContract.type === 'rent' ? 'from-blue-500 to-blue-700' : 'from-emerald-500 to-teal-600'
              }`}>
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  {selectedContract.type === 'rent' ? '🏠 Rent Contract' : '🏷️ Sale Contract'}
                </h3>
                <p className="text-sm opacity-80">#{selectedContract.contractNumber || selectedContract.id}</p>
              </div>
              <button onClick={() => setSelectedContract(null)} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Parties */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                  <h4 className="text-sm font-semibold text-blue-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" /> Seller (فروشیار)
                  </h4>
                  <div className="space-y-2">
                    <div>
                      <span className="text-xs text-gray-500">Name</span>
                      <p className="font-medium">{selectedContract.sellerName || '-'}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Phone</span>
                      <p className="font-medium font-mono">{selectedContract.sellerPhone || '-'}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200">
                  <h4 className="text-sm font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" /> Buyer (بکر)
                  </h4>
                  <div className="space-y-2">
                    <div>
                      <span className="text-xs text-gray-500">Name</span>
                      <p className="font-medium">{selectedContract.buyerName || '-'}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Phone</span>
                      <p className="font-medium font-mono">{selectedContract.buyerPhone || '-'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contract Info */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                  <Calendar className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                  <span className="text-xs text-gray-500 block">Date (بەروار)</span>
                  <p className="font-semibold text-gray-900">{formatDate(selectedContract.contractDate)}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                  <DollarSign className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                  <span className="text-xs text-gray-500 block">Sale Price</span>
                  <p className="font-bold text-emerald-600 text-lg">${formatCurrency(selectedContract.salePrice)}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                  <Building2 className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                  <span className="text-xs text-gray-500 block">Property Type</span>
                  <p className="font-semibold text-gray-900">{selectedContract.propertyType || '-'}</p>
                </div>
              </div>

              {/* Property Details */}
              {selectedContract.propertyTitle && (
                <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                  <h4 className="text-sm font-semibold text-amber-700 mb-2">Property Details</h4>
                  <p className="text-gray-700">{selectedContract.propertyTitle}</p>
                  {selectedContract.houseNumber && (
                    <p className="text-sm text-gray-500 mt-1">House #: {selectedContract.houseNumber}</p>
                  )}
                </div>
              )}

              {/* Payment Info */}
              {(selectedContract.paidAmount || selectedContract.remainingAmount) && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-green-50 rounded-xl p-4 border border-green-200 text-center">
                    <span className="text-xs text-gray-500 block">Paid Amount</span>
                    <p className="font-bold text-green-600 text-lg">${formatCurrency(selectedContract.paidAmount)}</p>
                  </div>
                  <div className="bg-red-50 rounded-xl p-4 border border-red-200 text-center">
                    <span className="text-xs text-gray-500 block">Remaining</span>
                    <p className="font-bold text-red-600 text-lg">${formatCurrency(selectedContract.remainingAmount)}</p>
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedContract.notes && (
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Notes</h4>
                  <p className="text-gray-600 text-sm whitespace-pre-wrap break-words">{selectedContract.notes}</p>
                </div>
              )}

              {/* Meta Info */}
              <div className="text-xs text-gray-400 text-center pt-4 border-t border-gray-100">
                Created: {new Date(selectedContract.createdAt).toLocaleString()}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-gray-100">
                <button onClick={() => { setShowContractPreview(selectedContract); setSelectedContract(null) }}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" /> View Full Contract
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Full Contract Preview Modal with PDF/Print — EXACT copy of Contract Archive ─── */}
      {showContractPreview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-4">
            {/* Modal Header with Actions */}
            <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 px-6 py-4 text-white flex items-center justify-between sticky top-0 z-10 rounded-t-2xl">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Contract #{showContractPreview.contractNumber || showContractPreview.id}
                </h3>
                <p className="text-sm text-emerald-100">Official A4 Format - Ready to Print/Download</p>
              </div>
              <div className="flex items-center gap-2">
                {showContractPreview.contractPdf ? (
                  <>
                    <button onClick={() => handleDownloadRawPdf(showContractPreview)}
                      className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors flex items-center gap-2" title="Download PDF">
                      <Download className="w-4 h-4" />
                      <span className="hidden sm:inline">Download PDF</span>
                    </button>
                    <button onClick={() => handlePrintRawPdf(showContractPreview)}
                      className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors flex items-center gap-2" title="Print PDF">
                      <Printer className="w-4 h-4" />
                      <span className="hidden sm:inline">Print</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={() => handleDownloadPDF(showContractPreview)}
                      className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors flex items-center gap-2" title="Download PDF">
                      <Download className="w-4 h-4" />
                      <span className="hidden sm:inline">PDF</span>
                    </button>
                    <button onClick={() => handlePrintContract(showContractPreview)}
                      className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors flex items-center gap-2" title="Print Contract">
                      <Printer className="w-4 h-4" />
                      <span className="hidden sm:inline">Print</span>
                    </button>
                  </>
                )}
                <button onClick={() => setShowContractPreview(null)}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors ml-2">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Contract Preview - A4 Format or embedded PDF */}
            <div className="p-6 bg-gray-100 overflow-y-auto max-h-[calc(100vh-135pt)]">
              {showContractPreview.contractPdf ? (
                <div className="bg-white mx-auto shadow-lg overflow-hidden relative" style={{ maxWidth: '100%', minHeight: '60vh' }}>
                  <iframe src={showContractPreview.contractPdf} title="Contract PDF" style={{ width: '100%', height: '80vh', border: 'none' }} />
                </div>
              ) : (
                <div ref={contractPreviewRef} className="bg-white mx-auto shadow-lg overflow-hidden relative"
                  style={{ width: '210mm', height: '297mm', maxHeight: '297mm', maxWidth: '100%' }}>
                  {/* Contract Content - A4 Layout - Exact Template Match */}
                  <div className="contract-preview p-[10mm]"
                    style={{ position: 'relative', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '9.5pt', lineHeight: 1.45, color: '#0f172a', width: '210mm', height: '297mm', overflow: 'hidden', fontWeight: 600 }}>

                    {/* Header - Simple White Design */}
                    <div className="bg-white text-black border-b-2 border-black" dir={language === 'en' ? 'ltr' : 'rtl'}>
                      <div className="py-3">
                        <div className="flex items-center justify-between">
                          {/* Right Side - Company Info */}
                          <div className="flex-1 text-right">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="text-[9.5pt] font-medium text-black">مکتب</span>
                              <span className="text-[9.5pt] font-bold text-blue-900">{showContractPreview.companyName || 'ناڤئ مەکتەبئ داخلبلکە'}</span>
                            </div>
                            <p className="text-[9.5pt] text-black font-medium mt-0.5">بو کرین و فروتنا ئەرد و خانیا و شقە</p>
                            <p className="text-[9.5pt] text-black mt-0.5">ڕیقەبەڕیا : <span className="text-blue-900 font-bold">{showContractPreview.companyManager || 'ناڤئ رئڤەبەری'}</span></p>
                          </div>

                          {/* Center - Logo Space */}
                          <div className="flex-shrink-0 mx-6">
                            {showContractPreview.companyLogo ? (
                              <div style={{ width: '60pt', height: '60pt' }} className="overflow-hidden bg-white flex items-center justify-center">
                                <img src={showContractPreview.companyLogo} alt="Logo" className="w-full h-full object-contain" />
                              </div>
                            ) : (
                              <div style={{ width: '60pt', height: '60pt' }} className="border border-gray-300 flex items-center justify-center bg-gray-50">
                                <div className="text-center"><p className="text-[9.5pt] text-gray-400">Logo</p></div>
                              </div>
                            )}
                          </div>

                          {/* Left Side - Phone Numbers & Info */}
                          <div className="flex-1 text-left">
                            <div className="text-blue-900 font-bold text-sm tracking-wide font-mono leading-tight mb-1">{showContractPreview.companyPhone1 || ''}</div>
                            <div className="text-blue-900 font-bold text-sm tracking-wide font-mono leading-tight mb-1">{showContractPreview.companyPhone2 || ''}</div>
                            <div className="text-blue-900 text-[9.5pt] mt-1 font-medium">{showContractPreview.companyAddress || 'ناڤ و نیشان'}</div>
                            <div className="text-blue-900 text-[9.5pt] mt-0.5 font-mono">ژ. {showContractPreview.contractNumber || '2026-834'}</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Contract Title Row */}
                    <div className="pt-2 pb-25 border-gray-300" dir={language === 'en' ? 'ltr' : 'rtl'}>
                      <div className="flex justify-between items-center">
                        {/* Unit Type Checkboxes */}
                        <div className="flex gap-4 text-xs">
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={showContractPreview.unitType === 'donum'} readOnly className="w-3.5 h-3.5 accent-black" />
                            <span className="font-medium">دونەم</span>
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={showContractPreview.unitType === 'nolk'} readOnly className="w-3.5 h-3.5 accent-black" />
                            <span className="font-medium">نولک</span>
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={showContractPreview.unitType === 'meter'} readOnly className="w-3.5 h-3.5 accent-black" />
                            <span className="font-medium">مەتر</span>
                          </label>
                        </div>

                        {/* Title Box */}
                        <div className=" px-4 py-1 bg-white">
                          <span className="text-black font-bold text-lg">هەڤبەستا فروتنێ</span>
                        </div>

                        {/* Date */}
                        <div className="flex items-center gap-1 text-sm font-medium">
                          <span>بەروار :</span>
                          <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{showContractPreview.contractDate ? new Date(showContractPreview.contractDate).getDate() : '....'}</span>
                          <span>/</span>
                          <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{showContractPreview.contractDate ? new Date(showContractPreview.contractDate).getMonth() + 1 : '....'}</span>
                          <span>/</span>
                          <span className="text-blue-900 font-bold">202{showContractPreview.contractDate ? new Date(showContractPreview.contractDate).getFullYear().toString().slice(-1) : '...'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Main Content */}
                    <div className="py-3 text-[9.5pt] leading-relaxed" dir={language === 'en' ? 'ltr' : 'rtl'}>
                      {/* Seller Info Row */}
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold text-sm">فروشیار :</span>
                        <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 text-blue-900 font-bold text-sm">{showContractPreview.sellerName || '............................................................'}</span>
                        <span className="font-medium">تەلەفون :</span>
                        <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{showContractPreview.sellerPhone || '..........................'}</span>
                      </div>

                      {/* Buyer Info Row */}
                      <div className="flex items-center gap-2 mb-3">
                        <span className="font-bold text-sm">بکر :</span>
                        <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 mr-4 text-blue-900 font-bold text-sm">{showContractPreview.buyerName || '............................................................'}</span>
                        <span className="font-medium">تەلەفون :</span>
                        <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{showContractPreview.buyerPhone || '..........................'}</span>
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
                                <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center">{showContractPreview.propertyType || '............'}</td>
                                <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{showContractPreview.houseNumber || '............'}</td>
                                <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{showContractPreview.chainNumber || '............'}</td>
                                <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center">{showContractPreview.district || '............'}</td>
                                <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{showContractPreview.parcelNumber || '............'}</td>
                                <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{showContractPreview.sectorNumber || '............'}</td>
                                <td className="pb-3 pt-0 px-1 text-center">{showContractPreview.sectorName || '............'}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Contract Terms - 9 Terms */}
                      <div className="text-[9.5pt] leading-[1.6] space-y-1 mb-3">
                        <p>2. بهایێ فروتنێ ئەو ل سەر پێک هاتین <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.term2Details || '................................'}</span>  بو فروشیاری<span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.term2Currency || '..................'}</span> وەک دەسیع</p>
                        <p className="pr-4">ژ بکری وەرگرتن و پشتی مامەلەت و راپورت ل تاپویێ ب دوماهیک دهێن دێ پارچن وەرگریت .</p>

                        <p>3. هەکە فروشیاری مامەلە برێڤە نەبر یان لێڤەبو پێتڤیە دسبعی بو بکری بزڤرینیت . ژ بلی هندێ دێ سوزێ دەت کو <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.term3Penalty || '..................'}</span>  بدەتێ و پێتڤی چ هوژداریێن فەرمی نینە .</p>

                        <p>4. هە کە بکر ب مەرجێن ل سەری رازی بوو . دێ سوزێ دەت کو هەقی کرینێ بدەتە فروشیاری ئەوژی پشتی مامەلەت و راپورت ل فەرمانگەها</p>
                        <p className="pr-4">تاپویێ ب دوماهیک دهێن و هەکە ژ کرینێ یان هەقی لێڤەبو دێ سوزێ دەت <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.guarantor || '..............................'}</span>  بدەتە فروشیاری و پێتڤی چ</p>
                        <p className="pr-4">هوژداریێن فەرمی نینە داخازا دسبعی بکەت</p>

                        <p>5. هەمى خویکێن فروتنێ و مەزاختنین دی دێ بو <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.term5Details || '................................'}</span> کەڤن .</p>

                        <p>6. باجین وەرگرتن و ژێک جوداکرن و راستکرنێ و خویکا ملکى دێ ل سەر فروشیارى بن .</p>

                        <p>7. هەر دوو لا دێ سوزێ دەن کو هەر ئيک ژ وان دەلالين ب رێژا <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold" dir="ltr">{showContractPreview.commissionPercent || '........'}</span> ژ سەدێ ب دەتە دەلالى <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.brokerName || '.....................'}</span> يێ کو</p>
                        <p className="pr-4">ب ناڤبژێڤانى د هەڤبەستا فروتنێ دا کرى و هەکە ئيک ژ هەردوکا ل مەرجێن ڤێ هەڤبەستێ لێڤەبوو دێ سوزێ دەت کو دووجارکى دەلاليا ل سەرى</p>
                        <p className="pr-4">بدەت . بەلێ هەکە هەردو لا پێک هاتن کو ل هەڤبەستێ لێ ڤەبنەڤە دێ دەلاليا ل سەرى دەن ل ديف رازيبون و پيکهاتنا هەردوو لا</p>
                        <p className="pr-4">ئەڤ هەڤبەسته هاتە ئيمزاکرن .</p>

                        <p>8. ژڤانێ ڤالاکرنا خانی بەر : <span className="border-b border-dotted border-gray-500 px-3 text-blue-900 font-bold">{showContractPreview.vacateDate ? formatDate(showContractPreview.vacateDate) : '......../......../20........'}</span></p>

                        <p>9. فروشیار دێ سوزێ دەت کو خانی ل ژڤانێ دیارکری ل سەری ڤالاکەت بەرەڤاژى وێ دێ کریا هەيڤانه <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.witnessDetails || '..................'}</span>  دەت .</p>
                      </div>

                      {/* Important Notice */}
                      <div className="text-[9.5pt] mb-1 p-1 pb-2 bg-gray-50 border border-gray-300 rounded flex justify-center flex-col ">
                        <div className='flex gap-1 -mt-2'><span className="font-bold text-black ">{tForLang(language, 'contracts.template.noteLabel')}</span>
                          <span className="text-gray-700  ">{tForLang(language, 'contracts.template.validityNote')}</span></div>
                      </div>

                      {/* Additional Notes */}
                      {showContractPreview.notes && (
                        <div className="text-[9.5pt] mb-3 p-2.5 pt-1 bg-gray-50 border border-gray-300 rounded">
                          <div className="-mt-2">
                            <div className="font-bold text-black mb-1">{tForLang(language, 'contracts.template.noteLabel')}</div>
                            <pre className="text-gray-700 font-sans text-[9.5pt] whitespace-pre-wrap break-words leading-[1.5em] h-[6.2em] overflow-hidden block">
                              {showContractPreview.notes}
                            </pre>
                          </div>
                        </div>
                      )}

                      {/* Signatures Section */}
                      <table className="w-full mt-6 text-[9.5pt] border-collapse table-fixed" dir={language === 'en' ? 'ltr' : 'rtl'}>
                        <tbody>
                          <tr>
                            <td className="w-1/4 text-right align-top px-2 break-words">
                              <p className="font-bold mb-1">ناڤ ونیمزا فروشیاری</p>
                              <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{showContractPreview.sellerSignatureName || ''}</p>
                            </td>
                            <td className="w-1/4 text-center align-top px-2 break-words">
                              <p className="font-bold mb-1">ناڤ ونیمزا شاهید 1</p>
                              <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{showContractPreview.witness1 || ''}</p>
                            </td>
                            <td className="w-1/4 text-center align-top px-2 break-words">
                              <p className="font-bold mb-1">ناڤ ونیمزا شاهید 2</p>
                              <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{showContractPreview.witness2 || ''}</p>
                            </td>
                            <td className="w-1/4 text-left align-top px-2 break-words">
                              <p className="font-bold mb-1">ناڤ ونیمزا بکری</p>
                              <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{showContractPreview.buyerSignatureName || ''}</p>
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
      )}
    </div>
  )
}
