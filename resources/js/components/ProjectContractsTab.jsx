import { useState, useMemo, useRef, useCallback } from 'react'
import { useContractStore, useLanguageStore } from '../lib/data'
import { useAuthStore } from '../lib/auth'
import SaleContractPaper from './SaleContractPaper'
import RentContractPaper from './RentContractPaper'
import FinancialReceiptA5 from './FinancialReceiptA5'
import InfiniteScrollSentinel from './InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'
import {
  Search, FileText, Calendar, Phone, User, Building2, DollarSign,
  Eye, Plus, X, ChevronDown, ChevronUp, Clock, List, Grid3X3,
  Trash2, Loader2, ScrollText, Globe, Receipt, Save, Printer, Download,
  Copy,
} from 'lucide-react'

export default function ProjectContractsTab({
  contracts,
  contractsLoading,
  projectId,
  user,
  can,
  onContractDeleted,
  onContractUpdated,
}) {
  const contractPreviewRef = useRef(null)
  const { deleteContract, updateContract, copyContractGroup } = useContractStore()
  const { canUseContractLanguage } = useAuthStore()
  const { t, tForLang } = useLanguageStore()

  // ── State ──────────────────────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [viewMode, setViewMode] = useState('table')
  const [sortBy, setSortBy] = useState('date')
  const [sortOrder, setSortOrder] = useState('desc')
  const [visibleCount, setVisibleCount] = useState(12)
  const itemsPerPage = 12

  // Quick details modal
  const [selectedContract, setSelectedContract] = useState(null)
  // Full contract paper preview
  const [showContractPreview, setShowContractPreview] = useState(null)
  const [previewTab, setPreviewTab] = useState('land')
  const [contractLang, setContractLang] = useState(() => user?.default_contract_language || 'badini')

  // Finance (Step 2) modal
  const [financeModalContract, setFinanceModalContract] = useState(null)
  const [financialData, setFinancialData] = useState({})
  const [isSavingFinance, setIsSavingFinance] = useState(false)

  // Delete confirm
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null)

  // ── Text direction detection ───────────────────────────────────────────────
  const detectTextDirection = (text) => {
    if (!text || typeof text !== 'string') return 'ltr'
    const rtlRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
    return rtlRegex.test(text) ? 'rtl' : 'ltr'
  }
  const getTextAlign = (text) => detectTextDirection(text) === 'rtl' ? 'right' : 'left'

  // ── Helpers ────────────────────────────────────────────────────────────────
  const formatDate = (d) => {
    if (!d) return '-'
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }

  const getCurrencyKey = (currency) => {
    if (!currency) return 'dollar'
    const n = String(currency).toLowerCase()
    if (n.includes('dinar') || n.includes('دینار')) return 'dinar'
    return 'dollar'
  }

  const getBrandedData = (data) => {
    if (!data || !user) return data
    return {
      ...data,
      companyName: data.companyName || user.office_name,
      companyLogo: data.companyLogo || data.office_logo || user.office_logo,
      companyPhone1: data.companyPhone1 || user.phone_1,
      companyPhone2: data.companyPhone2 || user.phone_2,
      companyManager: data.companyManager || user.manager_name,
      companyAddress: data.companyAddress || user.address,
      companySubtitle: data.companySubtitle || t('rentContract.subtitle') || t('contracts.subtitle'),
    }
  }

  // ── Filtering / Sorting ────────────────────────────────────────────────────
  const filteredContracts = useMemo(() => {
    let list = contracts || []
    if (typeFilter !== 'all') {
      list = list.filter(c => {
        const type = c.type || c.contract_type || ''
        if (typeFilter === 'rent') return type === 'rent'
        if (typeFilter === 'sold') return type !== 'rent'
        return true
      })
    }
    if (dateFilter) {
      list = list.filter(c => (c.contractDate || c.contract_date || '').startsWith(dateFilter))
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      list = list.filter(c =>
        (c.contractNumber || c.contract_number || '').toLowerCase().includes(q) ||
        (c.sellerName || c.seller_name || '').toLowerCase().includes(q) ||
        (c.buyerName || c.buyer_name || '').toLowerCase().includes(q) ||
        (c.sellerPhone || c.seller_phone || '').includes(q) ||
        (c.propertyTitle || '').toLowerCase().includes(q)
      )
    }
    return [...list].sort((a, b) => {
      let cmp = 0
      if (sortBy === 'date') cmp = new Date(a.contractDate || 0) - new Date(b.contractDate || 0)
      else if (sortBy === 'seller') cmp = (a.sellerName || '').localeCompare(b.sellerName || '')
      else if (sortBy === 'price') cmp = Number(a.salePrice || 0) - Number(b.salePrice || 0)
      return sortOrder === 'desc' ? -cmp : cmp
    })
  }, [contracts, typeFilter, dateFilter, searchQuery, sortBy, sortOrder])

  const visibleContracts = filteredContracts.slice(0, visibleCount)
  const hasMore = visibleCount < filteredContracts.length
  const fetchMore = useCallback(() => setVisibleCount(prev => prev + itemsPerPage), [])
  const { sentinelRef } = useInfiniteScroll({ fetchMore, hasMore, isLoading: false })

  // Max contract number per user (delete restriction — only latest contract can be deleted)
  const maxActiveNumsPerUser = useMemo(() => {
    const map = {}
    ;(contracts || []).forEach(c => {
      if (c.is_hidden || c.isHidden) return
      const uid = String(c.createdBy || c.admin_id)
      const num = c.contractNumber || c.contract_number || ''
      if (!map[uid] || num > map[uid]) map[uid] = num
    })
    return map
  }, [contracts])

  // ── Finance modal ──────────────────────────────────────────────────────────
  const openFinanceModal = (contract) => {
    setFinanceModalContract(contract)
    const currencyKey = getCurrencyKey(contract.term2Currency)
    setFinancialData({
      companyName: user?.office_name || contract.companyName || t('contracts.companyName'),
      companySubtitle: contract.companySubtitle || t('contracts.subtitle'),
      receiptDate: new Date().toISOString().split('T')[0],
      paymentPurpose: '',
      reason: '',
      totalAmount: String(contract.salePrice || contract.sale_price || ''),
      cashAmount: String(contract.paidAmount || contract.paid_amount || ''),
      remainingAmount: String(contract.remainingAmount || contract.remaining_amount || ''),
      contractNumber: contract.contractNumber || contract.contract_number || '',
      receivedFrom: contract.buyerName || contract.buyer_name || '',
      amount: String(contract.paidAmount || contract.paid_amount || ''),
      currencyType: t(`contracts.${currencyKey}`),
      receiverName: contract.sellerName || contract.seller_name || '',
      payerName: contract.buyerName || contract.buyer_name || '',
      companyPhone1: user?.phone_1 || contract.companyPhone1 || '',
      companyPhone2: user?.phone_2 || contract.companyPhone2 || '',
      companyManager: user?.manager_name || contract.companyManager || '',
      companyCity: user?.address || contract.companyAddress || '',
      companyLogo: user?.office_logo || contract.companyLogo || '',
    })
  }

  const handleFinancialInput = (field, value) => {
    setFinancialData(prev => {
      const nd = { ...prev, [field]: value }
      if (field === 'totalAmount' || field === 'cashAmount') {
        const total = parseFloat(field === 'totalAmount' ? value : nd.totalAmount) || 0
        const cash = parseFloat(field === 'cashAmount' ? value : nd.cashAmount) || 0
        nd.remainingAmount = Math.max(0, total - cash).toString()
        nd.amount = nd.totalAmount
      }
      return nd
    })
  }

  const handleFinancialSave = async () => {
    if (!financeModalContract?.id) return
    if (!financialData.receivedFrom || !financialData.totalAmount) {
      alert(t('messages.fillRequired'))
      return
    }
    setIsSavingFinance(true)
    const payload = {
      contractNumber: financialData.contractNumber,
      contractDate: financialData.receiptDate,
      type: 'financial_receipt',
      contractStep: 2,
      receivedFrom: financialData.receivedFrom,
      paymentPurpose: financialData.paymentPurpose,
      reason: financialData.reason,
      salePrice: financialData.totalAmount,
      totalAmount: financialData.totalAmount,
      cashAmount: financialData.cashAmount,
      remainingAmount: financialData.remainingAmount,
      receiptDate: financialData.receiptDate,
      term2Currency: financialData.currencyType,
      sellerName: financialData.receiverName,
      buyerName: financialData.payerName,
      companyName: financialData.companyName,
      companySubtitle: financialData.companySubtitle,
      companyPhone1: financialData.companyPhone1,
      companyPhone2: financialData.companyPhone2,
      companyCity: financialData.companyCity,
      companyAddress: financialData.companyCity,
      companyManager: financialData.companyManager,
      companyLogo: financialData.companyLogo,
      buyerSignatureName: financialData.payerName,
      sellerSignatureName: financialData.receiverName,
    }
    try {
      const normalized = await updateContract(financeModalContract.id, { finance_details: payload, status: 'finished' })
      setFinanceModalContract(null)
      if (normalized) {
        onContractUpdated?.(normalized)
        if (showContractPreview?.id === financeModalContract.id) {
          setShowContractPreview(normalized)
          setPreviewTab('finance')
        }
      }
    } catch (e) {
      console.error('Failed to save Step 2', e)
    } finally {
      setIsSavingFinance(false)
    }
  }

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleConfirmDelete = async (contractId) => {
    setShowDeleteConfirm(null)
    try {
      await deleteContract(contractId)
      onContractDeleted?.()
    } catch (e) {
      console.error('Delete failed', e)
      alert(t('errors.failedCancelContract') + ': ' + e.message)
      onContractDeleted?.()
    }
  }

  // ── Print / Download ───────────────────────────────────────────────────────
  const handlePrintContract = async () => {
    const element = contractPreviewRef.current
    if (!element) return
    const printWindow = window.open('', '_blank')
    if (!printWindow) { alert(t('errors.popupBlocked') || 'Popup blocked'); return }
    printWindow.document.write(`<html><head><meta charset="UTF-8"><title>${t('actions.preparing')}</title></head><body style="display:flex;justify-content:center;align-items:center;height:100vh;font-family:sans-serif;color:#666;">${t('actions.preparing')}</body></html>`)
    printWindow.document.close()
    try {
      const html2canvas = (await import('html2canvas')).default
      const clone = element.cloneNode(true)
      Object.assign(clone.style, { position: 'fixed', top: '0', left: '0', width: '210mm', minHeight: '297mm', zIndex: '-9999', overflow: 'visible', transform: 'none', background: '#ffffff' })
      document.body.appendChild(clone)
      const canvas = await html2canvas(clone, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
      document.body.removeChild(clone)
      const imgData = canvas.toDataURL('image/png')
      printWindow.document.open()
      printWindow.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><style>@page{size:A4 portrait;margin:0}*{margin:0;padding:0}html,body{width:210mm;height:297mm;overflow:hidden;background:white}img{width:210mm;height:297mm;object-fit:fill}</style></head><body><img src="${imgData}" onload="setTimeout(function(){window.print()},500)"/></body></html>`)
      printWindow.document.close()
      printWindow.focus()
    } catch (err) {
      console.error('Print failed:', err)
    }
  }

  const handleDownloadPDF = async () => {
    const element = contractPreviewRef.current
    if (!element || !showContractPreview) return
    try {
      const html2canvas = (await import('html2canvas')).default
      const { jsPDF } = await import('jspdf')
      const clone = element.cloneNode(true)
      Object.assign(clone.style, { position: 'fixed', top: '0', left: '0', width: '210mm', minHeight: '297mm', zIndex: '-9999', overflow: 'visible', transform: 'none', background: '#ffffff' })
      document.body.appendChild(clone)
      const canvas = await html2canvas(clone, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
      document.body.removeChild(clone)
      const pdf = new jsPDF('p', 'mm', 'a4')
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 210, 297)
      pdf.save(`Contract_${showContractPreview.contractNumber || showContractPreview.id}.pdf`)
    } catch (err) {
      console.error('PDF failed:', err)
    }
  }

  // ── Raw PDF support ────────────────────────────────────────────────────────
  const handleDownloadRawPdf = (contract) => {
    try {
      if (!contract || !contract.contractPdf) return
      const a = document.createElement('a')
      a.href = contract.contractPdf
      a.download = `Contract_${contract.contractNumber || contract.id}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
    } catch (e) { console.error('Download raw PDF failed', e) }
  }

  const handlePrintRawPdf = (contract) => {
    try {
      if (!contract || !contract.contractPdf) return
      const w = window.open(contract.contractPdf, '_blank')
      if (!w) return
      w.onload = () => { try { w.print() } catch (e) { console.error(e) } }
    } catch (e) { console.error('Print raw PDF failed', e) }
  }

  // ── Copy contract group ────────────────────────────────────────────────────
  const handleCopyGroup = async (contractId) => {
    if (!user) return
    try {
      const newRecord = await copyContractGroup(contractId, user.id)
      if (newRecord) {
        onContractDeleted?.() // Refresh the list
        alert(t('success.contractCopied') || 'Contract copied')
      }
    } catch (e) {
      console.error('Copy failed', e)
      alert((t('errors.copyFailed') || 'Copy failed') + ': ' + (e.message || 'Error'))
    }
  }

  // ── Loading state ──────────────────────────────────────────────────────────
  if (contractsLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="animate-spin text-primary" />
      </div>
    )
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ── Filter Bar ─────────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-2 mb-4">
        <div className="flex flex-col lg:flex-row items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden shrink-0">
            <button onClick={() => setViewMode('table')} className={`p-2 transition-colors ${viewMode === 'table' ? 'bg-blue-600 text-white' : 'hover:bg-gray-50 text-gray-500'}`}>
              <List className="w-4 h-4" />
            </button>
            <button onClick={() => setViewMode('cards')} className={`p-2 transition-colors ${viewMode === 'cards' ? 'bg-blue-600 text-white' : 'hover:bg-gray-50 text-gray-500'}`}>
              <Grid3X3 className="w-4 h-4" />
            </button>
          </div>

          <div className="h-6 w-px bg-gray-200 hidden lg:block mx-1" />

          {/* Sort */}
          <div className="flex items-center gap-1 shrink-0">
            <select value={sortBy} onChange={e => setSortBy(e.target.value)}
              className="ps-3 pe-8 py-1.5 border border-gray-200 rounded-lg text-[11px] font-bold bg-white text-gray-700 outline-none focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500">
              <option value="date">{t('clients.sortBy.date') || 'Date'}</option>
              <option value="seller">{t('clients.sortBy.seller') || 'Seller'}</option>
              <option value="price">{t('contracts.salePrice') || 'Price'}</option>
            </select>
            <button onClick={() => setSortOrder(p => p === 'asc' ? 'desc' : 'asc')}
              className="p-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500 transition-colors">
              {sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          <div className="h-6 w-px bg-gray-200 hidden lg:block mx-1" />

          {/* Type filter */}
          <div className="flex items-center gap-1 bg-gray-50 p-0.5 rounded-lg border border-gray-100 shrink-0">
            {[
              { value: 'all', label: t('archive.filterAll') || 'All', emoji: '📋' },
              { value: 'sold', label: t('archive.filterSold') || 'Sale', emoji: '🏷️' },
              { value: 'rent', label: t('archive.filterRent') || 'Rent', emoji: '🏠' },
            ].map(opt => (
              <button key={opt.value} onClick={() => setTypeFilter(opt.value)}
                className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition-all whitespace-nowrap ${
                  typeFilter === opt.value
                    ? opt.value === 'rent' ? 'bg-blue-600 text-white shadow-sm'
                    : opt.value === 'sold' ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-200'
                    : 'text-gray-500 hover:text-gray-700'
                }`}>
                {opt.emoji} {opt.label}
              </button>
            ))}
          </div>

          <div className="h-6 w-px bg-gray-200 hidden lg:block mx-1" />

          {/* Date */}
          <div className="relative shrink-0">
            <Calendar className="absolute start-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)}
              className="ps-8 pe-3 py-1.5 border border-gray-200 rounded-lg text-[11px] font-bold w-36 bg-white text-gray-700 outline-none focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500" />
          </div>

          {/* Search */}
          <div className="flex-1 relative w-full lg:w-auto">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder={`${t('archive.searchPlaceholder') || 'Search'}...`}
              className="w-full ps-9 pe-8 py-1.5 border border-gray-200 rounded-lg text-[11px] font-bold text-gray-800 outline-none focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500"
              dir="auto" />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute end-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Active filter chips */}
        {(searchQuery || dateFilter || typeFilter !== 'all') && (
          <div className="flex items-center flex-wrap gap-1.5 mt-2 pt-2 border-t border-gray-100">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{t('actions.filter') || 'Filters'}:</span>
            {searchQuery && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md text-[10px] font-medium border border-blue-100">
                "{searchQuery}" <button onClick={() => setSearchQuery('')}><X className="w-3 h-3" /></button>
              </span>
            )}
            {dateFilter && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-50 text-purple-700 rounded-md text-[10px] font-medium border border-purple-100">
                {formatDate(dateFilter)} <button onClick={() => setDateFilter('')}><X className="w-3 h-3" /></button>
              </span>
            )}
            {typeFilter !== 'all' && (
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border ${typeFilter === 'rent' ? 'bg-blue-50 text-blue-700 border-blue-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'}`}>
                {typeFilter === 'rent' ? `🏠 ${t('archive.filterRent')}` : `🏷️ ${t('archive.filterSold')}`}
                <button onClick={() => setTypeFilter('all')}><X className="w-3 h-3" /></button>
              </span>
            )}
            <button onClick={() => { setSearchQuery(''); setDateFilter(''); setTypeFilter('all') }}
              className="text-[10px] text-red-500 hover:text-red-700 font-bold uppercase ps-2">
              {t('actions.clear') || 'Clear'}
            </button>
          </div>
        )}
      </div>

      {/* ── Content ────────────────────────────────────────────────────── */}
      {(contracts || []).length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center border border-gray-100">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl">
            <ScrollText size={28} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{t('contracts.noContracts') || 'No Contracts Yet'}</h3>
          <p className="text-sm text-gray-500">{t('projects.contractsHint') || 'Contracts appear here after creating them from a listing.'}</p>
        </div>
      ) : filteredContracts.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center border border-gray-100">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl">
            <Search size={28} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{t('actions.noResults') || 'No Results'}</h3>
        </div>
      ) : (
        <>
          {/* ── TABLE VIEW ─────────────────────────────────────────────── */}
          {viewMode === 'table' && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('clients.propertyHash') || '#'}</th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        <div className="flex items-center gap-1"><User className="w-3 h-3" /> {t('contracts.seller') || 'Seller'}</div>
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        <div className="flex items-center gap-1"><Phone className="w-3 h-3" /> {t('contracts.phone') || 'Phone'}</div>
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        <div className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {t('contracts.date') || 'Date'}</div>
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        <div className="flex items-center gap-1"><Building2 className="w-3 h-3" /> {t('contracts.propertyInfo') || 'Property'}</div>
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('contracts.steps') || 'Status'}</th>
                      <th className="px-4 py-3 text-end text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('actions.view') || 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {visibleContracts.map((contract, idx) => {
                      const isRent = contract.type === 'rent' || contract.contract_type === 'rent'
                      const isCompleted = !!(contract.financeContract || contract.finance_contract) || contract.status === 'finished'
                      const contractNum = contract.contractNumber || contract.contract_number
                      const creatorId = String(contract.createdBy || contract.admin_id)
                      const isLast = contractNum === maxActiveNumsPerUser[creatorId]

                      return (
                        <tr key={contract.id}
                          className={`transition-colors ${idx % 2 === 0 ? 'bg-white hover:bg-blue-50/50' : 'bg-gray-50/30 hover:bg-blue-50/50'}`}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-sm font-medium bg-blue-100 text-blue-700">
                                #{contractNum || contract.id}
                              </span>
                              {isRent
                                ? <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-blue-500 text-white rounded-md text-[10px] font-bold uppercase">🏠 {t('clients.rentLabel') || 'Rent'}</span>
                                : <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-emerald-500 text-white rounded-md text-[10px] font-bold uppercase">🏷️ {t('clients.soldLabel') || 'Sale'}</span>
                              }
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                {(contract.sellerName || 'U')[0].toUpperCase()}
                              </div>
                              <span className="font-medium text-gray-900 text-sm">{contract.sellerName || '-'}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-sm text-gray-600 font-mono">{contract.sellerPhone || contract.seller_phone || '-'}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-gray-400" />
                              <span className="text-sm text-gray-600">{formatDate(contract.contractDate)}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-sm text-gray-900">{contract.propertyTitle || contract.propertyType || '-'}</span>
                          </td>
                          <td className="px-4 py-3">
                            {isRent ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-100 text-blue-800 rounded-lg text-xs font-bold border border-blue-200">
                                🏠 {t('clients.rentLabel') || 'Rent'}
                              </span>
                            ) : isCompleted ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold border border-emerald-200">
                                ✅ {t('contracts.completed') || 'Completed'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-xs font-bold border border-amber-200">
                                ⚠️ {t('contracts.step2Pending') || 'Step 2 Pending'}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-end">
                            <div className="flex items-center justify-end gap-1.5">
                              <button onClick={() => setSelectedContract(contract)}
                                className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                                title={t('actions.view') || 'View'}>
                                <Eye className="w-4 h-4" />
                              </button>
                              {!isRent && !isCompleted && user && (
                                <button onClick={() => openFinanceModal(contract)}
                                  className="p-2 text-amber-600 hover:bg-amber-100 rounded-lg transition-colors"
                                  title={t('contracts.step2') || 'Step 2'}>
                                  <Plus className="w-4 h-4" />
                                </button>
                              )}
                              {!can('view_only') && can('delete_contracts') && isLast && (
                                <button onClick={() => setShowDeleteConfirm(contract.id)}
                                  className="p-2 text-red-400 hover:bg-red-100 rounded-lg transition-colors"
                                  title={t('actions.delete') || 'Delete'}>
                                  <Trash2 className="w-4 h-4 text-red-600" />
                                </button>
                              )}
                              {!can('view_only') && (
                                <button onClick={() => handleCopyGroup(contract.id)}
                                  className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"
                                  title={t('actions.copy') || 'Copy'}>
                                  <Copy className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 text-sm text-gray-600">
                {t('actions.showing') || 'Showing'} {visibleContracts.length} / {filteredContracts.length}
              </div>
            </div>
          )}

          {/* ── CARDS VIEW ─────────────────────────────────────────────── */}
          {viewMode === 'cards' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleContracts.map(contract => {
                const isRent = contract.type === 'rent' || contract.contract_type === 'rent'
                const isCompleted = !!(contract.financeContract || contract.finance_contract) || contract.status === 'finished'
                const contractNum = contract.contractNumber || contract.contract_number
                const creatorId = String(contract.createdBy || contract.admin_id)
                const isLast = contractNum === maxActiveNumsPerUser[creatorId]
                const buyerName = contract.buyerName || contract.buyer_name || ''

                return (
                  <div key={contract.id} className="rounded-2xl shadow-sm border bg-white border-gray-200 hover:shadow-lg overflow-hidden transition-all">
                    {/* Header */}
                    <div className={`px-4 py-3 text-white flex items-center justify-between bg-gradient-to-r ${isRent ? 'from-blue-500 to-blue-700' : 'from-emerald-500 to-teal-600'}`}>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">#{contractNum || contract.id}</span>
                        {isRent
                          ? <span className="text-[10px] bg-white/25 px-2 py-0.5 rounded-full font-bold uppercase">🏠 {t('clients.rentLabel') || 'Rent'}</span>
                          : <span className="text-[10px] bg-white/25 px-2 py-0.5 rounded-full font-bold uppercase">🏷️ {t('clients.soldLabel') || 'Sale'}</span>
                        }
                      </div>
                      <span className="text-xs bg-white/20 px-2 py-1 rounded-full">{formatDate(contract.contractDate)}</span>
                    </div>

                    {/* Body */}
                    <div className="p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                          {(contract.sellerName || 'U')[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">{t('contracts.seller') || 'Seller'}</div>
                          <div className="font-semibold text-gray-900">{contract.sellerName || '-'}</div>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-gray-100">
                        <div className="text-xs text-gray-500 flex items-center gap-1 mb-1"><Phone className="w-3 h-3" /> {t('contracts.phone') || 'Phone'}</div>
                        <div className="text-sm font-bold text-gray-700 font-mono">{contract.sellerPhone || contract.seller_phone || '-'}</div>
                      </div>
                      {buyerName && (
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center text-white font-bold">
                            {buyerName[0].toUpperCase()}
                          </div>
                          <div>
                            <div className="text-xs text-gray-500">{t('contracts.buyer') || 'Buyer'}</div>
                            <div className="font-semibold text-gray-900">{buyerName}</div>
                          </div>
                        </div>
                      )}
                      {Number(contract.salePrice || 0) > 0 && (
                        <div className="bg-gray-50 rounded-lg px-3 py-2 flex items-center justify-between">
                          <span className="text-xs text-gray-500">{t('contracts.salePrice') || 'Price'}</span>
                          <span className="font-black text-primary">${Number(contract.salePrice || 0).toLocaleString()}</span>
                        </div>
                      )}
                      {!isRent && (
                        <div className="flex gap-2 pt-1">
                          {isCompleted ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-[10px] font-bold border border-emerald-200">
                              ✅ {t('contracts.completed') || 'Completed'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-[10px] font-bold border border-amber-200">
                              ⚠️ {t('contracts.step2Pending') || 'Step 2 Pending'}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
                      <button onClick={() => setSelectedContract(contract)}
                        className="px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1">
                        <Eye className="w-4 h-4" /> {t('actions.view') || 'View'}
                      </button>
                      {!isRent && !isCompleted && user && (
                        <button onClick={() => openFinanceModal(contract)}
                          className="px-3 py-1.5 text-sm text-amber-600 hover:bg-amber-100 rounded-lg transition-colors flex items-center gap-1">
                          <Plus className="w-4 h-4" /> {t('contracts.finish') || 'Step 2'}
                        </button>
                      )}
                      {!can('view_only') && can('delete_contracts') && isLast && (
                        <button onClick={() => setShowDeleteConfirm(contract.id)}
                          className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-100 rounded-lg transition-colors flex items-center gap-1">
                          <Trash2 className="w-4 h-4" /> {t('actions.delete') || 'Delete'}
                        </button>
                      )}
                      {!can('view_only') && (
                        <button onClick={() => handleCopyGroup(contract.id)}
                          className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex items-center gap-1">
                          <Copy className="w-4 h-4" /> {t('actions.copy') || 'Copy'}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <InfiniteScrollSentinel
            sentinelRef={sentinelRef}
            isLoading={false}
            hasMore={hasMore}
            total={filteredContracts.length}
            loadedCount={visibleContracts.length}
          />
        </>
      )}

      {/* ── Quick Details Modal ─────────────────────────────────────────────── */}
      {selectedContract && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100001] p-4 animate-in fade-in duration-300"
          onClick={() => setSelectedContract(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-300"
            onClick={e => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-4 text-white flex items-center justify-between sticky top-0">
              <div>
                <h3 className="text-lg font-bold">{t('contracts.details') || 'Contract Details'}</h3>
                <p className="text-sm text-blue-100">#{selectedContract.contractNumber || selectedContract.id}</p>
              </div>
              <button onClick={() => setSelectedContract(null)} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                  <h4 className="text-sm font-semibold text-blue-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" /> {t('contracts.seller') || 'Seller'}
                  </h4>
                  <p className="font-medium">{selectedContract.sellerName || '-'}</p>
                  <p className="font-medium font-mono text-sm text-gray-600 mt-1">{selectedContract.sellerPhone || '-'}</p>
                </div>
                <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200">
                  <h4 className="text-sm font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" /> {t('contracts.buyer') || 'Buyer'}
                  </h4>
                  <p className="font-medium">{selectedContract.buyerName || '-'}</p>
                  <p className="font-medium font-mono text-sm text-gray-600 mt-1">{selectedContract.buyerPhone || '-'}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                  <Calendar className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                  <span className="text-xs text-gray-500 block">{t('contracts.date') || 'Date'}</span>
                  <p className="font-semibold text-gray-900 text-sm">{formatDate(selectedContract.contractDate)}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                  <DollarSign className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
                  <span className="text-xs text-gray-500 block">{t('contracts.salePrice') || 'Price'}</span>
                  <p className="font-semibold text-primary text-sm">${Number(selectedContract.salePrice || 0).toLocaleString()}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                  <Building2 className="w-5 h-5 text-blue-500 mx-auto mb-1" />
                  <span className="text-xs text-gray-500 block">{t('property.type') || 'Type'}</span>
                  <p className="font-semibold text-gray-900 text-sm">{selectedContract.propertyType || selectedContract.type || '-'}</p>
                </div>
              </div>
              {selectedContract.propertyTitle && (
                <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                  <h4 className="text-sm font-semibold text-amber-700 mb-2">{t('contracts.propertyInfo') || 'Property'}</h4>
                  <p className="text-gray-700">{selectedContract.propertyTitle}</p>
                </div>
              )}
              {selectedContract.notes && (
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">{t('contracts.notes') || 'Notes'}</h4>
                  <p className="text-gray-600 text-sm whitespace-pre-wrap">{selectedContract.notes}</p>
                </div>
              )}
              <div className="flex gap-3 pt-4 border-t border-gray-100">
                <button onClick={() => { setShowContractPreview(selectedContract); setPreviewTab('land'); setSelectedContract(null) }}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-colors font-medium flex items-center justify-center gap-2">
                  <Eye className="w-4 h-4" /> {t('contracts.fullContract') || 'View Full Contract'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Full Contract Preview Modal ─────────────────────────────────────── */}
      {showContractPreview && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100001] p-4 overflow-y-auto animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-4 animate-in zoom-in-95 duration-300">
            {/* Modal header */}
            <div className={`${showContractPreview.type === 'rent' ? 'bg-gradient-to-r from-blue-600 to-indigo-700' : 'bg-gradient-to-r from-emerald-600 to-emerald-700'} px-4 py-2 text-white flex items-center justify-between gap-2 sticky top-0 z-10 rounded-t-2xl flex-wrap`}>
              <div className="flex items-center gap-1.5 min-w-0">
                <FileText className="w-4 h-4 shrink-0" />
                <span className="text-xs font-bold truncate max-w-[160px]">#{showContractPreview.contractNumber || showContractPreview.id}</span>
              </div>

              {/* Language selector */}
              <div className={`flex items-center gap-1 p-0.5 rounded-lg border ${showContractPreview.type === 'rent' ? 'bg-blue-800/50 border-blue-500/30' : 'bg-emerald-800/50 border-emerald-500/30'}`}>
                <Globe className={`w-3 h-3 ms-1 ${showContractPreview.type === 'rent' ? 'text-blue-200' : 'text-emerald-200'}`} />
                {[{ code: 'badini', name: 'Ba' }, { code: 'en', name: 'En' }, { code: 'ar', name: 'Ar' }]
                  .filter(l => canUseContractLanguage(l.code))
                  .map(l => (
                    <button key={l.code} onClick={() => setContractLang(l.code)}
                      className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all ${contractLang === l.code
                        ? `bg-white shadow-sm ${showContractPreview.type === 'rent' ? 'text-blue-700' : 'text-emerald-700'}`
                        : `hover:bg-white/10 ${showContractPreview.type === 'rent' ? 'text-blue-100' : 'text-emerald-100'}`
                      }`}>{l.name}</button>
                  ))}
              </div>

              {/* Tab toggle for contracts with finance step */}
              {showContractPreview.financeContract && (
                <div className="flex bg-emerald-800/50 p-0.5 rounded-lg">
                  <button onClick={() => setPreviewTab('land')}
                    className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all ${previewTab === 'land' ? 'bg-white text-emerald-700 shadow-sm' : 'text-emerald-100 hover:bg-white/10'}`}>
                    {t('contracts.step1') || 'Step 1'}
                  </button>
                  <button onClick={() => setPreviewTab('finance')}
                    className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all ${previewTab === 'finance' ? 'bg-white text-emerald-700 shadow-sm' : 'text-emerald-100 hover:bg-white/10'}`}>
                    {t('contracts.step2') || 'Step 2'}
                  </button>
                </div>
              )}

              {/* Header actions */}
              <div className="flex items-center gap-1 ms-auto">
                {showContractPreview.contractPdf ? (
                  <>
                    <button onClick={() => handlePrintRawPdf(showContractPreview)}
                      className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors" title={t('actions.print') || 'Print'}>
                      <Printer className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDownloadRawPdf(showContractPreview)}
                      className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors" title={t('actions.download') || 'Download PDF'}>
                      <Download className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={handlePrintContract}
                      className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors" title={t('actions.print') || 'Print'}>
                      <Printer className="w-4 h-4" />
                    </button>
                    <button onClick={handleDownloadPDF}
                      className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors" title={t('actions.download') || 'Download PDF'}>
                      <Download className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button onClick={() => setShowContractPreview(null)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Contract paper */}
            <div className="p-6 bg-gray-100 overflow-y-auto max-h-[calc(100vh-135pt)]">
              <div ref={contractPreviewRef}
                className="bg-white shadow-2xl relative shrink-0 flex flex-col items-center"
                style={{
                  width: '210mm',
                  minHeight: '297mm',
                  paddingTop: (showContractPreview.type === 'financial_receipt' || previewTab === 'finance') ? '3px' : '0'
                }}>
                {(showContractPreview.type === 'financial_receipt' || previewTab === 'finance') ? (
                  <div className="flex flex-col items-center">
                    <div className="w-[210mm] h-[148.5mm] flex justify-center items-center">
                      <FinancialReceiptA5
                        contract={{ ...getBrandedData(previewTab === 'finance' ? (showContractPreview.financeContract?.receipt_data || showContractPreview.financeContract || {}) : showContractPreview), isCopy: 'customer' }}
                        lang={contractLang} />
                    </div>
                    <div className="w-full border-b-2 border-dashed border-gray-300 relative my-0">
                      <div className="absolute start-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-4 py-1 border border-gray-200 rounded-full text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2 z-10">
                        ✂️ {tForLang(contractLang, 'contracts.cutHere')}
                      </div>
                    </div>
                    <div className="w-[210mm] h-[148.5mm] flex justify-center items-center">
                      <FinancialReceiptA5
                        contract={{ ...getBrandedData(previewTab === 'finance' ? (showContractPreview.financeContract?.receipt_data || showContractPreview.financeContract || {}) : showContractPreview), isCopy: 'office' }}
                        lang={contractLang} />
                    </div>
                  </div>
                ) : showContractPreview.type === 'rent' ? (
                  <RentContractPaper contract={showContractPreview} lang={contractLang} />
                ) : (
                  <SaleContractPaper contract={showContractPreview} lang={contractLang} />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Finance (Step 2) Modal ──────────────────────────────────────────── */}
      {financeModalContract && (
        <div className="fixed inset-0 bg-gray-100 z-[100001] flex flex-col animate-in fade-in duration-300">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 shadow-lg border-b border-blue-500/30 shrink-0">
            <div className="max-w-[1920px] mx-auto px-4 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button onClick={() => setFinanceModalContract(null)} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                    <X className="w-5 h-5 text-white" />
                  </button>
                  <div>
                    <h1 className="text-xl font-bold text-white flex items-center gap-2">
                      <Receipt className="w-5 h-5" />
                      {t('contracts.receiptTitle') || 'Financial Receipt'}
                    </h1>
                    <p className="text-blue-100 text-sm">
                      {t('contracts.step2') || 'Step 2'} — #{financeModalContract.contractNumber}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {/* Language selector */}
                  <div className="flex items-center gap-1.5 bg-blue-800/50 p-1 rounded-lg border border-blue-500/30">
                    <Globe className="w-3 h-3 text-blue-200 ms-1" />
                    {[{ code: 'badini', name: 'Ba' }, { code: 'en', name: 'En' }, { code: 'ar', name: 'Ar' }]
                      .filter(l => canUseContractLanguage(l.code))
                      .map(l => (
                        <button key={l.code} onClick={() => setContractLang(l.code)}
                          className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all ${contractLang === l.code ? 'bg-white text-blue-700 shadow-sm' : 'text-blue-100 hover:bg-white/10'}`}>
                          {l.name}
                        </button>
                      ))}
                  </div>
                  <button onClick={handleFinancialSave} disabled={isSavingFinance}
                    className="px-5 py-2 bg-white text-blue-700 rounded-lg hover:bg-blue-50 disabled:opacity-50 transition-colors font-medium flex items-center gap-2">
                    <Save className="w-4 h-4" />
                    {isSavingFinance ? t('contracts.saving') || 'Saving...' : t('contracts.saveAndFinish') || 'Save & Finish'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-[1400px] mx-auto p-4 lg:p-6">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {/* Form */}
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                    <h3 className="text-sm font-bold text-gray-700 mb-4 pb-2 border-b border-gray-100 flex items-center gap-2">
                      <span className="w-6 h-6 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center text-xs">🏢</span>
                      {t('contracts.companyInfo') || 'Company Info'}
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companyName') || 'Company Name'}</label>
                        <input type="text" value={financialData.companyName || ''} onChange={e => handleFinancialInput('companyName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companySubtitle') || t('contracts.subtitle') || 'Subtitle'}</label>
                        <input type="text" value={financialData.companySubtitle || ''} onChange={e => handleFinancialInput('companySubtitle', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companyManager') || 'Manager'}</label>
                        <input type="text" value={financialData.companyManager || ''} onChange={e => handleFinancialInput('companyManager', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">{t('property.city') || 'City'}</label>
                        <input type="text" value={financialData.companyCity || ''} onChange={e => handleFinancialInput('companyCity', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.phone1') || 'Phone 1'}</label>
                        <input type="text" value={financialData.companyPhone1 || ''} onChange={e => handleFinancialInput('companyPhone1', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" dir="ltr" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.phone2') || 'Phone 2'}</label>
                        <input type="text" value={financialData.companyPhone2 || ''} onChange={e => handleFinancialInput('companyPhone2', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" dir="ltr" />
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h3 className="text-sm font-bold text-gray-700 mb-5 pb-2 border-b border-gray-100 flex items-center gap-2">
                      <span className="w-6 h-6 bg-green-100 text-green-600 rounded-lg flex items-center justify-center text-xs">📋</span>
                      {t('contracts.receiptInfo') || 'Receipt Info'}
                    </h3>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.date') || 'Date'}</label>
                          <input type="date" value={financialData.receiptDate || ''} onChange={e => handleFinancialInput('receiptDate', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.receiptNo') || 'Contract #'}</label>
                          <input type="text" value={financialData.contractNumber || ''} readOnly
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-600 cursor-not-allowed font-mono text-center" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.payerName') || 'Payer'}</label>
                          <input type="text" value={financialData.payerName || ''} onChange={e => handleFinancialInput('payerName', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.receiverName') || 'Receiver'}</label>
                          <input type="text" value={financialData.receiverName || ''} onChange={e => handleFinancialInput('receiverName', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.receivedFrom') || 'Received From'}</label>
                        <input type="text" value={financialData.receivedFrom || ''} onChange={e => handleFinancialInput('receivedFrom', e.target.value)}
                          placeholder={t('contracts.payerName')}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.totalAmount') || 'Total Amount'}</label>
                          <input type="number" value={financialData.totalAmount || ''} onChange={e => handleFinancialInput('totalAmount', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.currency') || 'Currency'}</label>
                          <select value={financialData.currencyType || t('contracts.dollar')}
                            onChange={e => handleFinancialInput('currencyType', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-bold text-end">
                            <option value={t('contracts.dollar')}>{t('contracts.dollar') || 'Dollar'}</option>
                            <option value={t('contracts.dinar')}>{t('contracts.dinar') || 'Dinar'}</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.cashAmount') || 'Cash Amount'}</label>
                          <input type="number" value={financialData.cashAmount || ''} onChange={e => handleFinancialInput('cashAmount', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.remainingAmount') || 'Remaining'}</label>
                          <input type="number" value={financialData.remainingAmount || 0} readOnly
                            className="w-full px-3 py-2 border border-ieed-100 rounded-lg text-sm bg-red-50 text-red-600 font-bold font-mono" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.paymentPurpose') || 'Payment Purpose'}</label>
                        <input type="text" value={financialData.paymentPurpose || ''} onChange={e => handleFinancialInput('paymentPurpose', e.target.value)}
                          placeholder={t('contracts.paymentPurpose')}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.reason') || 'Reason'}</label>
                        <input type="text" value={financialData.reason || ''} onChange={e => handleFinancialInput('reason', e.target.value)}
                          placeholder={t('contracts.reason')}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                      </div>
                    </div>

                    {/* Bottom Save Button */}
                    <div className="mt-8 pt-6 border-t border-gray-100">
                      <button onClick={handleFinancialSave} disabled={isSavingFinance}
                        className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-xl shadow-blue-100 active:scale-[0.98] transition-all flex items-center justify-center gap-3 text-lg disabled:opacity-50">
                        {isSavingFinance
                          ? <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> {t('contracts.saving') || 'Saving...'}</>
                          : t('contracts.saveAndFinish') || 'Save & Finish'
                        }
                      </button>
                      <p className="text-center text-gray-400 text-xs mt-4 font-medium">
                        {t('contracts.linkingNotice') || 'Linked to'} #{financeModalContract.contractNumber}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Live preview */}
                <div className="xl:sticky xl:top-4 xl:self-start">
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                      <span className="text-xs font-bold text-gray-700">{t('contracts.receiptPreview') || 'Receipt Preview'}</span>
                    </div>
                    <div className="overflow-hidden bg-gray-200 p-4 sm:p-6 flex justify-center custom-scrollbar max-h-[600px] border-t border-b border-gray-300 relative">
                      <div ref={contractPreviewRef} className="shadow-2xl bg-white shrink-0 flex flex-col items-center"
                        style={{ width: '210mm', height: '297mm', transform: 'scale(0.6)', transformOrigin: 'top center', marginBottom: '-118.8mm', paddingTop: '3px' }}>
                        <FinancialReceiptA5 contract={getBrandedData(financialData)} lang={contractLang} />
                      </div>
                    </div>
                    <div className="p-4 bg-blue-50 border-t border-blue-100 flex items-center gap-3">
                      <Receipt className="w-5 h-5 text-blue-600" />
                      <p className="text-[10px] text-blue-700 font-bold leading-relaxed" dir="rtl">
                        {t('contracts.linkingNotice') || 'Linked to'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirm Modal ────────────────────────────────────────────── */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100001] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center animate-in zoom-in-95 duration-300">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-red-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">{t('dialogs.cancelContractTitle') || 'Cancel Contract'}</h3>
            <p className="text-sm text-gray-500 mb-6">
              <span className="block font-bold text-red-600 mb-2">{t('dialogs.cancelContractMessage') || 'This action cannot be undone.'}</span>
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 transition-colors font-medium">
                {t('actions.cancel') || 'Cancel'}
              </button>
              <button onClick={() => handleConfirmDelete(showDeleteConfirm)}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-medium">
                {t('actions.confirmDelete') || 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
