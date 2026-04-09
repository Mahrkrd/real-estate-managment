import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useContractStore, useLanguageStore } from '../lib/data'
import { useAuthStore } from '../lib/auth'
import FinancialReceiptA5 from './FinancialReceiptA5'
import RentContractPaper from './RentContractPaper'
import SaleContractPaper from './SaleContractPaper'
import InfiniteScrollSentinel from './InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'
import {
    Search, FileText, Calendar, Phone, User, Building2, DollarSign,
    Filter, Download, Eye, Plus, X, ChevronDown, ChevronUp, Clock,
    TrendingUp, FileCheck, CheckCircle2, Grid3X3, List, Printer,
    Copy, ArrowLeft, Receipt, Save, Globe, Trash2
} from 'lucide-react'

/**
 * Embeddable panel showing all contracts for a specific owner (as seller OR buyer).
 *
 * Props:
 *   ownerId      – owner ID to filter by
 *   ownerName    – display name
 *   user         – authenticated user object
 *   t            – translation function
 *   language     – current UI language code
 */
export default function OwnerContractsPanel({ ownerId, ownerName, user, t, language, projectId }) {
    const { can, canUseContractLanguage } = useAuthStore()
    const { tForLang } = useLanguageStore()
    const { fetchContracts, deleteContract, updateContract, copyContractGroup } = useContractStore()

    // ─── Local state ──────────────────────────────────────────
    const [contracts, setContracts] = useState([])
    const [totalItems, setTotalItems] = useState(0)
    const [isLoading, setIsLoading] = useState(false)

    const [contractLang, setContractLang] = useState(() => user?.default_contract_language || language || 'badini')
    const [showContractPreview, setShowContractPreview] = useState(null)
    const [previewTab, setPreviewTab] = useState('land')
    const [searchQuery, setSearchQuery] = useState('')
    const [dateFilter, setDateFilter] = useState('')
    const [typeFilter, setTypeFilter] = useState('all')
    const [viewMode, setViewMode] = useState('table')
    const [sortBy, setSortBy] = useState('date')
    const [sortOrder, setSortOrder] = useState('desc')
    const [infinitePage, setInfinitePage] = useState(1)
    const [hasMore, setHasMore] = useState(true)
    const [isFetchingMore, setIsFetchingMore] = useState(false)
    const [highlightedContractId, setHighlightedContractId] = useState(null)
    const [showPermanentDeleteConfirm, setShowPermanentDeleteConfirm] = useState(null)
    const [selectedContract, setSelectedContract] = useState(null)

    // Step-2 (finance) modal
    const [financeModalContract, setFinanceModalContract] = useState(null)
    const [financialData, setFinancialData] = useState({})
    const [isSavingFinance, setIsSavingFinance] = useState(false)

    const highlightedCardRef = useRef(null)
    const contractPreviewRef = useRef(null)
    const itemsPerPage = 12

    // ─── Fetch contracts filtered by owner (BOTH seller AND buyer roles) ────
    // ─── Determine this owner's role in a contract ────────────
    const getOwnerRole = useCallback((contract) => {
        const id = String(ownerId)
        const isRent = contract.type === 'rent' || contract.contract_type === 'rent'
        // Compare as strings to avoid int/string mismatch
        if (contract.buyer_owner_id && String(contract.buyer_owner_id) === id) {
            return isRent ? t('archive.tenant') : t('archive.buyer')
        }
        if (contract.owner_id && String(contract.owner_id) === id) {
            return isRent ? t('archive.landlord') : t('archive.seller')
        }
        // Legacy: no FK IDs set — default to Seller (listing owner side)
        return isRent ? t('archive.landlord') : t('archive.seller')
    }, [ownerId])

    // ─── Fetch ALL contracts for this owner (backend returns both seller + buyer) ───
    const fetchContractData = useCallback(async (pageNum = 1) => {
        if (!user || !ownerId) return
        if (pageNum === 1) setIsLoading(true)
        else setIsFetchingMore(true)
        try {
            // Single call — the backend already filters owner_id OR buyer_owner_id in one query
            const allContracts = await fetchContracts({
                owner_id: ownerId,
                ...(projectId ? { project_id: projectId } : {}),
                page: pageNum,
                per_page: itemsPerPage,
                search: searchQuery || undefined,
                date: dateFilter || undefined,
                type: typeFilter !== 'all' ? typeFilter : undefined,
                sort_by: sortBy,
                sort_order: sortOrder,
            })

            // Tag each contract with the owner's role in that contract
            const tagged = (allContracts || []).map(c => ({
                ...c,
                ownerRole: getOwnerRole(c),
            }))

            if (pageNum === 1) {
                setContracts(tagged)
            } else {
                setContracts(prev => [...prev, ...tagged])
            }
            const total = useContractStore.getState().totalItems ?? tagged.length
            setTotalItems(total)
            setHasMore(pageNum * itemsPerPage < total)
        } catch (e) {
            console.error('OwnerContractsPanel fetch failed', e)
            if (pageNum === 1) {
                setContracts([])
                setTotalItems(0)
            }
        } finally {
            setIsLoading(false)
            setIsFetchingMore(false)
        }
    }, [fetchContracts, getOwnerRole, user, ownerId, searchQuery, dateFilter, typeFilter, sortBy, sortOrder])

    // Reset + fetch on filter changes
    useEffect(() => {
        setInfinitePage(1)
        setHasMore(true)
        fetchContractData(1)
    }, [fetchContractData])

    // Refresh on external delete event
    useEffect(() => {
        const handler = () => { setInfinitePage(1); setHasMore(true); fetchContractData(1) }
        window.addEventListener('contract-deleted', handler)
        return () => window.removeEventListener('contract-deleted', handler)
    }, [fetchContractData])

    // Sync contract language
    useEffect(() => {
        if (showContractPreview?.contractLang) {
            setContractLang(showContractPreview.contractLang)
        } else {
            setContractLang(language)
        }
    }, [language, showContractPreview])

    const fetchMoreContracts = useCallback(() => {
        setInfinitePage(prev => {
            const next = prev + 1
            fetchContractData(next)
            return next
        })
    }, [fetchContractData])

    const { sentinelRef } = useInfiniteScroll({ fetchMore: fetchMoreContracts, hasMore, isLoading: isFetchingMore })

    const paginatedContracts = contracts || []
    const stats = { total: totalItems || 0 }

    // ─── Helpers ──────────────────────────────────────────────
    const getOppositePartyInfo = (contract) => {
        // Based on the owner's role, return the opposite party name and phone
        if (!contract.ownerRole) return { name: contract.sellerName, phone: contract.sellerPhone }
        
        if (contract.ownerRole === 'Buyer' || contract.ownerRole === 'Tenant') {
            // Show seller/landlord info
            return { name: contract.sellerName, phone: contract.sellerPhone }
        }
        // Seller or Landlord: show buyer/tenant info
        return { name: contract.buyerName, phone: contract.buyerPhone }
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

    const getCurrencyKey = (currency) => {
        if (!currency) return 'dollar'
        const n = currency.toLowerCase()
        if (n.includes('دینار') || n.includes('dinar') || n === 'دینار') return 'dinar'
        if (n.includes('دولار') || n.includes('dollar') || n === 'دولار' || n === 'دۆلار') return 'dollar'
        return 'dollar'
    }

    const formatCurrency = (amount) => new Intl.NumberFormat('en-US').format(amount || 0)

    const formatDate = (dateString) => {
        if (!dateString) return '-'
        return new Date(dateString).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
    }

    const detectTextDirection = (text) => {
        if (!text || typeof text !== 'string') return 'ltr'
        const rtlRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
        return rtlRegex.test(text) ? 'rtl' : 'ltr'
    }
    const getTextAlign = (text) => detectTextDirection(text) === 'rtl' ? 'right' : 'left'

    // Restrict delete to last active contract per admin
    const maxActiveNumsPerUser = useMemo(() => {
        const map = {}
        ;(contracts || []).forEach(c => {
            if (c.is_hidden || c.isHidden) return
            const uid = String(c.createdBy || c.admin_id)
            const num = c.contract_number || c.contractNumber || ''
            if (!map[uid] || num > map[uid]) map[uid] = num
        })
        return map
    }, [contracts])

    // ─── Finance Modal ────────────────────────────────────────
    const openFinanceModal = (contract) => {
        setFinanceModalContract(contract)
        const currencyKey = getCurrencyKey(contract.term2Currency)
        setFinancialData({
            companyName: user.office_name || contract.companyName || t('contracts.companyName'),
            companySubtitle: contract.companySubtitle || t('contracts.subtitle'),
            receiptDate: new Date().toISOString().split('T')[0],
            paymentPurpose: '',
            reason: '',
            totalAmount: contract.salePrice || '',
            cashAmount: contract.paidAmount || '',
            remainingAmount: contract.remainingAmount || '',
            contractNumber: contract.contractNumber || '',
            receivedFrom: contract.buyerName || '',
            amount: contract.paidAmount || '',
            currencyType: t(`contracts.${currencyKey}`),
            receiverName: contract.sellerName || '',
            payerName: contract.buyerName || '',
            companyPhone1: user.phone_1 || contract.companyPhone1 || '',
            companyPhone2: user.phone_2 || contract.companyPhone2 || '',
            companyManager: user.manager_name || contract.companyManager || '',
            companyCity: user.address || contract.companyAddress || '',
            companyLogo: user.office_logo || contract.companyLogo || '',
        })
    }

    const handleFinancialInput = (field, value) => {
        setFinancialData(prev => {
            const newData = { ...prev, [field]: value }
            if (field === 'totalAmount' || field === 'cashAmount') {
                const total = parseFloat(field === 'totalAmount' ? value : newData.totalAmount) || 0
                const cash = parseFloat(field === 'cashAmount' ? value : newData.cashAmount) || 0
                newData.remainingAmount = Math.max(0, total - cash).toString()
                newData.amount = newData.totalAmount
            }
            return newData
        })
    }

    const handleFinancialSave = async () => {
        if (!financeModalContract || !financeModalContract.id) return
        if (!financialData.receivedFrom || !financialData.totalAmount) {
            alert(t('messages.fillRequired'))
            return
        }
        setIsSavingFinance(true)
        const financePayload = {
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
            companyPhone1: financialData.companyPhone1,
            companyPhone2: financialData.companyPhone2,
            companyCity: financialData.companyCity,
            companyAddress: financialData.companyCity,
            companyManager: financialData.companyManager,
            companySubtitle: financialData.companySubtitle,
            companyLogo: financialData.companyLogo,
            buyerSignatureName: financialData.payerName,
            sellerSignatureName: financialData.receiverName,
        }
        try {
            const normalized = await updateContract(financeModalContract.id, { finance_details: financePayload, status: 'finished' })
            setFinanceModalContract(null)
            if (normalized && showContractPreview?.id === financeModalContract.id) {
                setShowContractPreview(normalized)
                setPreviewTab('finance')
            }
            setContracts(prev => prev.map(c => String(c.id) === String(normalized.id) ? { ...normalized, ownerRole: getOwnerRole(normalized) } : c))
        } catch (e) {
            console.error('Failed to save Step 2', e)
        } finally {
            setIsSavingFinance(false)
        }
    }

    // ─── Delete ───────────────────────────────────────────────
    const handleConfirmDelete = async (contractId) => {
        if (!user) return
        try {
            setShowPermanentDeleteConfirm(null)
            await deleteContract(contractId)
            setContracts(prev => prev.filter(c => String(c.id) !== String(contractId)))
            alert(t('success.contractCancelled'))
        } catch (e) {
            console.error('Delete failed', e)
            alert(t('errors.failedCancelContract') + ': ' + e.message)
        }
    }

    const openDeleteModal = (contractId) => setShowPermanentDeleteConfirm(contractId)

    // ─── Copy Group ───────────────────────────────────────────
    const handleCopyGroup = async (contractId) => {
        if (!user) return
        try {
            const newRecord = await copyContractGroup(contractId, user.id)
            if (newRecord) {
                fetchContractData()
                alert(t('success.contractCopied'))
            }
        } catch (e) {
            console.error('Copy failed', e)
            alert(t('errors.copyFailed') + ': ' + (e.message || 'Error'))
        }
    }

    // ─── PDF / Print ──────────────────────────────────────────
    const handleDownloadPDF = async (contract) => {
        try {
            const element = contractPreviewRef.current
            if (!element) { alert(t('errors.openContractFirst')); return }

            const html2canvas = (await import('html2canvas')).default
            const { jsPDF } = await import('jspdf')

            const contractNum = contract.contractNumber || contract.id
            const sellerName = contract.sellerName || t('contracts.seller')
            const dateStr = contract.contractDate || new Date().toISOString().split('T')[0]
            const filename = `Contract_${contractNum}_${sellerName}_${dateStr}.pdf`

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
                scale: 2, useCORS: true, allowTaint: true, letterRendering: true,
                scrollY: 0, scrollX: 0,
                windowWidth: clone.scrollWidth, windowHeight: clone.scrollHeight,
                backgroundColor: '#ffffff',
            })
            document.body.removeChild(clone)

            const pdf = new jsPDF('p', 'mm', 'a4')
            const imgData = canvas.toDataURL('image/jpeg', 0.95)
            pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297)
            pdf.save(filename)
        } catch (error) {
            console.error('PDF generation failed:', error)
            alert(t('errors.pdfFailed') + '\n\nError: ' + (error.message || error))
        }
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

    const handlePrintContract = async (contract) => {
        try {
            const element = contractPreviewRef.current
            if (!element) { alert(t('errors.openContractFirst')); return }

            const printWindow = window.open('', '_blank')
            if (!printWindow) { alert(t('errors.popupBlocked')); return }

            printWindow.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${t('actions.preparing')}</title></head><body style="display:flex;justify-content:center;align-items:center;height:100vh;font-family:sans-serif;font-size:18px;color:#666;">${t('actions.preparingContract')}</body></html>`)
            printWindow.document.close()

            const html2canvas = (await import('html2canvas')).default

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
                scale: 2, useCORS: true, allowTaint: true, letterRendering: true,
                scrollY: 0, scrollX: 0,
                windowWidth: clone.scrollWidth, windowHeight: clone.scrollHeight,
                backgroundColor: '#ffffff',
            })
            document.body.removeChild(clone)

            const imgData = canvas.toDataURL('image/png')
            const isReceipt = contract.type === 'financial_receipt' || previewTab === 'finance'

            printWindow.document.open()
            printWindow.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Contract #${contract.contractNumber || contract.id}</title><style>@page{size:A4 portrait;margin:0;}*{margin:0;padding:0;box-sizing:border-box;}html,body{width:210mm;height:297mm;margin:0;padding:0;overflow:hidden;background:white;}body{display:flex;justify-content:center;align-items:${isReceipt ? 'flex-start' : 'center'};padding:${isReceipt ? '0' : '1px'};}img{width:${isReceipt ? '210mm' : 'calc(210mm - 2px)'};height:${isReceipt ? '297mm' : 'calc(297mm - 2px)'};object-fit:${isReceipt ? 'contain' : 'fill'};}</style></head><body><img src="${imgData}" onload="setTimeout(function(){window.print();},500)" /></body></html>`)
            printWindow.document.close()
            printWindow.focus()
        } catch (error) {
            console.error('Print failed:', error)
            alert(t('errors.printFailed') + '\n\nError: ' + (error.message || error))
        }
    }

    // ─── Render ───────────────────────────────────────────────
    return (
        <div>
            {/* Header */}
            <div className="bg-white border-b border-gray-200 sticky top-0 z-10 rounded-t-xl">
                <div className="px-4 sm:px-6 py-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <div className="p-1.5 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg text-white">
                                    <FileText className="w-4 h-4" />
                                </div>
                                {t('navigation.contracts-archive')}
                                {ownerName && (
                                    <span className="text-xs font-normal text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                                        {ownerName}
                                    </span>
                                )}
                            </h2>
                        </div>
                    </div>
                </div>
            </div>

            <div className="px-4 sm:px-6 py-4">
                {/* Search & Filter Bar */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-2 mb-4">
                    <div className="flex flex-col lg:flex-row items-center gap-2">
                        {/* View Toggle */}
                        <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden shrink-0">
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

                        {/* Sort Dropdown & Order */}
                        <div className="flex items-center gap-1 shrink-0">
                            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
                                className="ps-3 pe-8 py-1.5 border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-[11px] font-bold bg-white text-gray-700"
                            >
                                <option value="date">{t('clients.sortBy.date')}</option>
                                <option value="seller">{t('clients.sortBy.seller')}</option>
                            </select>
                            <button onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                                className="p-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500 transition-colors"
                            >
                                {sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </button>
                        </div>

                        <div className="h-6 w-px bg-gray-200 hidden lg:block mx-1"></div>

                        {/* Contract Type Filter */}
                        <div className="flex items-center gap-1 bg-gray-50 p-0.5 rounded-lg border border-gray-100 shrink-0">
                            {[
                                { value: 'all', label: t('archive.filterAll'), emoji: '📋' },
                                { value: 'sold', label: t('archive.filterSold'), emoji: '🏷️' },
                                { value: 'rent', label: t('archive.filterRent'), emoji: '🏠' },
                            ].map(opt => (
                                <button
                                    key={opt.value}
                                    onClick={() => setTypeFilter(opt.value)}
                                    className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition-all whitespace-nowrap ${typeFilter === opt.value
                                        ? opt.value === 'rent' ? 'bg-blue-600 text-white shadow-sm'
                                            : opt.value === 'sold' ? 'bg-emerald-600 text-white shadow-sm'
                                                : 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-200'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    {opt.emoji} {opt.label}
                                </button>
                            ))}
                        </div>

                        <div className="h-6 w-px bg-gray-200 hidden lg:block mx-1"></div>

                        {/* Date Filter */}
                        <div className="relative shrink-0">
                            <Calendar className="absolute start-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)}
                                className="ps-8 pe-3 py-1.5 border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-[11px] font-bold w-36 bg-white text-gray-700"
                            />
                        </div>

                        {/* Search Input */}
                        <div className="flex-1 relative w-full lg:w-auto">
                            <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={t('archive.searchPlaceholder') + '...'}
                                className="w-full ps-9 pe-8 py-1.5 border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-[11px] font-bold text-gray-800"
                                dir="auto"
                            />
                            {searchQuery && (
                                <button onClick={() => setSearchQuery('')}
                                    className="absolute end-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Active Filters Bar */}
                    {(searchQuery || dateFilter || typeFilter !== 'all') && (
                        <div className="flex items-center flex-wrap gap-1.5 mt-2 pt-2 border-t border-gray-100">
                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{t('actions.filter')}:</span>
                            {searchQuery && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md text-[10px] font-medium border border-blue-100">
                                    &quot;{searchQuery}&quot;
                                    <button onClick={() => setSearchQuery('')} className="hover:text-blue-900"><X className="w-3 h-3" /></button>
                                </span>
                            )}
                            {dateFilter && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-50 text-purple-700 rounded-md text-[10px] font-medium border border-purple-100">
                                    {formatDate(dateFilter)}
                                    <button onClick={() => setDateFilter('')} className="hover:text-purple-900"><X className="w-3 h-3" /></button>
                                </span>
                            )}
                            {typeFilter !== 'all' && (
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border ${typeFilter === 'rent' ? 'bg-blue-50 text-blue-700 border-blue-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'}`}>
                                    {typeFilter === 'rent' ? `🏠 ${t('archive.filterRent')}` : `🏷️ ${t('archive.filterSold')}`}
                                    <button onClick={() => setTypeFilter('all')} className="hover:opacity-70"><X className="w-3 h-3" /></button>
                                </span>
                            )}
                            <button onClick={() => { setSearchQuery(''); setDateFilter(''); setTypeFilter('all') }}
                                className="text-[10px] text-red-500 hover:text-red-700 font-bold uppercase ps-2"
                            >
                                {t('actions.clear')}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="px-4 sm:px-6 py-4">
                {/* Results */}
                {paginatedContracts.length === 0 ? (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            {isLoading ? (
                                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
                            ) : (
                                <FileText className="w-8 h-8 text-gray-400" />
                            )}
                        </div>
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">
                            {isLoading ? t('actions.loading') : t('clients.noContracts')}
                        </h3>
                        <p className="text-gray-500 text-sm mb-4">
                            {isLoading
                                ? 'Fetching data...'
                                : (searchQuery || dateFilter
                                    ? t('actions.noResults')
                                    : t('archive.noSalesDesc'))}
                        </p>
                    </div>
                ) : viewMode === 'table' ? (
                    /* ───── Table View ───── */
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                                    <tr>
                                        <th className="px-4 py-4 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            {t('clients.propertyHash')}
                                        </th>
                                        <th className="px-4 py-4 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1"><User className="w-3 h-3" /> {t('contracts.oppositeParty') || 'Opposite Party'}</div>
                                        </th>
                                        <th className="px-4 py-4 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1"><Phone className="w-3 h-3" /> {t('contracts.phone')} (تەلەفۆن)</div>
                                        </th>
                                        <th className="px-4 py-4 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {t('contracts.date')}</div>
                                        </th>
                                        <th className="px-4 py-4 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1"><Building2 className="w-3 h-3" /> {t('contracts.propertyInfo')}</div>
                                        </th>
                                        <th className="px-4 py-4 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            {t('contracts.steps')}
                                        </th>
                                        <th className="px-4 py-4 text-end text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            {t('actions.view')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {paginatedContracts.map((contract, index) => {
                                        const isNew = contract.id === highlightedContractId
                                        return (
                                            <tr key={contract.id}
                                                ref={isNew ? highlightedCardRef : null}
                                                className={`transition-colors ${(contract.is_hidden || contract.isHidden)
                                                    ? 'bg-gray-100/70 opacity-60'
                                                    : isNew
                                                        ? 'ring-2 ring-inset ring-blue-400 bg-blue-50/70 animate-pulse'
                                                        : index % 2 === 0 ? 'bg-white hover:bg-blue-50/50' : 'bg-gray-50/30 hover:bg-blue-50/50'
                                                    }`}
                                            >
                                                <td className="px-4 py-4">
                                                    <div className="flex items-center gap-1">
                                                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-sm font-medium ${(contract.is_hidden || contract.isHidden) ? 'bg-gray-200 text-gray-500 line-through' : 'bg-blue-100 text-blue-700'}`}>
                                                            #{contract.contractNumber || contract.id}
                                                        </span>
                                                        {contract.status === 'cancelled' ? (
                                                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-red-500 text-white rounded-md text-[10px] font-bold uppercase tracking-wide">🚫 CANCELLED</span>
                                                        ) : !(contract.is_hidden || contract.isHidden) ? (
                                                            contract.type === 'rent'
                                                                ? <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-blue-500 text-white rounded-md text-[10px] font-bold uppercase tracking-wide">🏠 {t('clients.rentLabel')}</span>
                                                                : <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-emerald-500 text-white rounded-md text-[10px] font-bold uppercase tracking-wide">🏷️ {t('clients.soldLabel')}</span>
                                                        ) : (
                                                            <span className="inline-flex items-center px-1.5 py-0.5 bg-gray-500 text-white rounded text-[9px] font-bold uppercase tracking-wide">
                                                                {t('listings.hidden') || 'Hidden'}
                                                            </span>
                                                        )}
                                                        {/* Role Indicator Badge */}
                                                        {contract.ownerRole && (
                                                            <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide text-white ${
                                                                contract.ownerRole === 'Buyer' ? 'bg-purple-600' :
                                                                contract.ownerRole === 'Tenant' ? 'bg-indigo-600' :
                                                                contract.ownerRole === 'Landlord' ? 'bg-orange-600' :
                                                                'bg-gray-600' // Seller
                                                            }`}>
                                                                {contract.ownerRole === 'Buyer' ? '👤 BUYER' :
                                                                 contract.ownerRole === 'Tenant' ? '🔑 TENANT' :
                                                                 contract.ownerRole === 'Landlord' ? '🏠 LANDLORD' :
                                                                 '💼 SELLER'}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${
                                                            contract.ownerRole === 'Buyer' ? 'bg-gradient-to-br from-purple-400 to-purple-600' :
                                                            contract.ownerRole === 'Tenant' ? 'bg-gradient-to-br from-indigo-400 to-indigo-600' :
                                                            contract.ownerRole === 'Landlord' ? 'bg-gradient-to-br from-orange-400 to-orange-600' :
                                                            'bg-gradient-to-br from-blue-400 to-blue-600'
                                                        }`}>
                                                            {String(getOppositePartyInfo(contract).name || 'U')[0].toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <div className="font-medium text-gray-900 text-sm">{getOppositePartyInfo(contract).name || '-'}</div>
                                                            {user.role === 'super_admin' && contract.createdByName && (
                                                                <div className="text-xs text-gray-500">{t('contracts.by')} {contract.createdByName}</div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <span className="text-sm text-gray-600 font-mono">{getOppositePartyInfo(contract).phone || '-'}</span>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <Clock className="w-4 h-4 text-gray-400" />
                                                        <span className="text-sm text-gray-600">{formatDate(contract.contractDate)}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <span className="text-sm text-gray-900">{contract.propertyTitle || contract.propertyType || '-'}</span>
                                                </td>
                                                <td className="px-4 py-4 text-center">
                                                    <div className="flex flex-col items-center gap-1">
                                                        {(contract.is_hidden || contract.isHidden) ? (
                                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gray-100 text-gray-500 rounded-lg text-xs font-bold w-fit border border-gray-300">
                                                                {t('listings.hidden') || 'Hidden'}
                                                            </span>
                                                        ) : contract.type === 'rent' ? (
                                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-100 text-blue-800 rounded-lg text-xs font-bold w-fit border border-blue-200">
                                                                <span>🏠</span> {t('clients.rentLabel')}
                                                            </span>
                                                        ) : contract.financeContract || contract.type === 'financial_receipt' ? (
                                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold w-fit border border-emerald-200">
                                                                <span>✅</span> {t('contracts.completed')}
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-xs font-bold w-fit border border-amber-200">
                                                                <span>⚠️</span> {t('contracts.step2Pending')}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 text-end">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button onClick={() => setSelectedContract(contract)}
                                                            className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                                                            title={t('tooltips.viewDetails') || 'View Details'}
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </button>
                                                        {(!contract.financeContract && contract.type !== 'financial_receipt' && contract.type !== 'rent') && !!user && (
                                                            <button onClick={() => openFinanceModal(contract)}
                                                                className="p-2 text-amber-600 hover:bg-amber-100 rounded-lg transition-colors"
                                                                title={t('contracts.step2') || 'Complete Step 2'}
                                                            >
                                                                <Plus className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                        {(() => {
                                                            const contractNum = contract.contract_number || contract.contractNumber
                                                            const creatorId = String(contract.createdBy || contract.admin_id)
                                                            const maxNum = maxActiveNumsPerUser[creatorId]
                                                            const isHidden = contract.is_hidden || contract.isHidden
                                                            const isLastContract = contractNum === maxNum
                                                            return !isHidden && !can('view_only') && can('delete_contracts') && isLastContract ? (
                                                                <button onClick={() => openDeleteModal(contract.id)}
                                                                    className="p-2 text-red-400 hover:bg-red-100 rounded-lg transition-colors"
                                                                    title={t('actions.delete') || 'Delete'}
                                                                >
                                                                    <Trash2 className="w-4 h-4 text-red-600" />
                                                                </button>
                                                            ) : null
                                                        })()}
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                        {/* Table Footer */}
                        <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 text-sm text-gray-600">
                            {t('actions.showing')} {paginatedContracts.length} / {totalItems}
                        </div>
                    </div>
                ) : (
                    /* ───── Cards View ───── */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {paginatedContracts.map((contract) => {
                            const isNew = contract.id === highlightedContractId
                            return (
                                <div key={contract.id}
                                    ref={isNew ? highlightedCardRef : null}
                                    className={`rounded-2xl shadow-sm border overflow-hidden transition-all ${(contract.is_hidden || contract.isHidden)
                                        ? 'bg-gray-50 border-gray-300 opacity-70'
                                        : isNew
                                            ? 'bg-white border-blue-400 ring-2 ring-blue-400 shadow-blue-200 shadow-lg animate-pulse'
                                            : 'bg-white border-gray-200 hover:shadow-lg'
                                        }`}>
                                    {/* Card Header */}
                                    <div className={`px-4 py-3 text-white flex items-center justify-between bg-gradient-to-r ${(contract.is_hidden || contract.isHidden)
                                        ? 'from-gray-400 to-gray-500'
                                        : contract.type === 'rent'
                                            ? 'from-blue-500 to-blue-700'
                                            : 'from-emerald-500 to-teal-600'
                                        }`}>
                                        <div className="flex items-center gap-2">
                                            <span className={`font-bold ${(contract.is_hidden || contract.isHidden) ? 'line-through opacity-80' : ''}`}>
                                                #{contract.contractNumber || contract.id}
                                            </span>
                                            {!(contract.is_hidden || contract.isHidden) && (
                                                contract.type === 'rent'
                                                    ? <span className="text-[10px] bg-white/25 px-2 py-0.5 rounded-full font-bold uppercase tracking-wide">🏠 {t('clients.rentLabel')}</span>
                                                    : <span className="text-[10px] bg-white/25 px-2 py-0.5 rounded-full font-bold uppercase tracking-wide">🏷️ {t('clients.soldLabel')}</span>
                                            )}
                                            {(contract.is_hidden || contract.isHidden) && (
                                                <span className="text-[10px] bg-white/25 px-2 py-0.5 rounded-full font-bold uppercase tracking-wide">
                                                    {t('listings.hidden') || 'Hidden'}
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-xs bg-white/20 px-2 py-1 rounded-full">
                                            {formatDate(contract.contractDate)}
                                        </span>
                                    </div>

                                    {/* Card Body */}
                                    <div className="p-4 space-y-3">
                                        {/* Role Badge */}
                                        {contract.ownerRole && (
                                            <div className="mb-2">
                                                <span className={`inline-flex items-center px-2 py-1 rounded-lg text-[10px] font-bold text-white ${
                                                    contract.ownerRole === 'Buyer' ? 'bg-purple-600' :
                                                    contract.ownerRole === 'Tenant' ? 'bg-indigo-600' :
                                                    contract.ownerRole === 'Landlord' ? 'bg-orange-600' :
                                                    'bg-gray-600' // Seller
                                                }`}>
                                                    {contract.ownerRole === 'Buyer' ? '👤 BUYER' :
                                                     contract.ownerRole === 'Tenant' ? '🔑 TENANT' :
                                                     contract.ownerRole === 'Landlord' ? '🏠 LANDLORD' :
                                                     '💼 SELLER'}
                                                </span>
                                            </div>
                                        )}
                                        
                                        {/* Opposite Party */}
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                                                contract.ownerRole === 'Buyer' ? 'bg-gradient-to-br from-blue-400 to-blue-600' :
                                                contract.ownerRole === 'Tenant' ? 'bg-gradient-to-br from-orange-400 to-orange-600' :
                                                contract.ownerRole === 'Landlord' ? 'bg-gradient-to-br from-blue-400 to-blue-600' :
                                                'bg-gradient-to-br from-emerald-400 to-emerald-600'
                                            }`}>
                                                {(getOppositePartyInfo(contract).name || 'U')[0].toUpperCase()}
                                            </div>
                                            <div>
                                                <div className="text-xs text-gray-500">
                                                    {contract.ownerRole === 'Buyer' || contract.ownerRole === 'Tenant' 
                                                        ? (contract.type === 'rent' ? 'Landlord' : 'Seller')
                                                        : (contract.type === 'rent' ? 'Tenant' : 'Buyer')}
                                                </div>
                                                <div className="font-semibold text-gray-900">{getOppositePartyInfo(contract).name || '-'}</div>
                                            </div>
                                        </div>

                                        {/* Info Row (Phone) */}
                                        <div className="pt-2 border-t border-gray-100">
                                            <div className="text-xs text-gray-500 flex items-center gap-1 mb-1">
                                                <Phone className="w-3 h-3" /> {t('contracts.phone')}
                                            </div>
                                            <div className="text-sm font-bold text-gray-700 font-mono tracking-wider">{getOppositePartyInfo(contract).phone || '-'}</div>
                                        </div>

                                        {/* Property */}
                                        {(contract.propertyTitle || contract.propertyType) && (
                                            <div className="bg-gray-50 rounded-lg px-3 py-2">
                                                <div className="text-xs text-gray-500 flex items-center gap-1">
                                                    <Building2 className="w-3 h-3" /> {t('contracts.propertyInfo')}
                                                </div>
                                                <div className="text-sm text-gray-700">{contract.propertyTitle || contract.propertyType}</div>
                                            </div>
                                        )}

                                        {/* Step Status Badges */}
                                        {contract.type !== 'rent' && (
                                            <div className="flex gap-2 pt-1">
                                                {contract.financeContract || contract.type === 'financial_receipt' ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-[10px] font-bold border border-emerald-200">
                                                        <span>✅</span> {t('contracts.completed')}
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-[10px] font-bold border border-amber-200">
                                                        <span>⚠️</span> {t('contracts.step2Pending')}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Card Actions */}
                                    <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
                                        <button onClick={() => setSelectedContract(contract)}
                                            className="px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1"
                                        >
                                            <Eye className="w-4 h-4" /> {t('actions.view')}
                                        </button>
                                        {(!contract.financeContract && contract.type !== 'financial_receipt' && contract.type !== 'rent') && !!user && (
                                            <button onClick={() => openFinanceModal(contract)}
                                                className="px-3 py-1.5 text-sm text-amber-600 hover:bg-amber-100 rounded-lg transition-colors flex items-center gap-1"
                                            >
                                                <Plus className="w-4 h-4" /> {t('contracts.finish')}
                                            </button>
                                        )}
                                        {(() => {
                                            const contractNum = contract.contract_number || contract.contractNumber
                                            const creatorId = String(contract.createdBy || contract.admin_id)
                                            const maxNum = maxActiveNumsPerUser[creatorId]
                                            const isHidden = contract.is_hidden || contract.isHidden
                                            const isLastContract = contractNum === maxNum
                                            return !isHidden && !can('view_only') && can('delete_contracts') && isLastContract ? (
                                                <button onClick={() => openDeleteModal(contract.id)}
                                                    className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-100 rounded-lg transition-colors flex items-center gap-1"
                                                    title={t('actions.delete') || 'Delete'}
                                                >
                                                    <Trash2 className="w-4 h-4 text-red-600" /> {t('actions.delete')}
                                                </button>
                                            ) : null
                                        })()}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}

                {/* Infinite Scroll */}
                {totalItems > 0 && (
                    <InfiniteScrollSentinel
                        sentinelRef={sentinelRef}
                        isLoading={isFetchingMore}
                        hasMore={hasMore}
                        total={totalItems}
                        loadedCount={contracts.length}
                    />
                )}
            </div>

            {/* ───── Contract Details Modal ───── */}
            {selectedContract && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100001] p-4 animate-in fade-in duration-300">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-300">
                        {/* Modal Header */}
                        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-4 text-white flex items-center justify-between sticky top-0">
                            <div>
                                <h3 className="text-lg font-bold">{t('contracts.details')}</h3>
                                <p className="text-sm text-blue-100">#{selectedContract.contractNumber || selectedContract.id}</p>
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
                                        <User className="w-4 h-4" /> {t('contracts.seller')} (فروشیار)
                                    </h4>
                                    <div className="space-y-2">
                                        <div>
                                            <span className="text-xs text-gray-500">{t('property.owner')}</span>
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
                                        <User className="w-4 h-4" /> {t('contracts.buyer')} (بکر)
                                    </h4>
                                    <div className="space-y-2">
                                        <div>
                                            <span className="text-xs text-gray-500">{t('property.owner')}</span>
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
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                                    <Calendar className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                                    <span className="text-xs text-gray-500 block">{t('contracts.date')}</span>
                                    <p className="font-semibold text-gray-900">{formatDate(selectedContract.contractDate)}</p>
                                </div>
                                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                                    <Building2 className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                                    <span className="text-xs text-gray-500 block">{t('property.type')}</span>
                                    <p className="font-semibold text-gray-900">{selectedContract.propertyType || '-'}</p>
                                </div>
                            </div>

                            {/* Property Details */}
                            {selectedContract.propertyTitle && (
                                <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                                    <h4 className="text-sm font-semibold text-amber-700 mb-2">{t('contracts.propertyInfo')}</h4>
                                    <p className="text-gray-700">{selectedContract.propertyTitle}</p>
                                    {selectedContract.houseNumber && (
                                        <p className="text-sm text-gray-500 mt-1">{t('contracts.houseNo')}: {selectedContract.houseNumber}</p>
                                    )}
                                </div>
                            )}

                            {/* Notes */}
                            {selectedContract.notes && (
                                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                                    <h4 className="text-sm font-semibold text-gray-700 mb-2">{t('contracts.notes')}</h4>
                                    <p className="text-gray-600 text-sm whitespace-pre-wrap break-words">{selectedContract.notes}</p>
                                </div>
                            )}

                            {/* Meta */}
                            <div className="text-xs text-gray-400 text-center pt-4 border-t border-gray-100">
                                {t('actions.filter')}: {new Date(selectedContract.createdAt).toLocaleString()}
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3 pt-4 border-t border-gray-100">
                                <button onClick={() => {
                                    setShowContractPreview(selectedContract)
                                    setPreviewTab('land')
                                    setSelectedContract(null)
                                }}
                                    className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-colors font-medium flex items-center justify-center gap-2"
                                >
                                    <Eye className="w-4 h-4" />
                                    {t('contracts.fullContract')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ───── Full Contract Preview Modal ───── */}
            {showContractPreview && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100001] p-4 overflow-y-auto animate-in fade-in duration-300">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-4 animate-in zoom-in-95 duration-300">
                        {/* Modal Header with Actions */}
                        <div className={`${showContractPreview.type === 'rent' ? 'bg-gradient-to-r from-blue-600 to-indigo-700' : 'bg-gradient-to-r from-emerald-600 to-emerald-700'} px-4 py-2 text-white flex items-center justify-between gap-2 sticky top-0 z-10 rounded-t-2xl flex-wrap`}>
                            <div className="flex items-center gap-1.5 min-w-0">
                                <FileText className="w-4 h-4 flex-shrink-0" />
                                <span className="text-xs font-bold truncate max-w-[140px]" title={`#${showContractPreview.contractNumber || showContractPreview.id}`}>
                                    #{showContractPreview.contractNumber || showContractPreview.id}
                                </span>
                            </div>

                            {/* Language Selector */}
                            <div className={`flex items-center gap-1 p-0.5 rounded-lg border ${showContractPreview.type === 'rent' ? 'bg-blue-800/50 border-blue-500/30' : 'bg-emerald-800/50 border-emerald-500/30'}`}>
                                <Globe className={`w-3 h-3 ms-1 ${showContractPreview.type === 'rent' ? 'text-blue-200' : 'text-emerald-200'}`} />
                                {[
                                    { code: 'badini', name: 'Ba' },
                                    { code: 'en', name: 'En' },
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
                                <div className="flex bg-emerald-800/50 p-0.5 rounded-lg">
                                    <button
                                        onClick={() => setPreviewTab('land')}
                                        className={`px-2 py-1 text-[10px] font-bold rounded transition-colors ${previewTab === 'land' ? 'bg-white text-emerald-700 shadow' : 'text-emerald-50 hover:bg-emerald-700'}`}
                                    >
                                        {t('contracts.step1').split(':')[0]}
                                    </button>
                                    <button
                                        onClick={() => setPreviewTab('finance')}
                                        className={`px-2 py-1 text-[10px] font-bold rounded transition-colors ${previewTab === 'finance' ? 'bg-white text-emerald-700 shadow' : 'text-emerald-50 hover:bg-emerald-700'}`}
                                    >
                                        {t('contracts.step2').split(':')[0]}
                                    </button>
                                </div>
                            )}

                            <div className="flex items-center gap-1">
                                {showContractPreview.contractPdf ? (
                                    <>
                                        <button onClick={() => handleDownloadRawPdf(showContractPreview)} className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors" title={t('tooltips.downloadPdf')}>
                                            <Download className="w-4 h-4" />
                                        </button>
                                        <button onClick={() => handlePrintRawPdf(showContractPreview)} className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors" title={t('tooltips.printPdf')}>
                                            <Printer className="w-4 h-4" />
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button onClick={() => handleDownloadPDF(showContractPreview)} className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors" title={t('tooltips.downloadPdf')}>
                                            <Download className="w-4 h-4" />
                                        </button>
                                        <button onClick={() => handlePrintContract(showContractPreview)} className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors" title={t('tooltips.printContract')}>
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

            {/* ───── Step 2 (Finance) Modal ───── */}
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
                                            {t('contracts.receiptTitle')}
                                        </h1>
                                        <p className="text-blue-100 text-sm">{t('contracts.step2')}: {t('contracts.linkingNotice')} #{financeModalContract.contractNumber}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    {/* Language Selector */}
                                    <div className="flex items-center gap-1.5 bg-blue-800/50 p-1 rounded-lg border border-blue-500/30">
                                        <Globe className="w-3 h-3 text-blue-200 ms-1" />
                                        {[
                                            { code: 'badini', name: 'Ba' },
                                            { code: 'en', name: 'En' },
                                            { code: 'ar', name: 'Ar' }
                                        ].filter(lang => canUseContractLanguage(lang.code)).map((lang) => (
                                            <button
                                                key={lang.code}
                                                onClick={() => setContractLang(lang.code)}
                                                className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all ${contractLang === lang.code
                                                    ? 'bg-white text-blue-700 shadow-sm'
                                                    : 'text-blue-100 hover:bg-white/10'
                                                    }`}
                                            >
                                                {lang.name}
                                            </button>
                                        ))}
                                    </div>
                                    <button
                                        onClick={handleFinancialSave}
                                        disabled={isSavingFinance}
                                        className="px-4 sm:px-5 py-2 bg-white text-blue-700 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center gap-2"
                                    >
                                        <Save className="w-4 h-4" />
                                        {isSavingFinance ? t('contracts.saving') : t('contracts.saveAndFinish')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto">
                        <div className="max-w-[1400px] mx-auto p-4 lg:p-6">
                            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                                {/* LEFT: Form */}
                                <div className="space-y-4">
                                    {/* Company Settings */}
                                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                                        <h3 className="text-sm font-bold text-gray-700 mb-4 pb-2 border-b border-gray-100 flex items-center gap-2">
                                            <span className="w-6 h-6 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center text-xs">🏢</span>
                                            {t('contracts.companyInfo')}
                                        </h3>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="col-span-2">
                                                <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companyName')}</label>
                                                <input type="text" value={financialData.companyName || ''} onChange={e => handleFinancialInput('companyName', e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                                            </div>
                                            <div className="col-span-2">
                                                <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companySubtitle') || t('contracts.subtitle')}</label>
                                                <input type="text" value={financialData.companySubtitle || ''} onChange={e => handleFinancialInput('companySubtitle', e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                                            </div>
                                            <div className="col-span-1">
                                                <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companyManager')}</label>
                                                <input type="text" value={financialData.companyManager || ''} onChange={e => handleFinancialInput('companyManager', e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                                            </div>
                                            <div className="col-span-1">
                                                <label className="block text-xs font-medium text-gray-500 mb-1">{t('property.city')}</label>
                                                <input type="text" value={financialData.companyCity || ''} onChange={e => handleFinancialInput('companyCity', e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.phone1')}</label>
                                                <input type="text" value={financialData.companyPhone1 || ''} onChange={e => handleFinancialInput('companyPhone1', e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" dir="ltr" />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.phone2')}</label>
                                                <input type="text" value={financialData.companyPhone2 || ''} onChange={e => handleFinancialInput('companyPhone2', e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" dir="ltr" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Receipt Info */}
                                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                                        <h3 className="text-sm font-bold text-gray-700 mb-5 pb-2 border-b border-gray-100 flex items-center gap-2">
                                            <span className="w-6 h-6 bg-green-100 text-green-600 rounded-lg flex items-center justify-center text-xs">📋</span>
                                            {t('contracts.receiptInfo')}
                                        </h3>
                                        <div className="space-y-4">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.date')}</label>
                                                    <input type="date" value={financialData.receiptDate || ''} onChange={e => handleFinancialInput('receiptDate', e.target.value)}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.receiptNo')}</label>
                                                    <input type="text" value={financialData.contractNumber || ''} readOnly
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-600 cursor-not-allowed font-mono text-center" />
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.payerName')}</label>
                                                    <input type="text" value={financialData.payerName || ''} onChange={e => handleFinancialInput('payerName', e.target.value)}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.receiverName')}</label>
                                                    <input type="text" value={financialData.receiverName || ''} onChange={e => handleFinancialInput('receiverName', e.target.value)}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.receivedFrom')}</label>
                                                <input type="text" value={financialData.receivedFrom || ''} onChange={e => handleFinancialInput('receivedFrom', e.target.value)}
                                                    placeholder={t('contracts.payerName')}
                                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.totalAmount')}</label>
                                                    <input type="number" value={financialData.totalAmount || ''} onChange={e => handleFinancialInput('totalAmount', e.target.value)}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.currency')}</label>
                                                    <select
                                                        value={financialData.currencyType || t('contracts.dollar')}
                                                        onChange={(e) => handleFinancialInput('currencyType', e.target.value)}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-bold text-end"
                                                    >
                                                        <option value={t('contracts.dollar')}>{t('contracts.dollar')}</option>
                                                        <option value={t('contracts.dinar')}>{t('contracts.dinar')}</option>
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.cashAmount')}</label>
                                                    <input type="number" value={financialData.cashAmount || ''} onChange={e => handleFinancialInput('cashAmount', e.target.value)}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.remainingAmount')}</label>
                                                    <input type="number" value={financialData.remainingAmount || 0} readOnly
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-red-50 text-red-600 font-bold font-mono" />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.paymentPurpose')}</label>
                                                <input type="text" value={financialData.paymentPurpose || ''} onChange={e => handleFinancialInput('paymentPurpose', e.target.value)}
                                                    placeholder={t('contracts.paymentPurpose')}
                                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-end">{t('contracts.reason')}</label>
                                                <input type="text" value={financialData.reason || ''} onChange={e => handleFinancialInput('reason', e.target.value)}
                                                    placeholder={t('contracts.reason')}
                                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-end" dir="rtl" />
                                            </div>
                                        </div>

                                        {/* Bottom Save Button */}
                                        <div className="mt-8 pt-6 border-t border-gray-100">
                                            <button
                                                onClick={handleFinancialSave}
                                                disabled={isSavingFinance}
                                                className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-xl shadow-blue-100 active:scale-[0.98] transition-all flex items-center justify-center gap-3 text-lg"
                                            >
                                                {isSavingFinance ? (
                                                    <>
                                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                                        {t('contracts.saving')}
                                                    </>
                                                ) : (
                                                    <>{t('contracts.saveAndFinish')}</>
                                                )}
                                            </button>
                                            <p className="text-center text-gray-400 text-xs mt-4 font-medium">
                                                {t('contracts.linkingNotice')} #{financeModalContract.contractNumber}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* RIGHT: Preview */}
                                <div className="xl:sticky xl:top-4 xl:self-start">
                                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                                            <span className="text-xs font-bold text-gray-700">{t('contracts.receiptPreview')}</span>
                                            <div className="flex gap-1">
                                                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                                <div className="w-2 h-2 rounded-full bg-blue-300"></div>
                                            </div>
                                        </div>
                                        <div className="overflow-hidden bg-gray-200 p-4 sm:p-6 flex justify-center custom-scrollbar max-h-[600px] border-t border-b border-gray-300 relative">
                                            <div ref={contractPreviewRef} className="shadow-2xl bg-white shrink-0 flex flex-col items-center" style={{ width: '210mm', height: '297mm', transform: 'scale(0.6)', transformOrigin: 'top center', marginBottom: '-118.8mm', paddingTop: '3px' }}>
                                                <FinancialReceiptA5 contract={getBrandedData(financialData)} lang={contractLang} />
                                            </div>
                                        </div>
                                        <div className="p-4 bg-blue-50 border-t border-blue-100 flex items-center gap-3">
                                            <Receipt className="w-5 h-5 text-blue-600" />
                                            <p className="text-[10px] text-blue-700 font-bold leading-relaxed" dir="rtl">
                                                {t('contracts.linkingNotice')}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ───── Delete Confirmation Modal ───── */}
            {showPermanentDeleteConfirm && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100001] p-4 animate-in fade-in duration-300">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center animate-in zoom-in-95 duration-300">
                        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Trash2 className="w-6 h-6 text-red-600" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 mb-2">
                            {t('dialogs.cancelContractTitle')}
                        </h3>
                        <p className="text-sm text-gray-500 text-center mb-6 px-2">
                            <span className="block font-bold text-red-600 mb-2">{t('dialogs.cancelContractMessage')}</span>
                            The property will be marked as &apos;Available&apos; again.
                        </p>
                        <div className="flex gap-3">
                            <button onClick={() => setShowPermanentDeleteConfirm(null)}
                                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 transition-colors font-medium font-sans"
                            >
                                {t('actions.cancel')}
                            </button>
                            <button onClick={() => handleConfirmDelete(showPermanentDeleteConfirm)}
                                className="flex-[2] px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-medium font-sans"
                            >
                                {t('dialogs.cancelContract')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
