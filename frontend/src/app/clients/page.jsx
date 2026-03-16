'use client'

import React, { useState, useMemo, useRef, useEffect } from 'react'
import { useClientStore, useContractStore, useLanguageStore } from '../../lib/data'
import { useAuthStore } from '../../lib/auth'
import {
  X, Eye, Download, Printer, FileText, User, Calendar, DollarSign, Building2,
  Search, Phone, Clock, ChevronDown, ChevronUp, Users, ArrowLeft, Filter, Globe,
  Grid3X3, List, CheckCircle2, Trash2, Plus, Copy, Receipt, Save
} from 'lucide-react'
import FinancialReceiptA5 from '../../components/FinancialReceiptA5'
import RentContractPaperComponent from '../../components/RentContractPaper'
import Pagination from '../../components/Pagination'

export default function Page() {
  const clients = useClientStore(s => s.clients)
  const fetchClients = useClientStore(s => s.fetchClients)
  const allContracts = useContractStore(s => s.contracts)
  const fetchContracts = useContractStore(s => s.fetchContracts)
  const activeContracts = useMemo(() => allContracts.filter(c => c.status !== 'hidden'), [allContracts])
  const { canUseContractLanguage, can, user } = useAuthStore()

  const [query, setQuery] = useState('')
  const [selectedClient, setSelectedClient] = useState(null)
  const [selectedContract, setSelectedContract] = useState(null)
  const [showContractPreview, setShowContractPreview] = useState(null)
  const [sortBy, setSortBy] = useState('date')
  const [sortOrder, setSortOrder] = useState('desc')
  const [contractSearch, setContractSearch] = useState('')
  const [clientTypeFilter, setClientTypeFilter] = useState('all') // 'all' | 'rent' | 'sold'
  const [previewTab, setPreviewTab] = useState('land')
  const { t, tForLang, language } = useLanguageStore()
  const [contractLang, setContractLang] = useState(language)
  const contractPreviewRef = useRef(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(12)
  const [viewMode, setViewMode] = useState('cards') // 'table' or 'cards'
  const [highlightedContractId, setHighlightedContractId] = useState(null)
  const highlightedCardRef = useRef(null)

  // Helper to inject office branding from user profile if missing in contract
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
      companySubtitle: data.companySubtitle || t('rentContract.subtitle') || t('contracts.subtitle')
    };
  };

  // Sync contract paper language with system language initially
  React.useEffect(() => {
    setContractLang(language)
  }, [language])

  // Fetch clients and contracts from database on mount
  useEffect(() => {
    fetchClients()
    fetchContracts()
  }, [fetchClients, fetchContracts])

  // ── Filtered clients ──
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let results = q
      ? clients.filter(c =>
        (c.phone || '').toLowerCase().includes(q) ||
        (c.name || '').toLowerCase().includes(q)
      )
      : clients

    // Filter by contract type
    if (clientTypeFilter === 'rent') {
      results = results.filter(c =>
        activeContracts.some(ct => String(ct.clientId) === String(c.id) && ct.type === 'rent')
      )
    } else if (clientTypeFilter === 'sold') {
      results = results.filter(c => {
        const cts = activeContracts.filter(ct => String(ct.clientId) === String(c.id))
        return cts.length > 0 && cts.every(ct => ct.type !== 'rent')
      })
    }

    // Sort clients by their most recent contract date (newest first)
    // If no contracts, sort by client creation date or fallback to ID
    results.sort((a, b) => {
      const getLatestDate = (client) => {
        const cts = activeContracts.filter(ct => String(ct.clientId) === String(client.id))
        if (cts.length === 0) return new Date(client.created_at || client.createdAt || 0).getTime()
        return Math.max(...cts.map(ct => new Date(ct.contractDate || ct.createdAt || 0).getTime()))
      }
      return getLatestDate(b) - getLatestDate(a)
    })

    return results
  }, [clients, query, clientTypeFilter, activeContracts])

  // ── Client contracts (sorted + searched) ──
  const clientContracts = useMemo(() => {
    if (!selectedClient) return []
    let results = activeContracts.filter(c => {
      const cid = c.clientId ?? c.client_id
      return String(cid) === String(selectedClient.id)
    })

    // Search within contracts
    if (contractSearch.trim()) {
      const q = contractSearch.trim().toLowerCase()
      results = results.filter(c =>
        (c.sellerName || '').toLowerCase().includes(q) ||
        (c.buyerName || '').toLowerCase().includes(q) ||
        (c.propertyTitle || '').toLowerCase().includes(q) ||
        (c.propertyType || '').toLowerCase().includes(q) ||
        String(c.contractNumber || c.id).includes(q)
      )
    }

    // Sort
    results.sort((a, b) => {
      let cmp = 0
      switch (sortBy) {
        case 'date': cmp = new Date(b.contractDate || b.createdAt) - new Date(a.contractDate || a.createdAt); break
        case 'price': cmp = (parseFloat(b.salePrice) || 0) - (parseFloat(a.salePrice) || 0); break
        case 'seller': cmp = (a.sellerName || '').localeCompare(b.sellerName || ''); break
        default: cmp = new Date(b.createdAt) - new Date(a.createdAt)
      }
      return sortOrder === 'asc' ? -cmp : cmp
    })

    return results
  }, [selectedClient, allContracts, contractSearch, sortBy, sortOrder])

  // Calculate paginated contracts
  const indexOfLastItem = currentPage * itemsPerPage
  const indexOfFirstItem = indexOfLastItem - itemsPerPage
  const paginatedClientContracts = clientContracts.slice(indexOfFirstItem, indexOfLastItem)

  // Calculate paginated clients
  const paginatedClients = filtered.slice(indexOfFirstItem, indexOfLastItem)

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [selectedClient, contractSearch, sortBy, sortOrder, query, clientTypeFilter])

  // ── Stats ──
  const clientStats = useMemo(() => {
    if (!selectedClient) return { total: 0, value: 0 }
    const cts = activeContracts.filter(c => {
      const cid = c.clientId ?? c.client_id
      return String(cid) === String(selectedClient.id)
    })
    return {
      total: cts.length,
      value: cts.reduce((sum, c) => sum + (parseFloat(c.salePrice) || 0), 0)
    }
  }, [selectedClient, allContracts])


  const formatCurrency = (amount) => new Intl.NumberFormat('en-US').format(amount || 0)
  const formatDate = (dateString) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }

  // ── PDF / Print handlers ──
  const handleDownloadRawPdf = (contract) => {
    try {
      if (!contract?.contractPdf) return
      const a = document.createElement('a')
      a.href = contract.contractPdf
      a.download = `Contract_${contract.contractNumber || contract.id}.pdf`
      document.body.appendChild(a); a.click(); a.remove()
    } catch (e) { console.error(e) }
  }

  const handlePrintRawPdf = (contract) => {
    try {
      if (!contract?.contractPdf) return
      const w = window.open(contract.contractPdf, '_blank')
      if (w) w.onload = () => { try { w.print() } catch (e) { console.error(e) } }
    } catch (e) { console.error(e) }
  }

  const handleDownloadPDF = async (contract) => {
    try {
      const html2canvas = (await import('html2canvas')).default
      const { jsPDF } = await import('jspdf')

      const element = contractPreviewRef.current
      const contractNum = contract.contractNumber || contract.id
      const sellerName = contract.sellerName || 'seller'
      const dateStr = contract.contractDate || new Date().toISOString().split('T')[0]
      const filename = `Contract_${contractNum}_${sellerName}_${dateStr}.pdf`

      // Capture the element as a canvas image
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        letterRendering: true,
        scrollY: 0,
        scrollX: 0,
        backgroundColor: '#ffffff',
      })

      // Create PDF - toggle between A4 and A5 based on type/tab
      const isReceipt = contract.type === 'financial_receipt' || previewTab === 'finance'
      const pdf = isReceipt ? new jsPDF('l', 'mm', 'a5') : new jsPDF('p', 'mm', 'a4')
      const imgData = canvas.toDataURL('image/jpeg', 0.95)

      if (isReceipt) {
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 148) // A5 landscape
      } else {
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297) // A4 portrait
      }
      pdf.save(filename)
    } catch (e) {
      console.error('PDF generation failed:', e)
      alert('PDF generation failed.')
    }
  }

  const handlePrintContract = async (contract) => {
    try {
      const html2canvas = (await import('html2canvas')).default
      const canvas = await html2canvas(contractPreviewRef.current, {
        scale: 2,
        useCORS: true,
        scrollY: 0,
        scrollX: 0,
        backgroundColor: '#ffffff'
      })
      const imgData = canvas.toDataURL('image/png')
      const isReceipt = contract.type === 'financial_receipt' || previewTab === 'finance'

      const pw = window.open('', '_blank')
      if (!pw) { alert('Popup blocked! Please allow popups for printing.'); return }

      pw.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Contract #${contract.contractNumber || contract.id}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            @page { size: ${isReceipt ? 'A5 landscape' : 'A4 portrait'}; margin: 0; }
            html, body { width: ${isReceipt ? '210mm' : '210mm'}; height: ${isReceipt ? '148mm' : '297mm'}; overflow: hidden; display: flex; justify-content: center; align-items: center; }
            body { padding: 1px; }
            img { width: ${isReceipt ? 'calc(210mm - 2px)' : 'calc(210mm - 2px)'}; height: ${isReceipt ? 'calc(148mm - 2px)' : 'calc(297mm - 2px)'}; object-fit: ${isReceipt ? 'contain' : 'fill'}; }
          </style>
        </head>
        <body>
          <img src="${imgData}" />
        </body>
        </html>
      `)
      pw.document.close()
      pw.focus()
      setTimeout(() => { pw.print(); pw.close() }, 700)
    } catch (e) {
      console.error('Printing failed:', e)
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // CONTRACT LIST VIEW (when a client is selected)
  // ═══════════════════════════════════════════════════════════════
  if (selectedClient && !selectedContract && !showContractPreview) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* ── Sticky Header ── */}
        <div className="bg-white border-b border-gray-200 sticky top-0 z-40 backdrop-blur-md bg-white/90">
          <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
              <div className="flex items-center gap-4 min-w-0">
                <button onClick={() => { setSelectedClient(null); setContractSearch(''); setSortBy('date'); setSortOrder('desc') }}
                  className="w-10 h-10 flex-shrink-0 flex items-center justify-center hover:bg-gray-100 rounded-xl transition-all text-gray-500 active:scale-90">
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl text-white shadow-lg shadow-blue-100 flex-shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight truncate">
                      {selectedClient.name || selectedClient.phone}
                    </h1>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                     <p className="text-xs font-bold text-gray-400 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-blue-400" /> {selectedClient.phone}
                    </p>
                    <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-100 uppercase tracking-widest">
                      {t('clients.subtitle')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Stats Panel */}
              <div className="flex items-center gap-3">
                <div className="flex-1 sm:flex-initial bg-white rounded-2xl px-4 py-2.5 border border-gray-100 shadow-sm transition-all hover:shadow-md group">
                  <div className="text-[10px] text-gray-400 font-black uppercase tracking-widest leading-none mb-1 group-hover:text-blue-500 transition-colors uppercase">{t('clients.totalContracts')}</div>
                  <div className="text-xl font-black text-gray-900 leading-none">{clientStats.total}</div>
                </div>
                <div className="flex-1 sm:flex-initial bg-emerald-50 rounded-2xl px-4 py-2.5 border border-emerald-100 shadow-sm transition-all hover:shadow-md group">
                  <div className="text-[10px] text-emerald-600/60 font-black uppercase tracking-widest leading-none mb-1 group-hover:text-emerald-500 transition-colors uppercase">{t('clients.totalValue')}</div>
                  <div className="text-xl font-black text-emerald-600 leading-none">${formatCurrency(clientStats.value)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* ── Search & Filter Bar ── */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-2 mb-6">
            <div className="flex flex-col lg:flex-row items-center gap-2">
              {/* View Toggle */}
              <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden shrink-0 ms-2">
                <button onClick={() => setViewMode('table')}
                  className={`p-2 transition-colors ${viewMode === 'table' ? 'bg-blue-600 text-white' : 'hover:bg-gray-50 text-gray-500'}`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button onClick={() => setViewMode('cards')}
                  className={`p-2 transition-colors ${viewMode === 'cards' ? 'bg-blue-600 text-white' : 'hover:bg-gray-50 text-gray-500'}`}
                >
                  <Grid3X3 className="w-4 h-4" />
                </button>
              </div>

              <div className="h-6 w-px bg-gray-200 hidden lg:block mx-1"></div>

              {/* Search */}
              <div className="flex-1 relative min-w-0">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" value={contractSearch} onChange={(e) => setContractSearch(e.target.value)}
                  placeholder={t('clients.contractSearch')}
                  className="w-full ps-9 pe-8 py-1.5 border-none focus:ring-0 outline-none text-[13px] font-bold"
                  dir="auto"
                />
                {contractSearch && (
                  <button onClick={() => setContractSearch('')}
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="h-6 w-px bg-gray-200 hidden lg:block mx-1"></div>

              {/* View Mode Switcher */}
              <div className="flex items-center gap-1 bg-white border border-gray-100 p-1 rounded-xl shadow-sm mr-2 invisible lg:visible">
                <button
                  onClick={() => setViewMode('cards')}
                  className={`p-1.5 rounded-lg transition-all ${viewMode === 'cards' ? 'bg-blue-50 text-blue-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  <Grid3X3 size={18} />
                </button>
                <button
                  onClick={() => setViewMode('table')}
                  className={`p-1.5 rounded-lg transition-all ${viewMode === 'table' ? 'bg-blue-50 text-blue-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  <List size={18} />
                </button>
              </div>

              {/* Sort Dropdown & Order */}
              <div className="flex items-center gap-1 shrink-0 me-2">
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
                  className="ps-3 pe-8 py-1.5 border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-[11px] font-bold bg-white text-gray-700"
                >
                  <option value="date">{t('clients.sortBy.date')}</option>
                  <option value="seller">{t('clients.sortBy.seller')}</option>
                  <option value="price">{t('clients.sortBy.price')}</option>
                </select>

                <button onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="p-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500 transition-colors"
                >
                  {sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* ── Contract List (Table or Cards) ── */}
          {clientContracts.length === 0 ? (
            <div className="bg-white rounded-3xl shadow-xl shadow-black/5 border border-gray-200 p-12 sm:p-24 text-center">
              <div className="w-20 h-20 bg-gray-50 rounded-[2rem] flex items-center justify-center mx-auto mb-6 border border-gray-100 group hover:rotate-6 transition-transform">
                <FileText className="w-10 h-10 text-gray-300 group-hover:text-blue-500 transition-colors" />
              </div>
              <h3 className="text-xl font-black text-gray-900 mb-2 uppercase tracking-tight">{t('clients.noContracts')}</h3>
              <p className="text-gray-500 text-sm font-medium max-w-sm mx-auto">
                {contractSearch ? t('actions.noResults') : t('clients.noContractsDesc')}
              </p>
            </div>
          ) : viewMode === 'table' ? (
            /* Table View */
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                            <tr>
                                <th className="px-4 py-4 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('clients.propertyHash')}</th>
                                <th className="px-4 py-4 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                    <div className="flex items-center gap-1"><User className="w-3 h-3" />{t('contracts.seller')}</div>
                                </th>
                                <th className="px-4 py-4 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                    <div className="flex items-center gap-1"><Phone className="w-3 h-3" />{t('contracts.phone')}</div>
                                </th>
                                <th className="px-4 py-4 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                    <div className="flex items-center gap-1"><Calendar className="w-3 h-3" />{t('contracts.template.date')}</div>
                                </th>
                                <th className="px-4 py-4 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                    <div className="flex items-center gap-1"><Building2 className="w-3 h-3" />{t('contracts.template.propertyTable.type')}</div>
                                </th>
                                <th className="px-4 py-4 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('contracts.steps')}</th>
                                <th className="px-4 py-4 text-end text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('actions.view')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {paginatedClientContracts.map((contract, index) => {
                                const isNew = contract.id === highlightedContractId
                                return (
                                    <tr key={contract.id}
                                        ref={isNew ? highlightedCardRef : null}
                                        className={`transition-colors ${isNew ? 'ring-2 ring-inset ring-blue-400 bg-blue-50/70 animate-pulse' : index % 2 === 0 ? 'bg-white hover:bg-blue-50/50' : 'bg-gray-50/30 hover:bg-blue-50/50'}`}
                                    >
                                        <td className="px-4 py-4">
                                            <div className="flex items-center gap-1.5">
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-sm font-medium bg-blue-100 text-blue-700">
                                                    #{contract.contractNumber || contract.id}
                                                </span>
                                                {contract.type === 'rent'
                                                    ? <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-blue-500 text-white rounded-md text-[10px] font-bold uppercase tracking-wide">🏠 {t('clients.rentLabel')}</span>
                                                    : <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-emerald-500 text-white rounded-md text-[10px] font-bold uppercase tracking-wide">🏷️ {t('clients.soldLabel')}</span>
                                                }
                                            </div>
                                        </td>
                                        <td className="px-4 py-4">
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                                                    {String(contract.sellerName || 'U')[0].toUpperCase()}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="font-medium text-gray-900 text-sm truncate">{contract.sellerName || '-'}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 font-mono text-sm text-gray-600">{contract.sellerPhone || '-'}</td>
                                        <td className="px-4 py-4 text-sm text-gray-600">{formatDate(contract.contractDate)}</td>
                                        <td className="px-4 py-4 text-sm text-gray-900">{contract.propertyTitle || contract.propertyType || '-'}</td>
                                        <td className="px-4 py-4">
                                            {contract.type === 'rent' ? (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-100 text-blue-800 rounded-lg text-xs font-bold border border-blue-200">🏠 {t('archive.rented')}</span>
                                            ) : contract.financeContract || contract.type === 'financial_receipt' ? (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold border border-emerald-200">✅ {t('contracts.completed')}</span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-xs font-bold border border-amber-200">⚠️ {t('contracts.pending')}</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-4 text-end">
                                            <div className="flex items-center justify-end gap-1">
                                                <button onClick={() => setSelectedContract(contract)} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors" title="View Details"><Eye size={16}/></button>
                                                <button onClick={() => { setShowContractPreview(contract); setPreviewTab('land'); }} className="p-2 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors" title="Print/Preview"><Printer size={16}/></button>
                                                <button onClick={() => handleDownloadPDF(contract)} className="p-2 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors" title="Download"><Download size={16}/></button>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
                <div className="px-4 py-1 bg-gray-50 border-t border-gray-200">
                    <Pagination currentPage={currentPage} totalItems={clientContracts.length} itemsPerPage={itemsPerPage} onPageChange={setCurrentPage} />
                </div>
            </div>
          ) : (
            /* Cards View */
            <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedClientContracts.map((contract) => {
                    const isNew = contract.id === highlightedContractId
                    return (
                        <div key={contract.id}
                            ref={isNew ? highlightedCardRef : null}
                            className={`rounded-2xl shadow-sm border overflow-hidden transition-all ${isNew
                                    ? 'bg-white border-blue-400 ring-2 ring-blue-400 shadow-blue-200 shadow-lg animate-pulse'
                                    : 'bg-white border-gray-200 hover:shadow-lg'
                                }`}>
                            {/* Card Header */}
                            <div className={`px-4 py-3 text-white flex items-center justify-between bg-gradient-to-r ${contract.type === 'rent'
                                    ? 'from-blue-500 to-blue-700'
                                    : 'from-emerald-500 to-teal-600'
                                }`}>
                                <div className="flex items-center gap-2">
                                    <span className="font-bold">#{contract.contractNumber || contract.id}</span>
                                    {contract.type === 'rent'
                                        ? <span className="text-[10px] bg-white/25 px-2 py-0.5 rounded-full font-bold uppercase tracking-wide">🏠 {t('clients.rentLabel')}</span>
                                        : <span className="text-[10px] bg-white/25 px-2 py-0.5 rounded-full font-bold uppercase tracking-wide">🏷️ {t('clients.soldLabel')}</span>
                                    }
                                </div>
                                <span className="text-xs bg-white/20 px-2 py-1 rounded-full">{formatDate(contract.contractDate)}</span>
                            </div>

                            {/* Card Body */}
                            <div className="p-4 space-y-3">
                                {/* Seller */}
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                                        {(contract.sellerName || 'U')[0].toUpperCase()}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-xs text-gray-500 uppercase font-bold tracking-tighter opacity-70">{t('contracts.seller')}</div>
                                        <div className="font-semibold text-gray-900 truncate">{contract.sellerName || '-'}</div>
                                    </div>
                                </div>

                                {/* Info Row (Phone) */}
                                <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                                    <div>
                                        <div className="text-xs text-gray-500 flex items-center gap-1 mb-1 font-bold uppercase tracking-tighter opacity-70"><Phone className="w-3 h-3" /> {t('contracts.phone')}</div>
                                        <div className="text-sm font-bold text-gray-700 font-mono tracking-wider">{contract.sellerPhone || '-'}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-xs text-gray-500 flex items-center gap-1 mb-1 font-bold uppercase tracking-tighter opacity-70 justify-end"><DollarSign className="w-3 h-3" /> {t('property.price')}</div>
                                        <div className="text-sm font-black text-emerald-600">${formatCurrency(contract.salePrice)}</div>
                                    </div>
                                </div>

                                {/* Property */}
                                {(contract.propertyTitle || contract.propertyType) && (
                                    <div className="bg-gray-50 rounded-lg px-3 py-2 border border-gray-100">
                                        <div className="text-xs text-gray-400 flex items-center gap-1 font-bold uppercase tracking-tighter mb-1"><Building2 className="w-3 h-3" /> {t('contracts.propertyInfo')}</div>
                                        <div className="text-sm text-gray-700 font-bold line-clamp-1">{contract.propertyTitle || contract.propertyType}</div>
                                    </div>
                                )}

                                {/* Step Status Badges */}
                                {contract.type !== 'rent' && (
                                    <div className="flex gap-2 pt-1">
                                        {contract.financeContract || contract.type === 'financial_receipt' ? (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-[10px] font-black uppercase border border-emerald-200 shadow-sm shadow-emerald-50">
                                                <span>✅</span> {t('contracts.completed')}
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-[10px] font-black uppercase border border-amber-200">
                                                <span>⚠️</span> {t('contracts.pending')}
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Card Actions */}
                            <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
                                <button onClick={() => setSelectedContract(contract)} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors" title="View Details"><Eye size={18}/></button>
                                <button onClick={() => { setShowContractPreview(contract); setPreviewTab('land'); }} className="p-2 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors" title="Print/Preview"><Printer size={18}/></button>
                                <button onClick={() => handleDownloadPDF(contract)} className="p-2 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors" title="Download PDF"><Download size={18}/></button>
                            </div>
                        </div>
                    )
                })}
                </div>
                <div className="sticky bottom-0 bg-white/90 backdrop-blur-sm border-t border-gray-100 mt-6 -mx-4 px-4 sm:-mx-6 sm:px-6">
                    <Pagination currentPage={currentPage} totalItems={clientContracts.length} itemsPerPage={itemsPerPage} onPageChange={setCurrentPage} />
                </div>
            </div>
          )}
        </div>

      </div>
    )
  }

  // ═══════════════════════════════════════════════════════════════
  // CONTRACT DETAILS MODAL (matches Contract Archive exactly)
  // ═══════════════════════════════════════════════════════════════
  if (selectedContract && !showContractPreview) {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[99999] p-4 animate-in fade-in duration-300">
        <div className="bg-white rounded-[2rem] shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-white animate-in zoom-in-95 duration-500">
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

            {/* Contract Info */}
            {selectedContract.type === 'rent' ? (
              /* ——— RENT: Monthly rent / duration / dates ——— */
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-200 text-center">
                  <DollarSign className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                  <span className="text-xs text-gray-500 block">{t('rentContract.monthlyRent')}</span>
                  <p className="font-bold text-blue-700 text-lg">
                    {selectedContract.monthlyRent
                      ? `${Number(selectedContract.monthlyRent).toLocaleString()} ${selectedContract.rentCurrency === 'Dinar' ? t('contracts.dinar') : t('contracts.dollar')}`
                      : '-'}
                  </p>
                </div>
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-200 text-center">
                  <Calendar className="w-6 h-6 text-blue-400 mx-auto mb-2" />
                  <span className="text-xs text-gray-500 block">{t('rentContract.duration')}</span>
                  <p className="font-semibold text-gray-900">{selectedContract.rentDurationMonths ? `${selectedContract.rentDurationMonths} ${t('rentContract.months')}` : '-'}</p>
                </div>
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-200 text-center">
                  <Building2 className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                  <span className="text-xs text-gray-500 block">{t('rentContract.startDate')}</span>
                  <p className="font-semibold text-gray-900 text-sm">{formatDate(selectedContract.rentStartDate)}</p>
                  <p className="text-[10px] text-gray-400 mt-1">{t('rentContract.endDate')}: {formatDate(selectedContract.rentEndDate)}</p>
                </div>
              </div>
            ) : (
              /* ——— SOLD: Date / Sale Price / Property Type ——— */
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
                  <span className="text-xs text-gray-500 block">{t('property.type')}</span>
                  <p className="font-semibold text-gray-900">{selectedContract.propertyType || '-'}</p>
                </div>
              </div>
            )}

            {/* Property Details - sold only */}
            {selectedContract.type !== 'rent' && selectedContract.propertyTitle && (
              <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                <h4 className="text-sm font-semibold text-amber-700 mb-2 flex items-center gap-2">
                  <Building2 className="w-4 h-4" /> {t('contracts.propertyDetails')}
                </h4>
                <p className="text-gray-700 font-medium">{selectedContract.propertyTitle}</p>
                <div className="flex gap-4 mt-2">
                  {selectedContract.houseNumber && <p className="text-xs text-gray-500 font-bold">{t('contracts.houseNo')}: {selectedContract.houseNumber}</p>}
                  {selectedContract.parcelNumber && <p className="text-xs text-gray-500 font-bold">{t('contracts.parcelNo')}: {selectedContract.parcelNumber}</p>}
                </div>
              </div>
            )}

            {/* Rent extra details */}
            {selectedContract.type === 'rent' && selectedContract.depositAmount && (
              <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                <h4 className="text-sm font-semibold text-blue-700 mb-2 flex items-center gap-2">
                  <DollarSign className="w-4 h-4" /> {t('rentContract.deposit')}
                </h4>
                <p className="text-gray-700 font-medium">
                  {Number(selectedContract.depositAmount).toLocaleString()} {selectedContract.rentCurrency === 'Dinar' ? t('contracts.dinar') : t('contracts.dollar')}
                </p>
              </div>
            )}

            {/* FINANCE CONTRACT SECTION (STEP 2) — SOLD contracts only */}
            {selectedContract.type !== 'rent' && (
              <div className="border-t border-gray-100 pt-6">
                <h4 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                  {t('clients.step2Label')}
                </h4>
                {selectedContract.financeContract ? (
                  <div className="bg-blue-50/50 rounded-2xl p-5 border border-blue-100 shadow-sm transition-all hover:bg-blue-50">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-black text-blue-700 uppercase tracking-widest">{t('clients.financialReceiptDetails')}</span>
                      <span className="text-xs text-gray-400 font-mono">
                        #{selectedContract.financeContract.receipt_data?.contractNumber || selectedContract.financeContract.contractNumber || selectedContract.contractNumber}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center p-2 bg-white rounded-xl shadow-sm border border-blue-50">
                        <div className="text-[10px] font-bold text-gray-400 mb-1 uppercase">{t('contracts.total')}</div>
                        <div className="text-sm font-black text-gray-900">${formatCurrency(
                          selectedContract.financeContract.receipt_data?.totalAmount ||
                          selectedContract.financeContract.total_price
                        )}</div>
                      </div>
                      <div className="text-center p-2 bg-white rounded-xl shadow-sm border border-blue-50">
                        <div className="text-[10px] font-bold text-green-500 mb-1 uppercase">{t('contracts.paid')}</div>
                        <div className="text-sm font-black text-green-600">${formatCurrency(
                          selectedContract.financeContract.receipt_data?.cashAmount ||
                          selectedContract.financeContract.down_payment
                        )}</div>
                      </div>
                      <div className="text-center p-2 bg-white rounded-xl shadow-sm border border-blue-50">
                        <div className="text-[10px] font-bold text-red-500 mb-1 uppercase">{t('contracts.remain')}</div>
                        <div className="text-sm font-black text-red-600">${formatCurrency(
                          selectedContract.financeContract.receipt_data?.remainingAmount ||
                          selectedContract.financeContract.remaining_balance
                        )}</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 rounded-2xl p-6 border border-dashed border-gray-300 flex flex-col items-center justify-center text-center">
                    <Clock className="w-8 h-8 text-gray-300 mb-2" />
                    <div className="text-sm font-bold text-gray-500 tracking-tight">{t('contracts.financePending')}</div>
                    <p className="text-[10px] text-gray-400 mt-1">{t('contracts.financePendingDesc')}</p>
                  </div>
                )}
              </div>
            )}

            {/* Notes */}
            {selectedContract.notes && (
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <h4 className="text-sm font-semibold text-gray-700 mb-2">Notes</h4>
                <p className="text-gray-600 text-sm whitespace-pre-wrap break-words italic">{selectedContract.notes}</p>
              </div>
            )}

            {/* Meta Info */}
            <div className="text-xs text-gray-400 text-center pt-4 border-t border-gray-100">
              Created: {new Date(selectedContract.createdAt).toLocaleString()}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4 border-t border-gray-100">
              <button onClick={() => { setShowContractPreview(selectedContract); setSelectedContract(null) }}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-colors font-medium flex items-center justify-center gap-2">
                <Eye className="w-4 h-4" /> {t('contracts.fullContract')}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ═══════════════════════════════════════════════════════════════
  // FULL CONTRACT PREVIEW MODAL (exact templates)
  // ═══════════════════════════════════════════════════════════════
  if (showContractPreview) {
    return (
      <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl flex flex-col z-[99999] animate-in fade-in duration-300">
        {/* Responsive Control Bar */}
        <div className="bg-emerald-950/80 border-b border-white/10 px-4 sm:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-4 z-50">
          <div className="flex items-center gap-4 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0 hide-scrollbar">
            <div className="bg-white/10 p-2 rounded-xl flex items-center gap-2 border border-white/10">
              {[
                { code: 'badini', name: 'Ba' },
                { code: 'sorani', name: 'So' },
                { code: 'en', name: 'En' },
                { code: 'ar', name: 'Ar' },
                { code: 'tr', name: 'Tr' }
              ].filter(lang => canUseContractLanguage(lang.code)).map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => setContractLang(lang.code)}
                  className={`px-3 py-1.5 text-xs font-black rounded-lg transition-all ${contractLang === lang.code
                    ? 'bg-white text-emerald-900 shadow-xl scale-105'
                    : 'text-emerald-100 hover:bg-white/10'
                    }`}
                >
                  {lang.name}
                </button>
              ))}
            </div>

            {/* Tab toggles if grouped contract */}
            {showContractPreview.financeContract && (
              <div className="flex bg-emerald-900/50 p-1 rounded-xl border border-white/5">
                <button
                  onClick={() => setPreviewTab('land')}
                  className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all ${previewTab === 'land' ? 'bg-emerald-500 text-white shadow-lg' : 'text-emerald-200/50 hover:bg-emerald-800'}`}
                >
                  {t('contracts.step1').split(':')[0]}
                </button>
                <button
                  onClick={() => setPreviewTab('finance')}
                  className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all ${previewTab === 'finance' ? 'bg-emerald-500 text-white shadow-lg' : 'text-emerald-200/50 hover:bg-emerald-800'}`}
                >
                  {t('contracts.step2').split(':')[0]}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-center sm:justify-end">
             <button onClick={() => handleDownloadPDF(showContractPreview)}
               className="flex-1 sm:flex-none px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest border border-white/10">
               <Download className="w-4 h-4" /> {t('actions.download')}
             </button>
             <button onClick={() => handlePrintContract(showContractPreview)}
               className="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl transition-all flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest shadow-lg shadow-emerald-500/20">
               <Printer className="w-4 h-4" /> {t('actions.print')}
             </button>
             <button onClick={() => setShowContractPreview(null)}
               className="p-2.5 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-xl transition-all border border-red-500/20">
               <X className="w-5 h-5" />
             </button>
          </div>
        </div>

        {/* Contract Preview - A4 */}
        <div className="flex-1 p-4 sm:p-8 bg-slate-800 overflow-y-auto custom-scrollbar flex justify-center">
            <div className="origin-top transition-transform duration-300 ease-out sm:scale-100" style={{
              transform: typeof window !== 'undefined' && window.innerWidth < 768 ? `scale(${(window.innerWidth - 32) / 794})` : 'none'
            }}>
              {showContractPreview.contractPdf && previewTab === 'land' ? (
                <div className="bg-white mx-auto shadow-2xl overflow-hidden relative" style={{ width: '210mm', minHeight: '297mm' }}>
                  <iframe src={showContractPreview.contractPdf} title="Contract PDF" style={{ width: '100%', height: '297mm', border: 'none' }} />
                </div>
              ) : (
                <div ref={contractPreviewRef} className="bg-white mx-auto shadow-2xl overflow-hidden relative shrink-0 flex flex-col items-center"
                  style={{ width: '210mm', minHeight: '297mm' }}>

                  {(showContractPreview.type === 'financial_receipt' || previewTab === 'finance') ? (
                    <div className="flex flex-col items-center">
                      {/* Customer Copy */}
                      <div className="w-[210mm] h-[148.5mm] flex justify-center items-center">
                        <FinancialReceiptA5
                          contract={{ ...(getBrandedData(previewTab === 'finance' ? (showContractPreview.financeContract?.receipt_data || showContractPreview.financeContract || {}) : showContractPreview)), isCopy: 'customer' }}
                          lang={contractLang}
                        />
                      </div>

                      {/* Dotted Cut Line */}
                      <div className="w-full border-b-2 border-dashed border-gray-300 relative my-0">
                        <div className="absolute start-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-4 py-1 border border-gray-200 rounded-full text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2 z-10">
                          ✂️ میرەک ببرە (Cut Here)
                        </div>
                      </div>

                      {/* Office Copy */}
                      <div className="w-[210mm] h-[148.5mm] flex justify-center items-center">
                        <FinancialReceiptA5
                          contract={{ ...(getBrandedData(previewTab === 'finance' ? (showContractPreview.financeContract?.receipt_data || showContractPreview.financeContract || {}) : showContractPreview)), isCopy: 'office' }}
                          lang={contractLang}
                        />
                      </div>
                    </div>
                  ) : showContractPreview.type === 'rent' ? (
                    <RentContractPaperComponent contract={getBrandedData(showContractPreview)} contractLang={contractLang} tForLang={tForLang} formatDate={formatDate} />
                  ) : (
                    <div className="contract-preview p-[10mm]"
                      style={{ position: 'relative', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '9.5pt', lineHeight: 1.45, color: '#0f172a', width: '210mm', minHeight: '297mm', fontWeight: 600 }}>

                      {/* Header */}
                      <div className="bg-white text-black border-b-2 border-black" dir={language === 'en' ? 'ltr' : 'rtl'}>
                        <div className="py-3">
                          <div className="flex items-center justify-between">
                            <div className="flex-1 text-end">
                              <div className="flex items-center gap-1.5 mb-1">
                                <span className="text-[9.5pt] font-bold text-blue-900">{getBrandedData(showContractPreview).companyName || tForLang(contractLang, 'contracts.companyName')}</span>
                              </div>
                              <p className="text-[9.5pt] text-black font-medium mt-0.5">{getBrandedData(showContractPreview).companySubtitle}</p>
                              <p className="text-[9.5pt] text-black mt-0.5">{tForLang(contractLang, 'contracts.template.manager')} <span className="text-blue-900 font-bold">{getBrandedData(showContractPreview).companyManager || tForLang(contractLang, 'contracts.companyManager')}</span></p>
                              <div className="flex items-center gap-3 mt-1.5">
                                <span className="text-blue-900 font-bold" dir="ltr">{getBrandedData(showContractPreview).companyPhone1 || ''}</span>
                                <span className="text-blue-900 font-bold" dir="ltr">{getBrandedData(showContractPreview).companyPhone2 || ''}</span>
                              </div>
                              <p className="text-[9.5pt] font-medium text-black mt-1">{tForLang(contractLang, 'contracts.address')} / <span className="text-blue-900 font-bold">{getBrandedData(showContractPreview).companyAddress || ''}</span></p>
                            </div>

                            <div className="mx-8 flex flex-col items-center flex-shrink-0">
                              {getBrandedData(showContractPreview).companyLogo ? (
                                <img src={getBrandedData(showContractPreview).companyLogo} alt="Logo" crossOrigin="anonymous" className="w-24 h-24 object-contain" />
                              ) : (
                                <div className="w-24 h-24 border-2 border-black rounded flex items-center justify-center">
                                  <span className="text-[9.5pt] font-bold opacity-30">LOGO</span>
                                </div>
                              )}
                            </div>

                            <div className="flex-1 text-start space-y-3 ps-4 pt-1">
                              <div className="flex items-center gap-2 justify-end mb-1">
                                <span className="font-bold">{tForLang(contractLang, 'contracts.receiptNo')} :</span>
                                <span className="px-2 min-w-[50pt] text-center text-blue-900 font-bold" dir="ltr">{showContractPreview.contractNumber || showContractPreview.id}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Contract Title Row */}
                      <div className="pt-2 pb-25 border-gray-300" dir={language === 'en' ? 'ltr' : 'rtl'}>
                        <div className="flex justify-between items-center">
                          <div className="flex gap-4 text-xs">
                            <label className="flex items-center gap-1"><input type="checkbox" checked={showContractPreview.unitType === 'donum'} readOnly className="w-3.5 h-3.5 accent-black" /><span className="font-medium">{tForLang(contractLang, 'contracts.donum')}</span></label>
                            <label className="flex items-center gap-1"><input type="checkbox" checked={showContractPreview.unitType === 'nolk'} readOnly className="w-3.5 h-3.5 accent-black" /><span className="font-medium">{tForLang(contractLang, 'contracts.nolk')}</span></label>
                            <label className="flex items-center gap-1"><input type="checkbox" checked={showContractPreview.unitType === 'meter'} readOnly className="w-3.5 h-3.5 accent-black" /><span className="font-medium">{tForLang(contractLang, 'contracts.meter')}</span></label>
                          </div>
                          <div className="flex items-center gap-1 text-sm font-medium">
                            <span>{tForLang(contractLang, 'contracts.template.date')}</span>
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
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-bold text-sm">{tForLang(contractLang, 'contracts.seller')} :</span>
                          <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 text-blue-900 font-bold text-sm">{showContractPreview.sellerName || '............................................................'}</span>
                          <span className="font-medium">{tForLang(contractLang, 'contracts.phone')} :</span>
                          <span className="w-32 border-b border-dotted border-gray-500 px-1 text-start text-blue-900 font-bold" dir="ltr">{showContractPreview.sellerPhone || '..........................'}</span>
                        </div>
                        <div className="flex items-center gap-2 mb-3">
                          <span className="font-bold text-sm">{tForLang(contractLang, 'contracts.buyer')} :</span>
                          <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 me-4 text-blue-900 font-bold text-sm">{showContractPreview.buyerName || '............................................................'}</span>
                          <span className="font-medium">{tForLang(contractLang, 'contracts.phone')} :</span>
                          <span className="w-32 border-b border-dotted border-gray-500 px-1 text-start text-blue-900 font-bold" dir="ltr">{showContractPreview.buyerPhone || '..........................'}</span>
                        </div>

                        <div className="text-[11pt] text-gray-600 mb-3 leading-tight">{tForLang(contractLang, 'contracts.template.agreementNotice')}</div>

                        {/* Property Details Table */}
                        <div className="mb-2">
                          <p className="text-[9.5pt] font-medium mb-3">{tForLang(contractLang, 'contracts.template.propertyClause')}</p>
                          <div className="border border-gray-400">
                            <table className="w-full text-[9.5pt] border-collapse">
                              <thead className="bg-gray-100">
                                <tr>
                                  <th className="pb-3 pt-0 px-1 border-is border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.type')}</th>
                                  <th className="pb-3 pt-0 px-1 border-is border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.houseNo')}</th>
                                  <th className="pb-3 pt-0 px-1 border-is border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.chain')}</th>
                                  <th className="pb-3 pt-0 px-1 border-is border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.district')}</th>
                                  <th className="pb-3 pt-0 px-1 border-is border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.parcel')}</th>
                                  <th className="pb-3 pt-0 px-1 border-is border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.sectorNo')}</th>
                                  <th className="pb-3 pt-0 px-1 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.sectorName')}</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr className="border-t border-gray-400 text-blue-900 font-bold">
                                  <td className="pb-3 pt-0 px-1 border-is border-gray-400 text-center">{showContractPreview.propertyType || '............'}</td>
                                  <td className="pb-3 pt-0 px-1 border-is border-gray-400 text-center" dir="ltr">{showContractPreview.houseNumber || '............'}</td>
                                  <td className="pb-3 pt-0 px-1 border-is border-gray-400 text-center" dir="ltr">{showContractPreview.chainNumber || '............'}</td>
                                  <td className="pb-3 pt-0 px-1 border-is border-gray-400 text-center">{showContractPreview.district || '............'}</td>
                                  <td className="pb-3 pt-0 px-1 border-is border-gray-400 text-center" dir="ltr">{showContractPreview.parcelNumber || '............'}</td>
                                  <td className="pb-3 pt-0 px-1 border-is border-gray-400 text-center" dir="ltr">{showContractPreview.sectorNumber || '............'}</td>
                                  <td className="pb-3 pt-0 px-1 text-center">{showContractPreview.sectorName || '............'}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Contract Terms */}
                        <div className="text-[9.5pt] leading-[1.6] space-y-1 mb-3">
                          <p>{tForLang(contractLang, 'contracts.template.term2', { price: showContractPreview.term2Details || '................................', deposit: showContractPreview.term2Currency || '..................' })}</p>
                          <p className="pe-4">{tForLang(contractLang, 'contracts.template.term2Part2')}</p>
                          <p>{tForLang(contractLang, 'contracts.template.term3', { penalty: showContractPreview.term3Penalty || '..................' })}</p>
                          <p>{tForLang(contractLang, 'contracts.template.term4', { penalty: showContractPreview.guarantor || '..............................' })}</p>
                          <p>{tForLang(contractLang, 'contracts.template.term5', { person: showContractPreview.term5Details || '................................' })}</p>
                          <p>{tForLang(contractLang, 'contracts.template.term6')}</p>
                          <p>{tForLang(contractLang, 'contracts.template.term7', { percent: showContractPreview.commissionPercent || '........', name: showContractPreview.brokerName || '.....................' })}</p>
                          <p>{tForLang(contractLang, 'contracts.template.term8', { date: showContractPreview.vacateDate ? formatDate(showContractPreview.vacateDate) : '......../......../20........' })}</p>
                          <p>{tForLang(contractLang, 'contracts.template.term9', { rent: showContractPreview.witnessDetails || '..................' })}</p>
                        </div>

                        {/* Important Notice */}
                        <div className="text-[9.5pt] mb-1 p-1 pb-2 bg-gray-50 border border-gray-300 rounded flex justify-center flex-col">
                          <div className="flex gap-1 -mt-2"><span className="font-bold text-black">{tForLang(contractLang, 'contracts.template.noteLabel')}</span>
                            <span className="text-gray-700">{tForLang(contractLang, 'contracts.template.validityNote')}</span></div>
                        </div>

                        {/* Notes */}
                        {showContractPreview.notes && (
                          <div className="text-[9.5pt] mb-3 p-2.5 pt-1 bg-gray-50 border border-gray-300 rounded">
                            <div className="-mt-2">
                              <div className="font-bold text-black mb-1">{tForLang(contractLang, 'contracts.notes')} :</div>
                              <pre className="text-gray-700 font-sans text-[9.5pt] whitespace-pre-wrap break-words leading-[1.5em] h-[6.2em] overflow-hidden block">{showContractPreview.notes}</pre>
                            </div>
                          </div>
                        )}

                        {/* Signatures */}
                        <table className="w-full mt-6 text-[9.5pt] border-collapse table-fixed" dir={language === 'en' ? 'ltr' : 'rtl'}>
                          <tbody>
                            <tr>
                              <td className="w-1/4 text-end align-top px-2 break-words">
                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.sellerSig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{showContractPreview.sellerSignatureName || ''}</p>
                              </td>
                              <td className="w-1/4 text-center align-top px-2 break-words">
                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness1Sig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{showContractPreview.witness1 || ''}</p>
                              </td>
                              <td className="w-1/4 text-center align-top px-2 break-words">
                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness2Sig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{showContractPreview.witness2 || ''}</p>
                              </td>
                              <td className="w-1/4 text-start align-top px-2 break-words">
                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.buyerSig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{showContractPreview.buyerSignatureName || ''}</p>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )
    }

  // ═══════════════════════════════════════════════════════════════
  // CLIENT LIST (default view)
  // ═══════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-3">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
                <Users size={20} />
              </div>
              <div>
                <h1 className="text-xl font-black text-gray-900 tracking-tight flex items-center gap-2">
                  {t('clients.title')}
                  <span className="text-[9px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full uppercase tracking-widest border border-blue-100">
                    {t('clients.subtitle')}
                  </span>
                </h1>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="flex items-center gap-2">
              <div className="bg-white rounded-xl px-4 py-2 border border-gray-100 shadow-sm">
                <div className="text-[9px] text-gray-400 font-black uppercase tracking-widest">{t('clients.title')}</div>
                <div className="text-lg font-black text-gray-900">{clients.length}</div>
              </div>
              <div className="bg-white rounded-xl px-4 py-2 border border-gray-100 shadow-sm">
                <div className="text-[9px] text-gray-400 font-black uppercase tracking-widest">{t('clients.totalContracts')}</div>
                <div className="text-lg font-black text-gray-900">{activeContracts.length}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
        {/* Search & Add Bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-3 mb-5">
          <div className="flex flex-col lg:flex-row gap-3">
            {/* Search */}
            <div className="flex-1 relative group">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 transition-colors group-focus-within:text-blue-500" />
              <input type="text" value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder={t('clients.searchPlaceholder')}
                className="w-full ps-10 pe-4 py-2.5 bg-gray-50 border border-transparent rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 outline-none text-sm font-bold transition-all"
              />
              {query && (
                <button onClick={() => setQuery('')} className="absolute end-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Rent / Sold / All filter tabs */}
            <div className="flex items-center gap-1 bg-gray-100/50 p-1 rounded-xl flex-shrink-0">
              {[
                { value: 'all', label: '👥 ' + (t('navigation.all') || 'All') },
                { value: 'rent', label: '🏠 ' + (t('archive.rented') || 'Rent') },
                { value: 'sold', label: '🏷️ ' + (t('listings.soldTitle') || 'Sold') },
              ].map(opt => (
                <button key={opt.value} onClick={() => setClientTypeFilter(opt.value)}
                  className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${clientTypeFilter === opt.value
                    ? opt.value === 'rent' ? 'bg-orange-500 text-white shadow-sm'
                      : opt.value === 'sold' ? 'bg-emerald-500 text-white shadow-sm'
                        : 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-400 hover:text-gray-600'
                    }`}>{opt.label}
                </button>
              ))}
            </div>

          </div>
        </div>

        {/* Client Grid */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">{t('clients.noClients')}</h3>
            <p className="text-gray-500 text-sm">{query ? t('actions.noResults') : t('clients.noClients')}</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {paginatedClients.map((c, index) => {
                const clientContracts = activeContracts.filter(ct => String(ct.clientId) === String(c.id))
                const contractCount = clientContracts.length
                const totalValue = clientContracts.reduce((sum, ct) => sum + (parseFloat(ct.salePrice) || 0), 0)
                const hasRent = clientContracts.some(ct => ct.type === 'rent')
                const rentCount = clientContracts.filter(ct => ct.type === 'rent').length
                const soldCount = clientContracts.filter(ct => ct.type !== 'rent').length

                return (
                  <div key={c.id}
                    className={`
                      group relative bg-white rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg
                      ${hasRent ? 'ring-1 ring-orange-300 shadow-sm' : 'border border-gray-100 shadow-sm'}
                    `}
                  >
                    {/* Top Accent Bar */}
                    <div className={`h-1.5 w-full ${hasRent ? 'bg-gradient-to-r from-orange-400 to-orange-600' : 'bg-gradient-to-r from-blue-500 to-indigo-600'}`} />

                    {/* Card Content */}
                    <div className="p-4">
                      {/* Identity Section */}
                      <div className="flex items-center gap-3 mb-4">
                        <div className={`
                          w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-base shadow-md
                          ${hasRent ? 'bg-gradient-to-br from-orange-400 to-red-500' : 'bg-gradient-to-br from-blue-500 to-indigo-700'}
                        `}>
                          {String(c.name || c.phone || 'U')[0].toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                            <h3 className="font-extrabold text-gray-900 text-sm tracking-tight truncate">{c.name || '—'}</h3>
                            {hasRent && (
                              <span className="bg-orange-100 text-orange-600 text-[8px] px-1.5 py-0.5 rounded font-black uppercase">
                                {t('archive.rented') || 'RENT'}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-bold text-gray-400 flex items-center gap-1">
                            <Phone size={10} className="text-gray-300" /> {c.phone}
                          </p>
                        </div>
                      </div>

                      {/* Stats Row - Compact */}
                      <div className="flex gap-2 mb-3">
                        <div className={`flex-1 p-2.5 rounded-xl ${hasRent ? 'bg-orange-50' : 'bg-blue-50'}`}>
                          <div className="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-0.5">{t('clients.totalContracts')}</div>
                          <div className="flex items-baseline gap-1.5">
                            <span className={`text-lg font-black ${hasRent ? 'text-orange-700' : 'text-blue-700'}`}>{contractCount}</span>
                            {contractCount > 0 && (
                              <div className="flex gap-1 text-[8px] font-bold">
                                {rentCount > 0 && <span className="text-orange-500">{rentCount}R</span>}
                                {soldCount > 0 && <span className="text-emerald-500">{soldCount}S</span>}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex-1 p-2.5 rounded-xl bg-emerald-50">
                          <div className="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-0.5">{t('clients.totalValue')}</div>
                          <div className="text-lg font-black text-emerald-700 truncate">
                            <span className="text-xs opacity-50">$</span>{formatCurrency(totalValue)}
                          </div>
                        </div>
                      </div>

                      {/* View Action */}
                      <button
                        onClick={() => setSelectedClient(c)}
                        className="w-full py-2.5 bg-gray-900 text-white rounded-xl font-bold text-xs transition-all hover:bg-black hover:shadow-md flex items-center justify-center gap-1.5 active:scale-95"
                      >
                        <Eye size={14} />
                        {t('actions.view')}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Pagination Controls */}
            {filtered.length > 0 && (
              <div className="sticky bottom-0 bg-white/90 backdrop-blur-sm border-t border-gray-100 mt-6 -mx-4 px-4 sm:-mx-6 sm:px-6">
                <Pagination
                  currentPage={currentPage}
                  totalItems={filtered.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
