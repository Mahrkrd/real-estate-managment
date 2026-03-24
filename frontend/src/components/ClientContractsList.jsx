"use client"
import React, { useState, useRef, useEffect } from 'react'
import { useContractStore, useClientStore, useLanguageStore } from '../lib/data'
import { useAuthStore } from '../lib/auth'
import { useSearchParams, useRouter } from 'next/navigation'
import {
  X, Eye, Download, Printer, FileText, User, Calendar,
  DollarSign, Building2, Globe
} from 'lucide-react'
import Pagination from './Pagination'
import FinancialReceiptA5 from './FinancialReceiptA5'
import RentContractPaper from './RentContractPaper'
import SaleContractPaper from './SaleContractPaper'

export default function ClientContractsList({ clientId }) {
  const router = useRouter()
  // clientId comes from the URL as a string — compare with DB id (number or string)
  const client = useClientStore(s => s.clients.find(c => String(c.id) === String(clientId)))
  const fetchClients = useClientStore(s => s.fetchClients)
  const fetchContracts = useContractStore(s => s.fetchContracts)
  const { t, language, tForLang } = useLanguageStore()
  const { user, canUseContractLanguage } = useAuthStore()
  const searchParams = useSearchParams && useSearchParams()
  const filterType = searchParams ? searchParams.get('type') : null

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

  const [selectedContract, setSelectedContract] = useState(null)
  const [showContractPreview, setShowContractPreview] = useState(null)
  const [contractLang, setContractLang] = useState(language)
  const [previewTab, setPreviewTab] = useState('land')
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
      <p className="text-gray-600 font-medium">{t('actions.loading')}</p>
      <p className="text-gray-400 text-sm mt-1">Client ID: {clientId}</p>
    </div>
  )

  const detectTextDirection = (text) => {
    if (!text) return 'rtl'
    const rtlRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
    return rtlRegex.test(text) ? 'rtl' : 'ltr'
  }
  const getTextAlign = (text) => detectTextDirection(text) === 'rtl' ? 'right' : 'left'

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
      alert(t('errors.pdfFailed'))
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
    <div className="p-4 max-w-6xl mx-auto">
      <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">{t('clients.subtitle')} — {client.name || client.phone}</h1>
            <div className="text-sm text-gray-500">{visibleContracts.length} {t('contracts.steps')}</div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
              {[
                { value: 'all', label: `📋 ${t('archive.filterAll')}` },
                { value: 'rent', label: `🏠 ${t('property.rent')}` },
                { value: 'sold', label: `💰 ${t('property.sale')}` },
              ].map(opt => (
                <button key={opt.value} onClick={() => setTypeTab(opt.value)}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${typeTab === opt.value
                    ? opt.value === 'rent' ? 'bg-blue-500 text-white'
                      : opt.value === 'sold' ? 'bg-emerald-500 text-white'
                        : 'bg-white text-gray-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}>{opt.label}</button>
              ))}
            </div>
            <button onClick={() => router.back()} className="px-3 py-1.5 text-sm border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors">{t('actions.back')}</button>
          </div>
        </div>
      </div>

      {visibleContracts.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center text-sm text-gray-500">
          {typeTab !== 'all' ? t('clients.noContracts') : t('clients.noContracts')}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {paginatedContracts.map(ct => (
            <div key={ct.id} className={`bg-white rounded-xl shadow-sm border overflow-hidden hover:shadow-md transition-all ${ct.type === 'rent' ? 'border-blue-100' : 'border-emerald-100'}`}>
              {/* Card Header */}
              <div className={`px-3 py-2 text-white flex items-center justify-between text-xs bg-gradient-to-r ${ct.type === 'rent' ? 'from-blue-500 to-blue-600' : 'from-emerald-500 to-teal-600'}`}>
                <span className="font-bold">#{ct.contractNumber || ct.id}</span>
                <span className="font-medium opacity-90">{ct.type === 'rent' ? `🏠 ${t('property.rent')}` : `💰 ${t('property.sale')}`}</span>
              </div>

              {/* Card Body */}
              <div className="p-3 space-y-2">
                {/* Property */}
                {ct.propertyTitle && (
                  <p className="text-sm font-semibold text-gray-900 line-clamp-1">{ct.propertyTitle}</p>
                )}

                {/* Price */}
                {ct.salePrice != null && (
                  <p className="text-base font-bold text-emerald-600">${formatCurrency(ct.salePrice)}</p>
                )}

                {/* Date */}
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <Calendar className="w-3 h-3" />
                  {ct.contractDate ? formatDate(ct.contractDate) : ct.createdAt ? formatDate(ct.createdAt) : '—'}
                </div>

                {/* Status */}
                {ct.financeContract || ct.type === 'financial_receipt' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[10px] font-bold border border-emerald-200">
                    ✅ {t('contracts.completed')}
                  </span>
                ) : ct.type !== 'rent' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-700 rounded text-[10px] font-bold border border-amber-200">
                    ⚠️ {t('contracts.step2Pending')}
                  </span>
                )}
              </div>

              {/* Card Action */}
              <div className="px-3 py-2 bg-gray-50 border-t">
                <button
                  onClick={() => setSelectedContract(ct)}
                  className="w-full px-3 py-1.5 text-xs bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors flex items-center justify-center gap-1 font-medium"
                >
                  <Eye className="w-3.5 h-3.5" /> {t('contracts.details')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4">
        <Pagination
          currentPage={currentPage}
          totalItems={visibleContracts.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* ─── Contract Details Modal (matches Contract Archive page exactly) ─── */}
      {selectedContract && !showContractPreview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className={`px-6 py-4 text-white flex items-center justify-between sticky top-0 z-10 rounded-t-2xl bg-gradient-to-r ${selectedContract.type === 'rent' ? 'from-blue-500 to-blue-700' : 'from-emerald-500 to-teal-600'
              }`}>
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  {selectedContract.type === 'rent' ? `🏠 ${t('rentContract.title')}` : `💰 ${t('saleContract.title')}`}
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
                    <User className="w-4 h-4" /> {t('contracts.seller')}
                  </h4>
                  <div className="space-y-2">
                    <div>
                      <span className="text-xs text-gray-500">{t('admin.fullName')}</span>
                      <p className="font-medium">{selectedContract.sellerName || '-'}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">{t('contracts.phone')}</span>
                      <p className="font-medium font-mono">{selectedContract.sellerPhone || '-'}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200">
                  <h4 className="text-sm font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" /> {t('contracts.buyer')}
                  </h4>
                  <div className="space-y-2">
                    <div>
                      <span className="text-xs text-gray-500">{t('admin.fullName')}</span>
                      <p className="font-medium">{selectedContract.buyerName || '-'}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">{t('contracts.phone')}</span>
                      <p className="font-medium font-mono">{selectedContract.buyerPhone || '-'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contract Info */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                  <Calendar className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                  <span className="text-xs text-gray-500 block">{t('contracts.date')}</span>
                  <p className="font-semibold text-gray-900">{formatDate(selectedContract.contractDate)}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                  <DollarSign className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                  <span className="text-xs text-gray-500 block">{t('contracts.salePrice')}</span>
                  <p className="font-bold text-emerald-600 text-lg">${formatCurrency(selectedContract.salePrice)}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                  <Building2 className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                  <span className="text-xs text-gray-500 block">{t('contracts.unitType')}</span>
                  <p className="font-semibold text-gray-900">{selectedContract.propertyType || '-'}</p>
                </div>
              </div>

              {/* Property Details */}
              {selectedContract.propertyTitle && (
                <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                  <h4 className="text-sm font-semibold text-amber-700 mb-2">{t('contracts.propertyDetails')}</h4>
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
                    <span className="text-xs text-gray-500 block">{t('contracts.paidAmount')}</span>
                    <p className="font-bold text-green-600 text-lg">${formatCurrency(selectedContract.paidAmount)}</p>
                  </div>
                  <div className="bg-red-50 rounded-xl p-4 border border-red-200 text-center">
                    <span className="text-xs text-gray-500 block">{t('contracts.remaining')}</span>
                    <p className="font-bold text-red-600 text-lg">${formatCurrency(selectedContract.remainingAmount)}</p>
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedContract.notes && (
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">{t('contracts.notes')}</h4>
                  <p className="text-gray-600 text-sm whitespace-pre-wrap break-words">{selectedContract.notes}</p>
                </div>
              )}

              {/* Meta Info */}
              <div className="text-xs text-gray-400 text-center pt-4 border-t border-gray-100">
                Created: {new Date(selectedContract.createdAt).toLocaleString()}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-gray-100">
                <button onClick={() => { setPreviewTab('land'); setShowContractPreview(selectedContract); setSelectedContract(null) }}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" /> {t('contracts.fullContract')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Full Contract Preview Modal with PDF/Print — EXACT copy of Contract Archive ─── */}
      {showContractPreview && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100001] p-4 overflow-y-auto animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-4 animate-in zoom-in-95 duration-300">
            {/* Modal Header with Actions - Compact */}
            <div
              className={`${showContractPreview.type === 'rent' ? 'bg-gradient-to-r from-blue-600 to-indigo-700' : 'bg-gradient-to-r from-emerald-600 to-emerald-700'} px-4 py-2 text-white flex items-center justify-between gap-2 sticky top-0 z-10 rounded-t-2xl flex-wrap`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <FileText className="w-4 h-4 flex-shrink-0" />
                <span className="text-xs font-bold truncate max-w-[140px]" title={`#${showContractPreview.contractNumber || showContractPreview.id}`}>
                  #{showContractPreview.contractNumber || showContractPreview.id}
                </span>
              </div>

              {/* Language Selector - Compact */}
              <div className={`flex items-center gap-1 p-0.5 rounded-lg border ${showContractPreview.type === 'rent' ? 'bg-blue-800/50 border-blue-500/30' : 'bg-emerald-800/50 border-emerald-500/30'}`}>
                <Globe className={`w-3 h-3 ms-1 ${showContractPreview.type === 'rent' ? 'text-blue-200' : 'text-emerald-200'}`} />
                {[
                  { code: 'badini', name: 'Ba' },
                  { code: 'ar', name: 'Ar' }
                ].filter(lang => canUseContractLanguage(lang.code)).map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => setContractLang(lang.code)}
                    className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all ${contractLang === lang.code
                      ? `bg-white shadow-sm ${showContractPreview.type === 'rent' ? 'text-blue-700' : 'text-emerald-700'}`
                      : `hover:bg-white/10 ${showContractPreview.type === 'rent' ? 'text-blue-100' : 'text-emerald-100'}`
                      }`}
                  >
                    {lang.name}
                  </button>
                ))}
              </div>

              {/* Tab toggles if grouped contract */}
              {showContractPreview.financeContract && (
                <div className={`flex ${showContractPreview.type === 'rent' ? 'bg-blue-800/50' : 'bg-emerald-800/50'} p-0.5 rounded-lg`}>
                  <button
                    onClick={() => setPreviewTab('land')}
                    className={`px-2 py-1 text-[10px] font-bold rounded transition-colors ${previewTab === 'land'
                      ? `bg-white shadow ${showContractPreview.type === 'rent' ? 'text-blue-700' : 'text-emerald-700'}`
                      : `${showContractPreview.type === 'rent' ? 'text-blue-50 hover:bg-blue-700' : 'text-emerald-50 hover:bg-emerald-700'}`}`}
                  >
                    {t('contracts.step1')?.split(':')[0] || 'Step 1'}
                  </button>
                  <button
                    onClick={() => setPreviewTab('finance')}
                    className={`px-2 py-1 text-[10px] font-bold rounded transition-colors ${previewTab === 'finance'
                      ? `bg-white shadow ${showContractPreview.type === 'rent' ? 'text-blue-700' : 'text-emerald-700'}`
                      : `${showContractPreview.type === 'rent' ? 'text-blue-50 hover:bg-blue-700' : 'text-emerald-50 hover:bg-emerald-700'}`}`}
                  >
                    {t('contracts.step2')?.split(':')[0] || 'Step 2'}
                  </button>
                </div>
              )}

              <div className="flex items-center gap-1">
                {showContractPreview.contractPdf ? (
                  <>
                    <button onClick={() => handleDownloadRawPdf(showContractPreview)} className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors" title="Download PDF">
                      <Download className="w-4 h-4" />
                    </button>
                    <button onClick={() => handlePrintRawPdf(showContractPreview)} className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors" title="Print PDF">
                      <Printer className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={() => handleDownloadPDF(showContractPreview)} className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors" title="Download PDF">
                      <Download className="w-4 h-4" />
                    </button>
                    <button onClick={() => handlePrintContract(showContractPreview)} className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors" title="Print Contract">
                      <Printer className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button onClick={() => setShowContractPreview(null)} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors ms-1">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Contract Preview - A4 Format or embedded PDF */}
            <div className="p-6 bg-gray-100 overflow-y-auto max-h-[calc(100vh-135pt)]">
              {showContractPreview.contractPdf && previewTab === 'land' ? (
                <div className="bg-white mx-auto shadow-lg overflow-hidden relative" style={{ maxWidth: '100%', minHeight: '60vh' }}>
                  <iframe src={showContractPreview.contractPdf} title="Contract PDF" style={{ width: '100%', height: '80vh', border: 'none' }} />
                </div>
              ) : (
                <div ref={contractPreviewRef} className="bg-white shadow-2xl relative shrink-0 flex flex-col items-center"
                  style={{
                    width: '210mm',
                    minHeight: '297mm',
                    paddingTop: (showContractPreview.type === 'financial_receipt' || previewTab === 'finance') ? '3px' : '0'
                  }}>
                  {(showContractPreview.type === 'financial_receipt' || previewTab === 'finance') ? (
                    <div className="flex flex-col items-center">
                      {/* Customer Copy */}
                      <div className="w-[210mm] h-[148.5mm] flex justify-center items-center">
                        <FinancialReceiptA5 contract={{ ...getBrandedData(previewTab === 'finance' ? (showContractPreview.financeContract?.receipt_data || showContractPreview.financeContract || {}) : showContractPreview), isCopy: 'customer' }} lang={contractLang} />
                      </div>
                      {/* Dotted Cut Line */}
                      <div className="w-full border-b-2 border-dashed border-gray-300 relative my-0">
                        <div className="absolute start-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-4 py-1 border border-gray-200 rounded-full text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2 z-10">
                          ✂️ {tForLang(contractLang, 'contracts.cutHere')}
                        </div>
                      </div>
                      {/* Office Copy */}
                      <div className="w-[210mm] h-[148.5mm] flex justify-center items-center">
                        <FinancialReceiptA5 contract={{ ...getBrandedData(previewTab === 'finance' ? (showContractPreview.financeContract?.receipt_data || showContractPreview.financeContract || {}) : showContractPreview), isCopy: 'office' }} lang={contractLang} />
                      </div>
                    </div>
                  ) : showContractPreview.type === 'rent' ? (
                    <RentContractPaper contract={showContractPreview} lang={contractLang} />
                  ) : (
                    <SaleContractPaper contract={showContractPreview} lang={contractLang} />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
