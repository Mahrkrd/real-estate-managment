'use client'

import React, { useEffect, useState, useMemo, useRef } from 'react'
import { useClientStore, useContractStore, useLanguageStore } from '../lib/data'
import {
  Download,
  Printer,
  Users,
  FileText,
  Calendar,
  DollarSign,
  ArrowLeft,
  Eye,
  CheckCircle2,
  Clock,
  Building2,
  Wallet,
  Receipt,
  X,
  User,
  Phone,
  Search,
  ArrowUp,
  ArrowDown,
  Grid3X3,
  List
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import FinancialReceiptA5 from './FinancialReceiptA5'
import RentContractPaperComponent from './RentContractPaper'

export default function ClientProfileDetail({ clientId }) {
  const getClientByPhone = useClientStore(s => s.getClientByPhone)
  const allContracts = useContractStore(s => s.contracts)
  const { language, t } = useLanguageStore()
  const [client, setClient] = useState(null)
  const [selectedContract, setSelectedContract] = useState(null)
  const [showFullPreview, setShowFullPreview] = useState(null)
  const [previewTab, setPreviewTab] = useState('land')
  const contractPreviewRef = useRef(null)
  const router = useRouter()
  const [contractTypeFilter, setContractTypeFilter] = useState('all') // 'all', 'sold', 'rent'
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('date') // 'date', 'price', 'seller'
  const [sortOrder, setSortOrder] = useState('desc')
  const [viewMode, setViewMode] = useState('cards') // 'cards', 'table'

  // Filter contracts for this client - Single source of truth
  const clientContracts = useMemo(() => {
    if (!clientId) return []
    return allContracts.filter(c => String(c.clientId) === String(clientId) || String(c.buyerPhone) === String(clientId))
  }, [clientId, allContracts])

  // Apply all filters and sorting on top
  const displayedContracts = useMemo(() => {
    let filtered = [...clientContracts]

    // Type filter
    if (contractTypeFilter === 'rent') filtered = filtered.filter(c => c.type === 'rent')
    else if (contractTypeFilter === 'sold') filtered = filtered.filter(c => c.type !== 'rent')

    // Search filter
    if (searchTerm) {
      const s = searchTerm.toLowerCase()
      filtered = filtered.filter(c => 
        (c.contractNumber?.toString().includes(s)) ||
        (c.sellerName?.toLowerCase().includes(s)) ||
        (c.tenantName?.toLowerCase().includes(s)) ||
        (c.propertyTitle?.toLowerCase().includes(s)) ||
        (c.propertyType?.toLowerCase().includes(s))
      )
    }

    // Sorting
    filtered.sort((a, b) => {
      let valA, valB
      if (sortBy === 'date') {
        valA = new Date(a.contractDate || a.createdAt).getTime()
        valB = new Date(b.contractDate || b.createdAt).getTime()
      } else if (sortBy === 'price') {
        valA = parseFloat(a.salePrice || a.monthlyRent) || 0
        valB = parseFloat(b.salePrice || b.monthlyRent) || 0
      } else {
        valA = (a.sellerName || a.landlordName || '').toLowerCase()
        valB = (b.sellerName || b.landlordName || '').toLowerCase()
      }

      if (sortOrder === 'asc') return valA > valB ? 1 : -1
      return valA < valB ? 1 : -1
    })

    return filtered
  }, [clientContracts, contractTypeFilter, searchTerm, sortBy, sortOrder])

  useEffect(() => {
    if (!clientId) return
    const c = getClientByPhone(clientId)
    setClient(c)
  }, [clientId, getClientByPhone])

  if (!client && !clientContracts.length) return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <Users className="w-8 h-8 text-gray-400" />
      </div>
      <h2 className="text-xl font-bold text-gray-900">{t('clients.unknownClient')}</h2>
      <p className="text-gray-500 mt-2">{t('clients.noContractsDesc')}</p>
      <button onClick={() => router.back()} className="mt-4 text-blue-600 font-medium">{t('actions.back')}</button>
    </div>
  )

  const formatCurrency = (amount) => new Intl.NumberFormat('en-US').format(amount || 0)

  const formatDate = (dateString) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }

  const handleDownloadRawPdf = (contract) => {
    if (!contract?.contractPdf) return
    const a = document.createElement('a')
    a.href = contract.contractPdf
    a.download = `Contract_${contract.contractNumber || contract.id}.pdf`
    document.body.appendChild(a); a.click(); a.remove()
  }

  const handlePrintRawPdf = (contract) => {
    if (!contract?.contractPdf) return
    const w = window.open(contract.contractPdf, '_blank')
    if (w) w.onload = () => { try { w.print() } catch (e) { console.error(e) } }
  }

  const handleDownloadPDF = async (contract) => {
    try {
      const element = contractPreviewRef.current
      if (!element) {
        alert('تکایە سەرەتا گرێبەستەکە بکەرەوە — Please open the contract preview first.')
        return
      }

      const html2canvas = (await import('html2canvas')).default
      const { jsPDF } = await import('jspdf')

      // Clone the element to avoid scroll/clipping issues
      const clone = element.cloneNode(true)
      clone.style.position = 'fixed'
      clone.style.top = '0'
      clone.style.left = '0'
      clone.style.width = '210mm'
      clone.style.minHeight = '297mm'
      clone.style.zIndex = '-9999'
      clone.style.overflow = 'visible'
      clone.style.transform = 'none'
      clone.style.transformOrigin = 'top left'
      clone.style.marginBottom = '0'
      clone.style.background = '#ffffff'
      document.body.appendChild(clone)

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

      const isReceipt = contract.type === 'financial_receipt' || previewTab === 'finance'
      const pdf = isReceipt ? new jsPDF('l', 'mm', 'a5') : new jsPDF('p', 'mm', 'a4')
      const imgData = canvas.toDataURL('image/jpeg', 0.95)
      if (isReceipt) pdf.addImage(imgData, 'JPEG', 0, 0, 210, 148); else pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297)
      pdf.save(`Contract_${contract.contractNumber || contract.id}.pdf`)
    } catch (e) {
      console.error('PDF generation failed:', e)
      alert('PDF نەچووە - تکایە دووبارە هەوڵبدە.\n\nError: ' + (e.message || e))
    }
  }

  const handlePrintContract = async (contract) => {
    try {
      const element = contractPreviewRef.current
      if (!element) {
        alert('تکایە سەرەتا گرێبەستەکە بکەرەوە — Please open the contract preview first.')
        return
      }

      // Open print window synchronously FIRST to avoid popup blocker
      const pw = window.open('', '_blank')
      if (!pw) {
        alert('Popup blocked! تکایە ڕێگا بدە بە popup لە بڕاوسەرەکەدا.')
        return
      }

      pw.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Preparing...</title></head><body style="display:flex;justify-content:center;align-items:center;height:100vh;font-family:sans-serif;font-size:18px;color:#666;">Preparing contract for print...</body></html>')
      pw.document.close()

      const html2canvas = (await import('html2canvas')).default

      // Clone element to avoid scroll/clipping issues
      const clone = element.cloneNode(true)
      clone.style.position = 'fixed'
      clone.style.top = '0'
      clone.style.left = '0'
      clone.style.width = '210mm'
      clone.style.minHeight = '297mm'
      clone.style.zIndex = '-9999'
      clone.style.overflow = 'visible'
      clone.style.transform = 'none'
      clone.style.transformOrigin = 'top left'
      clone.style.marginBottom = '0'
      clone.style.background = '#ffffff'
      document.body.appendChild(clone)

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
      const isReceipt = contract.type === 'financial_receipt' || previewTab === 'finance'

      pw.document.open()
      pw.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Contract #${contract.contractNumber || contract.id}</title><style>* { margin: 0; padding: 0; box-sizing: border-box; } @page { size: ${isReceipt ? 'A5 landscape' : 'A4 portrait'}; margin: 0; } html, body { width: ${isReceipt ? '210mm' : '210mm'}; height: ${isReceipt ? '148mm' : '297mm'}; overflow: hidden; display: flex; justify-content: center; align-items: center; } body { padding: 1px; } img { width: ${isReceipt ? 'calc(210mm - 2px)' : 'calc(210mm - 2px)'}; height: ${isReceipt ? 'calc(148mm - 2px)' : 'calc(297mm - 2px)'}; object-fit: ${isReceipt ? 'contain' : 'fill'}; }</style></head><body><img src="${imgData}" onload="setTimeout(function(){window.print();},500)" /></body></html>`)
      pw.document.close()
      pw.focus()
    } catch (e) {
      console.error('Print failed:', e)
      alert('چاپکردن سەرکەوتوو نەبوو — Print failed.\n\nError: ' + (e.message || e))
    }
  }

  return (
    <div className="min-h-screen bg-gray-50/50 pb-12">
      {/* Premium Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors mb-6 text-sm font-medium group">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            {t('clients.backToClients')}
          </button>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20 text-white">
                <Users size={36} />
              </div>
              <div>
                <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">{client?.name || t('clients.unknownClient')}</h1>
                <div className="flex flex-wrap items-center gap-4 mt-2">
                  <div className="flex items-center gap-1.5 text-gray-500 font-medium bg-gray-100 px-3 py-1 rounded-full text-sm">
                    <Clock className="w-4 h-4" />
                    ID: {clientId}
                  </div>
                  {client?.phone && (
                    <div className="flex items-center gap-1.5 text-blue-600 font-semibold bg-blue-50 px-3 py-1 rounded-full text-sm">
                      <Wallet className="w-4 h-4" />
                      {client.phone}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button onClick={() => window.print()} className="px-5 py-2.5 bg-gray-900 text-white rounded-xl shadow-md hover:bg-black transition-all flex items-center gap-2 font-bold text-sm">
                <Printer size={18} /> {t('clients.printProfile')}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sidebar Info */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-4">{t('clients.clientNotes')}</h2>
            <div className="text-gray-700 leading-relaxed text-sm bg-gray-50 p-4 rounded-2xl border border-gray-100 min-h-[80pt]">
              {client?.notes ? client.notes : <span className="italic text-gray-400">{t('clients.noNotes')}</span>}
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl shadow-lg p-6 text-white">
            <div className="text-emerald-100 text-xs font-bold uppercase tracking-wider mb-1">{t('clients.totalLifetimeValue')}</div>
            <div className="text-3xl font-black">
              ${formatCurrency(clientContracts.reduce((sum, c) => sum + (parseFloat(c.salePrice) || 0), 0))}
            </div>
            <div className="mt-4 flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl w-fit text-xs font-bold">
              <FileText className="w-3.5 h-3.5" />
              {clientContracts.length} {t('clients.totalContracts')}
            </div>
          </div>
        </div>

        {/* Contract History - THE CORE SYNCED VIEW */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Receipt className="w-5 h-5 text-blue-600" />
              {t('clients.contractHistory')}
            </h2>
            <div className="flex items-center gap-2">
                 {/* View Mode Switcher */}
                <div className="flex items-center gap-1 bg-white border border-gray-100 p-1 rounded-xl shadow-sm mr-2">
                    <button onClick={() => setViewMode('cards')} className={`p-1.5 rounded-lg transition-all ${viewMode === 'cards' ? 'bg-blue-50 text-blue-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>
                        <Grid3X3 size={18} />
                    </button>
                    <button onClick={() => setViewMode('table')} className={`p-1.5 rounded-lg transition-all ${viewMode === 'table' ? 'bg-blue-50 text-blue-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>
                        <List size={18} />
                    </button>
                </div>
              {/* Contract type filter tabs */}
              <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
                {[
                  { value: 'all', label: t('archive.filterAll') },
                  { value: 'sold', label: `🏷️ ${t('clients.soldLabel')}` },
                  { value: 'rent', label: `🏠 ${t('clients.rentLabel')}` },
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setContractTypeFilter(opt.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${contractTypeFilter === opt.value
                      ? opt.value === 'rent' ? 'bg-blue-500 text-white shadow-sm'
                        : opt.value === 'sold' ? 'bg-emerald-500 text-white shadow-sm'
                          : 'bg-white text-gray-700 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Search & Sort Bar */}
          <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm mb-6 flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="flex-1 relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                  <input 
                    type="text" 
                    placeholder={t('archive.searchPlaceholder') || 'Search contracts...'} 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500/20 text-sm font-medium transition-all"
                  />
              </div>

              {/* Sort Controls */}
              <div className="flex items-center gap-2">
                  <select 
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-gray-50 border-none rounded-xl px-4 py-3 text-xs font-black uppercase tracking-wider text-gray-600 focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="date">{t('archive.sortByDate')}</option>
                    <option value="price">{t('archive.sortByPrice')}</option>
                    <option value="seller">{t('archive.sortBySeller')}</option>
                  </select>
                  <button 
                    onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                    className="p-3 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors text-gray-500"
                  >
                    {sortOrder === 'asc' ? <ArrowUp size={18} /> : <ArrowDown size={18} />}
                  </button>
              </div>
          </div>

          {!clientContracts.length ? (
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-12 text-center">
              <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-400">
                <FileText size={32} />
              </div>
              <h3 className="text-lg font-bold text-gray-900">{t('clients.noContracts')}</h3>
              <p className="text-gray-500 text-sm mt-1">{t('clients.noContractsLinked')}</p>
            </div>
          ) : displayedContracts.length === 0 ? (
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 text-center">
              <p className="text-gray-500 text-sm">No {contractTypeFilter === 'rent' ? t('clients.rentLabel') : t('clients.soldLabel')} {t('clients.noContracts').toLowerCase()} .</p>
              <button onClick={() => setContractTypeFilter('all')} className="mt-2 text-xs text-blue-500 underline">{t('clients.showAll')}</button>
            </div>
          ) : (
            <>
              {viewMode === 'table' ? (
                /* Table View */
                <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-gray-50/50 border-b border-gray-100">
                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">#</th>
                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('contracts.seller')}</th>
                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('contracts.phone')}</th>
                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('contracts.template.date')}</th>
                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('property.price')}</th>
                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">{t('contracts.actions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {displayedContracts.map((c) => (
                          <tr key={c.id} className="hover:bg-blue-50/30 transition-colors group">
                            <td className="px-6 py-4">
                              <span className="font-mono text-xs font-bold text-blue-600">#{c.contractNumber || c.id}</span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center text-[10px] font-black uppercase">
                                  {(c.sellerName || c.landlordName || 'U')[0]}
                                </div>
                                <span className="font-bold text-gray-700 text-sm whitespace-nowrap">{c.sellerName || c.landlordName || '-'}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-xs font-bold text-gray-500 font-mono italic">
                              {c.sellerPhone || c.landlordPhone || '-'}
                            </td>
                            <td className="px-6 py-4 text-xs font-bold text-gray-500">
                              {formatDate(c.contractDate || c.createdAt)}
                            </td>
                            <td className="px-6 py-4">
                              <span className="text-sm font-black text-emerald-600">${formatCurrency(c.salePrice || c.monthlyRent)}</span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => setSelectedContract(c)} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors" title="View Details"><Eye size={16}/></button>
                                <button onClick={() => { setShowFullPreview(c); setPreviewTab('land'); }} className="p-2 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors" title="Print/Preview"><Printer size={16}/></button>
                                <button onClick={() => handleDownloadPDF(c)} className="p-2 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors" title="Download PDF"><Download size={16}/></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                /* Cards View */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {displayedContracts.map((c) => (
                    <div key={c.id} className="rounded-2xl shadow-sm border border-gray-200 bg-white overflow-hidden transition-all hover:shadow-lg group">
                      {/* Card Header */}
                      <div className={`px-4 py-3 text-white flex items-center justify-between bg-gradient-to-r ${c.type === 'rent'
                        ? 'from-blue-500 to-blue-700'
                        : 'from-emerald-500 to-teal-600'
                        }`}>
                        <div className="flex items-center gap-2">
                          <span className="font-bold">#{c.contractNumber || c.id}</span>
                          {c.type === 'rent'
                            ? <span className="text-[10px] bg-white/25 px-2 py-0.5 rounded-full font-bold uppercase tracking-wide">🏠 {t('clients.rentLabel')}</span>
                            : <span className="text-[10px] bg-white/25 px-2 py-0.5 rounded-full font-bold uppercase tracking-wide">🏷️ {t('clients.soldLabel')}</span>
                          }
                        </div>
                        <span className="text-xs bg-white/20 px-2 py-1 rounded-full">{formatDate(c.contractDate || c.createdAt)}</span>
                      </div>

                      {/* Card Body */}
                      <div className="p-4 space-y-3">
                        {/* Seller */}
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold shadow-sm group-hover:rotate-12 transition-transform uppercase">
                            {(c.sellerName || c.landlordName || 'U')[0].toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs text-gray-500 uppercase font-black tracking-tighter opacity-70">{t('contracts.seller')}</div>
                            <div className="font-bold text-gray-900 truncate">{c.sellerName || c.landlordName || '-'}</div>
                          </div>
                        </div>

                        {/* Info Row (Phone vs Price) */}
                        <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                          <div>
                            <div className="text-xs text-gray-500 flex items-center gap-1 mb-1 font-black uppercase tracking-tighter opacity-70">
                              <Phone className="w-3 h-3" /> {t('contracts.phone')}
                            </div>
                            <div className="text-sm font-bold text-gray-700 font-mono tracking-wider">{c.sellerPhone || c.landlordPhone || '-'}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs text-gray-500 flex items-center gap-1 mb-1 font-black uppercase tracking-tighter opacity-70 justify-end">
                              <DollarSign className="w-3 h-3" /> {c.type === 'rent' ? t('rentContract.monthlyRent') : t('property.price')}
                            </div>
                            <div className="text-sm font-black text-emerald-600">
                              ${formatCurrency(c.salePrice || c.monthlyRent)}
                            </div>
                          </div>
                        </div>

                        {/* Property */}
                        {(c.propertyTitle || c.propertyType) && (
                          <div className="bg-gray-50 rounded-lg px-3 py-2 border border-gray-100">
                            <div className="text-xs text-gray-400 flex items-center gap-1 font-black uppercase tracking-tighter mb-1">
                              <Building2 className="w-3 h-3" /> {t('contracts.propertyInfo')}
                            </div>
                            <div className="text-sm text-gray-700 font-bold line-clamp-1">{c.propertyTitle || c.propertyType}</div>
                          </div>
                        )}

                        {/* Step Status Badges */}
                        <div className="flex gap-2 pt-1">
                          {c.type === 'rent' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-100 text-blue-800 rounded-lg text-[10px] font-black uppercase border border-blue-200">
                              <span>✅</span> {t('archive.rented') || 'RENTED'}
                            </span>
                          ) : c.financeContract ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-[10px] font-black uppercase border border-emerald-200 shadow-sm shadow-emerald-50">
                              <span>✅</span> {t('contracts.completed')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-[10px] font-black uppercase border border-amber-200">
                              <span>⚠️</span> {t('contracts.pending')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Card Actions */}
                      <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
                        <button onClick={() => setSelectedContract(c)} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors" title="View Details">
                          <Eye size={18} />
                        </button>
                        <button onClick={() => { setShowFullPreview(c); setPreviewTab('land'); }} className="p-2 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors" title="Print/Preview">
                          <Printer size={18} />
                        </button>
                        <button onClick={() => handleDownloadPDF(c)} className="p-2 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors" title="Download PDF">
                          <Download size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {/* QUICK VIEW MODAL */}
      {/* QUICK VIEW MODAL (Matches Archive exactly) */}
      {selectedContract && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[99999] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-white animate-in zoom-in-95 duration-500">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-4 text-white flex items-center justify-between sticky top-0 z-10 rounded-t-2xl">
              <div>
                <h3 className="text-lg font-bold">Contract Details</h3>
                <p className="text-sm text-blue-100">#{selectedContract.contractNumber || selectedContract.id}</p>
              </div>
              <button onClick={() => setSelectedContract(null)} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Parties */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                  <h4 className="text-sm font-semibold text-blue-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    {selectedContract.type === 'rent' ? t('rentContract.landlord') : t('contracts.seller')}
                  </h4>
                  <div className="space-y-2">
                    <div><span className="text-xs text-gray-500">{t('property.owner')}</span><p className="font-medium">{selectedContract.landlordName || selectedContract.sellerName || '-'}</p></div>
                    <div><span className="text-xs text-gray-500">{t('property.phone')}</span><p className="font-medium font-mono">{selectedContract.landlordPhone || selectedContract.sellerPhone || '-'}</p></div>
                  </div>
                </div>

                <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200">
                  <h4 className="text-sm font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    {selectedContract.type === 'rent' ? t('rentContract.tenant') : t('contracts.buyer')}
                  </h4>
                  <div className="space-y-2">
                    <div><span className="text-xs text-gray-500">{t('property.owner')}</span><p className="font-medium">{selectedContract.tenantName || selectedContract.buyerName || '-'}</p></div>
                    <div><span className="text-xs text-gray-500">{t('property.phone')}</span><p className="font-medium font-mono">{selectedContract.tenantPhone || selectedContract.buyerPhone || '-'}</p></div>
                  </div>
                </div>
              </div>

              {/* Info grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center text-gray-700">
                  <Calendar className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                  <span className="text-xs text-gray-500 block">{t('contracts.template.date')}</span>
                  <p className="font-bold">{formatDate(selectedContract.contractDate)}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center text-gray-700">
                  <Building2 className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                  <span className="text-xs text-gray-500 block">{t('contracts.template.propertyTable.type')}</span>
                  <p className="font-bold">{selectedContract.propertyType || '-'}</p>
                </div>
              </div>

              {/* Price/Rent */}
              <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                  <h4 className="text-sm font-semibold text-amber-700 mb-2">{t('contracts.propertyInfo')}</h4>
                  <p className="text-gray-700 line-clamp-2">{selectedContract.propertyTitle || selectedContract.propertyType}</p>
                  <div className="flex justify-between items-center mt-3 pt-3 border-t border-amber-200/50">
                    <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                        {selectedContract.type === 'rent' ? t('rentContract.monthlyRent') : t('property.price')}
                    </span>
                    <span className="text-lg font-black text-amber-700">
                        ${formatCurrency(selectedContract.salePrice || selectedContract.monthlyRent)}
                    </span>
                  </div>
              </div>

              {/* Financial Summary (Only for sold/pending) */}
              {selectedContract.type !== 'rent' && selectedContract.financeContract && (
                <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center gap-2 text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-4">
                    <DollarSign size={14} /> {t('contracts.financialDetails')}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="text-center">
                        <span className="text-[10px] text-gray-400 font-bold uppercase">{t('contracts.paid')}</span>
                        <p className="text-sm font-black text-emerald-600">${formatCurrency(selectedContract.financeContract.cashAmount)}</p>
                    </div>
                    <div className="text-center">
                        <span className="text-[10px] text-gray-400 font-bold uppercase">{t('contracts.remain')}</span>
                        <p className="text-sm font-black text-red-500">${formatCurrency(selectedContract.financeContract.remainingAmount)}</p>
                    </div>
                    <div className="text-center">
                        <span className="text-[10px] text-gray-400 font-bold uppercase">{t('contracts.total')}</span>
                        <p className="text-sm font-black text-gray-900">${formatCurrency(selectedContract.financeContract.totalAmount)}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Full Contract Preview Toggle */}
              <button
                onClick={() => {
                  setShowFullPreview(selectedContract)
                  setPreviewTab('land')
                  setSelectedContract(null)
                }}
                className="w-full py-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-blue-500/20 hover:from-blue-600 hover:to-indigo-700 transition-all flex items-center justify-center gap-2"
              >
                <Eye size={18} />
                {t('contracts.fullContract').toUpperCase()}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL CONTRACT PREVIEW MODAL */}
      {showFullPreview && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-[99999] p-4 overflow-y-auto">
          <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-4xl w-full my-4 overflow-hidden border border-gray-100 scale-in-center">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-8 py-6 text-white flex items-center justify-between sticky top-0 z-10">
              <div>
                <h3 className="text-xl font-black tracking-tight flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  {showFullPreview.financeContract ? t('contracts.groupTitle') : t('contracts.details')} #{showFullPreview.contractNumber || showFullPreview.id}
                </h3>
                <p className="text-emerald-100 text-xs font-bold opacity-80 uppercase tracking-widest mt-1">{t('contracts.officialView')}</p>
              </div>

              {/* Tab toggles - only if finance contract exists */}
              {showFullPreview.financeContract && (
                <div className="flex bg-emerald-900/30 p-1.5 rounded-2xl backdrop-blur-sm border border-white/10">
                  <button
                    onClick={() => setPreviewTab('land')}
                    className={`px-6 py-2 text-xs font-black rounded-xl transition-all ${previewTab === 'land' ? 'bg-white text-emerald-700 shadow-lg' : 'text-emerald-50 hover:bg-white/10'}`}
                  >
                    {t('contracts.step1').toUpperCase()}
                  </button>
                  <button
                    onClick={() => setPreviewTab('finance')}
                    className={`px-6 py-2 text-xs font-black rounded-xl transition-all ${previewTab === 'finance' ? 'bg-white text-emerald-700 shadow-lg' : 'text-emerald-50 hover:bg-white/10'}`}
                  >
                    {t('contracts.step2').toUpperCase()}
                  </button>
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 bg-white/10 p-1.5 rounded-2xl border border-white/10">
                  {showFullPreview.contractPdf && previewTab === 'land' ? (
                    <>
                      <button onClick={() => handleDownloadRawPdf(showFullPreview)} className="p-2.5 hover:bg-white/20 rounded-xl transition-colors text-white">
                        <Download size={20} />
                      </button>
                      <button onClick={() => handlePrintRawPdf(showFullPreview)} className="p-2.5 hover:bg-white/20 rounded-xl transition-colors text-white">
                        <Printer size={20} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => handleDownloadPDF(showFullPreview)} className="p-2.5 hover:bg-white/20 rounded-xl transition-colors text-white">
                        <Download size={20} />
                      </button>
                      <button onClick={() => handlePrintContract(showFullPreview)} className="p-2.5 hover:bg-white/20 rounded-xl transition-colors text-white">
                        <Printer size={20} />
                      </button>
                    </>
                  )}
                </div>
                <button
                  onClick={() => setShowFullPreview(null)}
                  className="p-3 hover:bg-red-500 rounded-2xl transition-all group border border-white/10"
                >
                  <ArrowLeft className="w-6 h-6 rotate-180 group-hover:scale-110" />
                </button>
              </div>
            </div>

            {/* PREVIEW CONTAINER */}
            <div className="p-8 bg-gray-100 flex justify-center items-start overflow-y-auto max-h-[calc(100vh-120pt)] custom-scrollbar">
              {showFullPreview.contractPdf && previewTab === 'land' ? (
                <div className="bg-white shadow-2xl rounded-sm overflow-hidden" style={{ width: '210mm', height: '297mm' }}>
                  <iframe src={showFullPreview.contractPdf} className="w-full h-full border-none" />
                </div>
              ) : (
                <div ref={contractPreviewRef} className="bg-white shadow-2xl flex flex-col items-center shrink-0"
                  style={{ width: '210mm', minHeight: '297mm', paddingTop: previewTab === 'finance' ? '3px' : '0' }}>
                  {previewTab === 'finance' ? (
                    <div className="flex flex-col items-center">
                      <div className="w-[210mm] h-[148.5mm] flex justify-center items-center">
                        <FinancialReceiptA5 contract={{ ...(showFullPreview.financeContract?.receipt_data || showFullPreview.financeContract || {}), isCopy: 'customer' }} />
                      </div>
                      <div className="w-full border-b-2 border-dashed border-gray-300 relative my-0">
                        <div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-4 py-1 border border-gray-200 rounded-full text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2 z-10">
                          ✂️ {t('contracts.cutHere')}
                        </div>
                      </div>
                      <div className="w-[210mm] h-[148.5mm] flex justify-center items-center">
                        <FinancialReceiptA5 contract={{ ...(showFullPreview.financeContract?.receipt_data || showFullPreview.financeContract || {}), isCopy: 'office' }} />
                      </div>
                    </div>
                  ) : showFullPreview.type === 'rent' ? (
                    <RentContractPaperComponent contract={showFullPreview} contractLang={language} tForLang={tForLang} formatDate={formatDate} />
                  ) : (
                    /* No PDF — show a simple summary for sold contracts without PDF */
                    <div className="p-10 text-center text-gray-400">
                      <FileText className="w-16 h-16 mx-auto mb-4 opacity-20" />
                      <p className="font-bold">{t('contracts.details')}</p>
                      <p className="text-sm mt-2">#{showFullPreview.contractNumber || showFullPreview.id}</p>
                      <button
                        onClick={() => { setShowFullPreview(null); router.push(`/contracts-archive?contract=${showFullPreview.id}`) }}
                        className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition"
                      >
                        {t('navigation.contracts-archive')}
                      </button>
                    </div>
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
