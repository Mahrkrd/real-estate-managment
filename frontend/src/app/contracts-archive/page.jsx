'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '../../lib/auth'
import { useContractStore, useClientStore, useLanguageStore, usePropertyStore } from '../../lib/data'
import {
    Search,
    FileText,
    Calendar,
    Phone,
    User,
    Building2,
    DollarSign,
    Filter,
    Download,
    Eye,
    Plus,
    X,
    ChevronDown,
    ChevronUp,
    Clock,
    TrendingUp,
    FileCheck,
    CheckCircle2,
    Grid3X3,
    List,
    Printer,
    Copy,
    ArrowLeft,
    Receipt,
    Save,
    Globe
} from 'lucide-react'
import { Trash2 } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import FinancialReceiptA5 from '../../components/FinancialReceiptA5'
import Pagination from '../../components/Pagination'

export default function ContractsArchivePage() {
    const router = useRouter()
    const { user, can, canUseContractLanguage } = useAuthStore()
    const { contracts, fetchContracts, getContracts, searchContracts, deleteContract, getTotalContractValue, getContractCount, updateContract, clearAllContracts, copyContractGroup } =
        useContractStore()
    const { clearAllClients } = useClientStore()
    const { fetchProperties } = usePropertyStore()
    const getContractById = useContractStore(s => s.getContractById)

    useEffect(() => {
        if (user) {
            fetchContracts()
        }
    }, [user, fetchContracts])

    // When a contract is deleted, refresh property store so restored listings reappear
    useEffect(() => {
        const handler = () => fetchProperties()
        window.addEventListener('contract-deleted', handler)
        return () => window.removeEventListener('contract-deleted', handler)
    }, [fetchProperties])

    const [searchQuery, setSearchQuery] = useState('')
    const [dateFilter, setDateFilter] = useState('')
    const [typeFilter, setTypeFilter] = useState('all') // 'all', 'sold', 'rent'
    const [showFilters, setShowFilters] = useState(false)
    const [viewMode, setViewMode] = useState('table') // 'table' or 'cards'
    const [sortBy, setSortBy] = useState('date') // 'date', 'seller', 'price'
    const [sortOrder, setSortOrder] = useState('desc')
    const [selectedContract, setSelectedContract] = useState(null)
    const [showPermanentDeleteConfirm, setShowPermanentDeleteConfirm] = useState(null)
    const [showContractPreview, setShowContractPreview] = useState(null)
    const [previewTab, setPreviewTab] = useState('land') // 'land' or 'finance'
    const contractPreviewRef = useRef(null)
    const [highlightedContractId, setHighlightedContractId] = useState(null)
    const highlightedCardRef = useRef(null)
    const qsParams = useSearchParams()
    const { t, tForLang, language } = useLanguageStore()
    const [contractLang, setContractLang] = useState(language)
    const [currentPage, setCurrentPage] = useState(1)
    const itemsPerPage = 15

    // Sync contract paper language with system language initially or when contract is opened
    useEffect(() => {
        if (showContractPreview?.contractLang) {
            setContractLang(showContractPreview.contractLang)
        } else {
            setContractLang(language)
        }
    }, [language, showContractPreview])

    // Step 2 Modal state
    const [financeModalContract, setFinanceModalContract] = useState(null)
    const [financialData, setFinancialData] = useState({})
    const [isSavingFinance, setIsSavingFinance] = useState(false)

    // Helper function to normalize currency values to translation keys
    const getCurrencyKey = (currency) => {
        if (!currency) return 'dollar'
        const normalized = currency.toLowerCase()
        if (normalized.includes('دینار') || normalized.includes('dinar') || normalized === 'دینار') return 'dinar'
        if (normalized.includes('دولار') || normalized.includes('dollar') || normalized === 'دولار' || normalized === 'دۆلار') return 'dollar'
        return 'dollar' // default
    }

    const openFinanceModal = (contract) => {
        setFinanceModalContract(contract)
        const currencyKey = getCurrencyKey(contract.term2Currency)
        setFinancialData({
            companyName: contract.companyName || t('contracts.companyName'),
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
            companyPhone1: contract.companyPhone1 || '',
            companyPhone2: contract.companyPhone2 || '',
            companyManager: contract.companyManager || '',
            companyCity: contract.companyAddress || '',
            companyLogo: contract.companyLogo || '',
        })
    }

    const handleFinancialLogoUpload = (e) => {
        const file = e.target.files[0]
        if (file) {
            const reader = new FileReader()
            reader.onloadend = () => {
                setFinancialData(prev => ({ ...prev, companyLogo: reader.result }))
            }
            reader.readAsDataURL(file)
        }
    }

    const handleFinancialInput = (field, value) => {
        setFinancialData(prev => {
            const newData = { ...prev, [field]: value }
            if (field === 'totalAmount' || field === 'cashAmount') {
                const total = parseFloat(field === 'totalAmount' ? value : newData.totalAmount) || 0
                const cash = parseFloat(field === 'cashAmount' ? value : newData.cashAmount) || 0
                newData.remainingAmount = Math.max(0, total - cash).toString()
                // Sync amount to totalAmount as per user requirement for the dinar box display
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
            salePrice: financialData.totalAmount, // Map for archive consistency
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
            await updateContract(financeModalContract.id, { finance_details: financePayload, status: 'finished' })
            const updated = getContractById(financeModalContract.id)
            setFinanceModalContract(null)

            // Reload contracts manually if the store doesn't trigger a re-render
            if (updated && showContractPreview && showContractPreview.id === financeModalContract.id) {
                setShowContractPreview(updated)
            }
        } catch (e) {
            console.error('Failed to save Step 2', e)
        } finally {
            setIsSavingFinance(false)
        }
    }

    // Redirect if not logged in
    useEffect(() => {
        if (!user) {
            router.push('/login')
        }
    }, [user, router])

    // Auto-open contract preview (and optionally highlight) when ?contract=ID or ?highlight=ID is in URL
    useEffect(() => {
        try {
            const contractId = qsParams?.get('contract')
            const highlightId = qsParams?.get('highlight')
            const id = contractId || highlightId
            if (id && contracts && contracts.length > 0) {
                const found = contracts.find(c => c.id === parseInt(id, 10) || String(c.id) === String(id))
                if (found) {
                    // Open preview modal only when ?contract= was used (i.e. user clicked "View")
                    if (contractId) {
                        setShowContractPreview(found)
                    }
                    // Always set highlight so the card glows in the full list
                    setHighlightedContractId(found.id)
                    // Scroll to the highlighted card after a short delay for render
                    setTimeout(() => {
                        if (highlightedCardRef.current) {
                            highlightedCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
                        }
                    }, 400)
                    // Remove highlight after 4 seconds
                    setTimeout(() => setHighlightedContractId(null), 4000)
                    // Clear the query param so it doesn't re-trigger on refresh
                    router.replace('/contracts-archive', { scroll: false })
                }
            }
        } catch (e) {
            // ignore
        }
    }, [contracts, qsParams])

    // Get filtered and sorted contracts
    const filteredContracts = useMemo(() => {
        if (!user) return []

        let results = searchContracts(user, searchQuery, { date: dateFilter, includeHidden: true })

        // Apply type filter
        if (typeFilter === 'rent') {
            results = results.filter(c => c.type === 'rent')
        } else if (typeFilter === 'sold') {
            results = results.filter(c => c.type !== 'rent')
        }

        // Sort results
        results.sort((a, b) => {
            let comparison = 0

            switch (sortBy) {
                case 'date':
                    comparison = new Date(b.contractDate) - new Date(a.contractDate)
                    break
                case 'seller':
                    comparison = (a.sellerName || '').localeCompare(b.sellerName || '')
                    break
                case 'price':
                    comparison = (parseFloat(b.salePrice) || 0) - (parseFloat(a.salePrice) || 0)
                    break
                default:
                    comparison = new Date(b.createdAt) - new Date(a.createdAt)
            }

            return sortOrder === 'asc' ? -comparison : comparison
        })

        return results
    }, [user, searchQuery, dateFilter, typeFilter, sortBy, sortOrder, contracts, searchContracts, highlightedContractId])

    // Calculate paginated contracts
    const indexOfLastItem = currentPage * itemsPerPage
    const indexOfFirstItem = indexOfLastItem - itemsPerPage
    const paginatedContracts = filteredContracts.slice(indexOfFirstItem, indexOfLastItem)

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1)
    }, [searchQuery, dateFilter, typeFilter, sortBy, sortOrder])

    // Stats
    const stats = useMemo(() => {
        if (!user) return { total: 0, value: 0 }
        return {
            total: getContractCount(user),
            value: getTotalContractValue(user)
        }
    }, [user, contracts, getContractCount, getTotalContractValue])

    // Detect text direction based on content
    const detectTextDirection = (text) => {
        if (!text || typeof text !== 'string') return 'ltr'
        // RTL Unicode ranges: Arabic, Hebrew, Kurdish, Persian, etc.
        const rtlRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
        const hasRTL = rtlRegex.test(text)
        return hasRTL ? 'rtl' : 'ltr'
    }

    // Get text alignment based on direction
    const getTextAlign = (text) => {
        const dir = detectTextDirection(text)
        return dir === 'rtl' ? 'right' : 'left'
    }

    // Find the latest active (non-hidden) contract number per admin to restrict deleting
    const maxActiveNumsPerUser = useMemo(() => {
        const map = {}
        contracts.forEach(c => {
            if (c.is_hidden || c.isHidden) return
            const uid = String(c.createdBy || c.admin_id)
            const num = c.contract_number || c.contractNumber || ''
            if (!map[uid] || num > map[uid]) {
                map[uid] = num
            }
        })
        return map
    }, [contracts])

    const handleConfirmDelete = async (contractId) => {
        if (!user) return
        try {
            // Close modal immediately for better UX
            setShowPermanentDeleteConfirm(null)

            // Delete from database and remove from global state
            await deleteContract(contractId)

            // Refresh contracts from server to ensure sync across all system views
            await fetchContracts()

            alert('✓ Contract permanently deleted from the system!')
        } catch (e) {
            console.error('Delete failed', e)
            alert('❌ Failed to delete contract: ' + e.message)
            // Refresh list to restore UI state
            fetchContracts()
        }
    }

    const openDeleteModal = (contractId) => {
        setShowPermanentDeleteConfirm(contractId)
    }

    const handleCopyGroup = async (contractId) => {
        if (!user) return
        try {
            const newRecord = await copyContractGroup(contractId, user.id)
            if (newRecord) {
                // Refresh list
                fetchContracts()
                alert('Contract group copied successfully!')
            }
        } catch (e) {
            console.error('Copy failed', e)
            alert('Copy failed: ' + (e.message || 'Error'))
        }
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

            // Create PDF
            const isReceipt = contract.type === 'financial_receipt' || previewTab === 'finance'
            const pdf = new jsPDF('p', 'mm', 'a4') // Always A4 portrait
            const imgData = canvas.toDataURL('image/jpeg', 0.95)

            pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297) // A4 portrait
            pdf.save(filename)
        } catch (error) {
            console.error('PDF generation failed:', error)
            alert('PDF نەچووە - تکایە دووبارە هەوڵبدە.')
        }

    }

    const handleDownloadRawPdf = (contract) => {
        try {
            if (!contract || !contract.contractPdf) return
            const url = contract.contractPdf
            const a = document.createElement('a')
            a.href = url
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
            // attempt to print once loaded
            w.onload = () => { try { w.print() } catch (e) { console.error(e) } }
        } catch (e) { console.error('Print raw PDF failed', e) }
    }

    const handlePrintContract = async (contract) => {
        const element = contractPreviewRef.current
        const printWindow = window.open('', '_blank')

        // Capture element as image to guarantee single page
        const html2canvas = (await import('html2canvas')).default
        const canvas = await html2canvas(element, {
            scale: 2,
            useCORS: true,
            letterRendering: true,
            scrollY: 0,
            scrollX: 0,
            backgroundColor: '#ffffff',
        })

        const imgData = canvas.toDataURL('image/png')

        const isReceipt = contract.type === 'financial_receipt' || previewTab === 'finance'
        if (isReceipt) {
            printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Contract #${contract.contractNumber || contract.id}</title>
    <style>
        @page {
            size: A4 portrait;
            margin: 0;
        }
        * { margin:0; padding:0; box-sizing: border-box; }
        html, body { 
            width: 210mm; 
            height: 297mm; 
            margin: 0; 
            padding: 0;
            overflow: hidden;
            background: white; 
        }
        body {
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center; 
            padding: 0; 
        }
        img { 
            width: 210mm; 
            height: 297mm;
            object-fit: contain; 
        }
    </style>
</head>
<body>
    <img src="${imgData}" onload="setTimeout(function(){window.print();window.close()},400)" />
</body>
</html>
`)
        } else {
            printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Contract #${contract.contractNumber || contract.id}</title>
    <style>
        @page {
            size: A4 portrait;
            margin: 0;
        }
        * { margin:0; padding:0; box-sizing: border-box; }
        body { 
            width: 210mm; 
            height: 297mm; 
            margin: 0; 
            display: flex; 
            justify-content: center; 
            align-items: center; 
            padding: 1px; 
            background: white; 
        }
        img { 
            width: calc(210mm - 2px); 
            height: calc(297mm - 2px); 
            object-fit: fill; 
        }
    </style>
</head>
<body>
    <img src="${imgData}" />
</body>
</html>
`)
        }

        printWindow.document.close()
        printWindow.focus()

        if (!isReceipt) {
            setTimeout(() => {
                printWindow.print()
                printWindow.close()
            }, 500)
        }
    }

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US').format(amount || 0)
    }

    const formatDate = (dateString) => {
        if (!dateString) return '-'
        return new Date(dateString).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        })
    }

    if (!user) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                                <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl text-white">
                                    <FileText className="w-6 h-6" />
                                </div>
                                {t('navigation.contracts-archive')}
                                <span className="text-sm font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                                    {t('navigation.archive')}
                                </span>
                            </h1>
                            <p className="mt-1 text-sm text-gray-500">
                                {user.role === 'super_admin'
                                    ? t('map.allProperties')
                                    : t('archive.searchPlaceholder')}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {/* Search & Filter Bar */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 mb-6">
                    <div className="flex flex-col lg:flex-row gap-4">
                        {/* Search Input */}
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search by seller name, phone, buyer, property... (گەڕان بە ناو، تەلەفون)"
                                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2
                    focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm"
                                dir="auto"
                            />
                            {searchQuery && (
                                <button onClick={() => setSearchQuery('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>

                        {/* Date Filter */}
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)}
                                className="pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20
                    focus:border-blue-500 outline-none text-sm min-w-[135pt]"
                            />
                        </div>

                        {/* Contract Type Filter */}
                        <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
                            {[
                                { value: 'all', label: t('archive.filterAll'), emoji: '📋' },
                                { value: 'sold', label: t('archive.filterSold'), emoji: '🏷️' },
                                { value: 'rent', label: t('archive.filterRent'), emoji: '🏠' },
                            ].map(opt => (
                                <button
                                    key={opt.value}
                                    onClick={() => setTypeFilter(opt.value)}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${typeFilter === opt.value
                                        ? opt.value === 'rent'
                                            ? 'bg-blue-500 text-white shadow-sm'
                                            : opt.value === 'sold'
                                                ? 'bg-emerald-500 text-white shadow-sm'
                                                : 'bg-white text-gray-700 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    {opt.emoji} {opt.label}
                                </button>
                            ))}
                        </div>

                        {/* Sort Dropdown */}
                        <div className="flex items-center gap-2">
                            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
                                className="px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20
                        focus:border-blue-500 outline-none text-sm bg-white"
                            >
                                <option value="date">{t('clients.sortBy.date')}</option>
                                <option value="seller">{t('clients.sortBy.seller')}</option>
                                <option value="price">{t('clients.sortBy.price')}</option>
                            </select>

                            <button onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                                className="p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                                title={sortOrder === 'asc' ? 'Ascending' : 'Descending'}
                            >
                                {sortOrder === 'asc' ?
                                    <ChevronUp className="w-5 h-5" /> :
                                    <ChevronDown className="w-5 h-5" />}
                            </button>
                        </div>

                        {/* View Toggle */}
                        <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                            <button onClick={() => setViewMode('table')}
                                className={`p-3 transition-colors ${viewMode === 'table' ? 'bg-blue-500 text-white' :
                                    'hover:bg-gray-50'}`}
                            >
                                <List className="w-5 h-5" />
                            </button>
                            <button onClick={() => setViewMode('cards')}
                                className={`p-3 transition-colors ${viewMode === 'cards' ? 'bg-blue-500 text-white' :
                                    'hover:bg-gray-50'}`}
                            >
                                <Grid3X3 className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* Active Filters */}
                    {(searchQuery || dateFilter || typeFilter !== 'all') && (
                        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
                            <span className="text-xs text-gray-500">{t('actions.filter')}:</span>
                            {searchQuery && (
                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded-lg text-xs">
                                    {t('actions.search')}: "{searchQuery}"
                                    <button onClick={() => setSearchQuery('')} className="hover:text-blue-900">
                                        <X className="w-3 h-3" />
                                    </button>
                                </span>
                            )}
                            {dateFilter && (
                                <span
                                    className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-700 rounded-lg text-xs">
                                    {t('contracts.date')}: {formatDate(dateFilter)}
                                    <button onClick={() => setDateFilter('')} className="hover:text-purple-900">
                                        <X className="w-3 h-3" />
                                    </button>
                                </span>
                            )}
                            {typeFilter !== 'all' && (
                                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs ${typeFilter === 'rent' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
                                    }`}>
                                    {typeFilter === 'rent' ? `🏠 ${t('archive.filterRent')}` : `🏷️ ${t('archive.filterSold')}`}
                                    <button onClick={() => setTypeFilter('all')} className="hover:opacity-70">
                                        <X className="w-3 h-3" />
                                    </button>
                                </span>
                            )}
                            <button onClick={() => { setSearchQuery(''); setDateFilter(''); setTypeFilter('all'); }}
                                className="text-xs text-red-500 hover:text-red-700 ml-2"
                            >
                                {t('actions.clear')}
                            </button>
                        </div>
                    )}
                </div>

                {/* Results */}
                {filteredContracts.length === 0 ? (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <FileText className="w-8 h-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">{t('clients.noContracts')}</h3>
                        <p className="text-gray-500 text-sm mb-4">
                            {searchQuery || dateFilter
                                ? t('actions.noResults')
                                : t('archive.noSalesDesc')}
                        </p>
                        <p className="text-xs text-gray-400 dir-rtl">هیچ گرێبەستێک نەدۆزرایەوە</p>
                    </div>
                ) : viewMode === 'table' ? (
                    /* Table View */
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                                    <tr>
                                        <th
                                            className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            {t('clients.propertyHash')}
                                        </th>
                                        <th
                                            className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1">
                                                <User className="w-3 h-3" />
                                                {t('contracts.seller')} (فروشیار)
                                            </div>
                                        </th>
                                        <th
                                            className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1">
                                                <Phone className="w-3 h-3" />
                                                {t('contracts.phone')} (تەلەفۆن)
                                            </div>
                                        </th>
                                        <th
                                            className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                {t('contracts.date')}
                                            </div>
                                        </th>
                                        <th
                                            className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1">
                                                <Building2 className="w-3 h-3" />
                                                {t('contracts.propertyInfo')}
                                            </div>
                                        </th>
                                        <th
                                            className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1">
                                                <DollarSign className="w-3 h-3" />
                                                {t('contracts.salePrice')}
                                            </div>
                                        </th>
                                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            {t('contracts.steps')}
                                        </th>
                                        <th
                                            className="px-4 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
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
                                                    <div className="flex items-center gap-1.5">
                                                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-sm font-medium ${(contract.is_hidden || contract.isHidden)
                                                            ? 'bg-gray-200 text-gray-500 line-through'
                                                            : 'bg-blue-100 text-blue-700'
                                                            }`}>
                                                            #{contract.contractNumber || contract.id}
                                                        </span>
                                                        {/* Sold / Rent badge */}
                                                        {!(contract.is_hidden || contract.isHidden) && (
                                                            contract.type === 'rent'
                                                                ? <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-blue-500 text-white rounded-md text-[10px] font-bold uppercase tracking-wide">🏠 {t('clients.rentLabel')}</span>
                                                                : <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-emerald-500 text-white rounded-md text-[10px] font-bold uppercase tracking-wide">🏷️ {t('clients.soldLabel')}</span>
                                                        )}
                                                        {(contract.is_hidden || contract.isHidden) && (
                                                            <span className="inline-flex items-center px-1.5 py-0.5 bg-gray-500 text-white rounded text-[9px] font-bold uppercase tracking-wide">
                                                                {t('listings.hidden') || 'Hidden'}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <div
                                                            className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                                            {(contract.sellerName || 'U')[0].toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <div className="font-medium text-gray-900 text-sm">{contract.sellerName || '-'}
                                                            </div>
                                                            {user.role === 'super_admin' && contract.createdByName && (
                                                                <div className="text-xs text-gray-500">{t('contracts.by')} {contract.createdByName}</div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <span className="text-sm text-gray-600 font-mono">{contract.sellerPhone || '-'}</span>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <Clock className="w-4 h-4 text-gray-400" />
                                                        <span className="text-sm text-gray-600">{formatDate(contract.contractDate)}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <span className="text-sm text-gray-900">{contract.propertyTitle || contract.propertyType
                                                        || '-'}</span>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <span className="text-sm font-semibold text-emerald-600">
                                                        ${formatCurrency(contract.salePrice)}
                                                    </span>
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
                                                <td className="px-4 py-4 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button onClick={() => {
                                                            setShowContractPreview(contract)
                                                            setPreviewTab('land')
                                                        }}
                                                            className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                                                            title="View Details"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </button>
                                                        {(!contract.financeContract && contract.type !== 'financial_receipt' && contract.type !== 'rent') && !can('view_only') && can('edit_contracts') && (
                                                            <button onClick={() => openFinanceModal(contract)}
                                                                className="p-2 text-amber-600 hover:bg-amber-100 rounded-lg transition-colors"
                                                                title="Complete Step 2"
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

                                                            // Show delete only for non-hidden, last contract, if user has permission
                                                            return !isHidden && !can('view_only') && can('delete_contracts') && isLastContract ? (
                                                                <button onClick={() => openDeleteModal(contract.id)}
                                                                    className="p-2 text-red-400 hover:bg-red-100 rounded-lg transition-colors"
                                                                    title="Permanently Delete Last Contract"
                                                                >
                                                                    <Trash2 className="w-4 h-4 text-red-600" />
                                                                </button>
                                                            ) : null
                                                        })()}
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    }
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Table Footer */}
                        <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 text-sm text-gray-600">
                            {t('actions.showing')} {filteredContracts.length} / {stats.total}
                        </div>
                    </div>
                ) : (
                    /* Cards View */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                                            {/* Sold / Rent badge */}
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
                                        {/* Seller */}
                                        <div className="flex items-center gap-3">
                                            <div
                                                className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                                                {(contract.sellerName || 'U')[0].toUpperCase()}
                                            </div>
                                            <div>
                                                <div className="text-xs text-gray-500">{t('contracts.seller')} (فروشیار)</div>
                                                <div className="font-semibold text-gray-900">{contract.sellerName || '-'}</div>
                                            </div>
                                        </div>

                                        {/* Info Grid */}
                                        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                                            <div>
                                                <div className="text-xs text-gray-500 flex items-center gap-1">
                                                    <Phone className="w-3 h-3" /> {t('contracts.phone')}
                                                </div>
                                                <div className="text-sm font-medium text-gray-700 font-mono">{contract.sellerPhone || '-'}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-xs text-gray-500 flex items-center gap-1">
                                                    <DollarSign className="w-3 h-3" /> {t('contracts.salePrice')}
                                                </div>
                                                <div className="text-sm font-bold text-emerald-600">${formatCurrency(contract.salePrice)}
                                                </div>
                                            </div>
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

                                        {/* Step Status Badges for Cards */}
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
                                    </div>

                                    {/* Card Actions */}
                                    <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
                                        <button onClick={() => setSelectedContract(contract)}
                                            className="px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-100 rounded-lg transition-colors flex
                        items-center gap-1"
                                        >
                                            <Eye className="w-4 h-4" /> {t('actions.view')}
                                        </button>
                                        {(!contract.financeContract && contract.type !== 'financial_receipt') && !can('view_only') && can('edit_contracts') && (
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
                                                    title="Permanently Delete Last Contract"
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

                {/* Pagination */}
                {filteredContracts.length > 0 && (
                    <Pagination
                        currentPage={currentPage}
                        totalItems={filteredContracts.length}
                        itemsPerPage={itemsPerPage}
                        onPageChange={setCurrentPage}
                    />
                )}
            </div>

            {/* Contract Details Modal */}
            {
                selectedContract && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                            {/* Modal Header */}
                            <div
                                className="bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-4 text-white flex items-center justify-between sticky top-0">
                                <div>
                                    <h3 className="text-lg font-bold">{t('contracts.details')}</h3>
                                    <p className="text-sm text-blue-100">#{selectedContract.contractNumber || selectedContract.id}</p>
                                </div>
                                <button onClick={() => setSelectedContract(null)}
                                    className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                                >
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
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                                        <Calendar className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                                        <span className="text-xs text-gray-500 block">{t('contracts.date')}</span>
                                        <p className="font-semibold text-gray-900">{formatDate(selectedContract.contractDate)}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                                        <DollarSign className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                                        <span className="text-xs text-gray-500 block">{t('contracts.salePrice')}</span>
                                        <p className="font-bold text-emerald-600 text-lg">${formatCurrency(selectedContract.salePrice)}
                                        </p>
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

                                {/* Payment Info */}
                                {(selectedContract.paidAmount || selectedContract.remainingAmount) && (
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-green-50 rounded-xl p-4 border border-green-200 text-center">
                                            <span className="text-xs text-gray-500 block">{t('contracts.paidAmount')}</span>
                                            <p className="font-bold text-green-600 text-lg">${formatCurrency(selectedContract.paidAmount)}
                                            </p>
                                        </div>
                                        <div className="bg-red-50 rounded-xl p-4 border border-red-200 text-center">
                                            <span className="text-xs text-gray-500 block">{t('contracts.remaining')}</span>
                                            <p className="font-bold text-red-600 text-lg">
                                                ${formatCurrency(selectedContract.remainingAmount)}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Notes */}
                                {selectedContract.notes && (
                                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                                        <h4 className="text-sm font-semibold text-gray-700 mb-2">{t('contracts.notes')}</h4>
                                        <p className="text-gray-600 text-sm whitespace-pre-wrap break-words">
                                            {selectedContract.notes}
                                        </p>
                                    </div>
                                )}
                                {/* Meta Info */}
                                <div className="text-xs text-gray-400 text-center pt-4 border-t border-gray-100">
                                    {t('actions.filter')}: {new Date(selectedContract.createdAt).toLocaleString()}
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-3 pt-4 border-t border-gray-100">
                                    <button onClick={() => {
                                        setShowContractPreview(selectedContract)
                                        setSelectedContract(null)
                                    }}
                                        className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl
                        hover:from-blue-600 hover:to-indigo-700 transition-colors font-medium flex items-center
                        justify-center gap-2"
                                    >
                                        <Eye className="w-4 h-4" />
                                        {t('contracts.fullContract')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Full Contract Preview Modal with PDF/Print */}
            {
                showContractPreview && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-4">
                            {/* Modal Header with Actions */}
                            <div
                                className={`${showContractPreview.type === 'rent' ? 'bg-gradient-to-r from-blue-600 to-indigo-700' : 'bg-gradient-to-r from-emerald-600 to-emerald-700'} px-6 py-4 text-white flex items-center justify-between sticky top-0 z-10 rounded-t-2xl`}>
                                <div>
                                    <h3 className="text-lg font-bold flex items-center gap-2">
                                        <FileText className="w-5 h-5" />
                                        {showContractPreview.type === 'rent'
                                            ? `Rent Contract #${showContractPreview.contractNumber || showContractPreview.id}`
                                            : showContractPreview.financeContract
                                                ? `Contract Group #${showContractPreview.contractNumber || showContractPreview.id}`
                                                : `Contract #${showContractPreview.contractNumber || showContractPreview.id}`}
                                    </h3>
                                    <p className={`text-sm ${showContractPreview.type === 'rent' ? 'text-blue-100' : 'text-emerald-100'}`}>{t('contracts.officialView')}</p>
                                </div>

                                {/* Tab toggles if grouped contract */}
                                {showContractPreview.financeContract && (
                                    <div className="flex bg-emerald-800/50 p-1 rounded-lg">
                                        <button
                                            onClick={() => setPreviewTab('land')}
                                            className={`px-4 py-1.5 text-sm font-medium rounded transition-colors ${previewTab === 'land' ? 'bg-white text-emerald-700 shadow' : 'text-emerald-50 hover:bg-emerald-700'}`}
                                        >
                                            {t('contracts.step1')}
                                        </button>
                                        <button
                                            onClick={() => setPreviewTab('finance')}
                                            className={`px-4 py-1.5 text-sm font-medium rounded transition-colors ${previewTab === 'finance' ? 'bg-white text-emerald-700 shadow' : 'text-emerald-50 hover:bg-emerald-700'}`}
                                        >
                                            {t('contracts.step2')}
                                        </button>
                                    </div>
                                )}
                                <div className="flex items-center gap-2">

                                    {showContractPreview.contractPdf ? (
                                        <>
                                            <button onClick={() => handleDownloadRawPdf(showContractPreview)}
                                                className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors flex items-center gap-2"
                                                title="Download PDF">
                                                <Download className="w-4 h-4" />
                                                <span className="hidden sm:inline">{t('contracts.downloadPDF')}</span>
                                            </button>
                                            <button onClick={() => handlePrintRawPdf(showContractPreview)}
                                                className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors flex items-center gap-2"
                                                title="Print PDF">
                                                <Printer className="w-4 h-4" />
                                                <span className="hidden sm:inline">{t('contracts.print')}</span>
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <button onClick={() => handleDownloadPDF(showContractPreview)}
                                                className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors flex items-center gap-2"
                                                title="Download PDF">
                                                <Download className="w-4 h-4" />
                                                <span className="hidden sm:inline">PDF</span>
                                            </button>
                                            <button onClick={() => handlePrintContract(showContractPreview)}
                                                className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors flex items-center gap-2"
                                                title="Print Contract">
                                                <Printer className="w-4 h-4" />
                                                <span className="hidden sm:inline">Print</span>
                                            </button>
                                        </>
                                    )}
                                    <div className="flex items-center gap-3">
                                        <div className="flex items-center gap-1.5 bg-white/20 border border-white/30 rounded-lg px-2 py-1 shadow-sm">
                                            <span className="text-[10px] font-bold text-white/70 uppercase tracking-wider">{t('contracts.paperLanguage')}:</span>
                                            <select
                                                value={contractLang}
                                                onChange={(e) => setContractLang(e.target.value)}
                                                className="text-xs font-bold text-white focus:outline-none bg-transparent cursor-pointer"
                                            >
                                                {[
                                                    { code: 'badini', name: 'Badini' },
                                                    { code: 'sorani', name: 'Sorani' },
                                                    { code: 'en', name: 'English' },
                                                    { code: 'ar', name: 'Arabic' },
                                                    { code: 'tr', name: 'Turkish' }
                                                ].filter(l => canUseContractLanguage(l.code)).map(lang => (
                                                    <option key={lang.code} value={lang.code} className="text-black">{lang.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <button onClick={() => setShowContractPreview(null)}
                                            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                                        >
                                            <X className="w-5 h-5" />
                                        </button>
                                    </div>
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
                                            minHeight: '297mm', // Always show A4 paper size for consistency with "vertical half" design
                                            paddingTop: (showContractPreview.type === 'financial_receipt' || previewTab === 'finance') ? '3px' : '0'
                                        }}>
                                        {(showContractPreview.type === 'financial_receipt' || previewTab === 'finance') ? (
                                            <div className="flex flex-col items-center">
                                                {/* Customer Copy */}
                                                <div className="w-[210mm] h-[148.5mm] flex justify-center items-center">
                                                    <FinancialReceiptA5 contract={{ ...(previewTab === 'finance' ? (showContractPreview.financeContract?.receipt_data || showContractPreview.financeContract || {}) : showContractPreview), isCopy: 'customer' }} lang={contractLang} />
                                                </div>

                                                {/* Dotted Cut Line */}
                                                <div className="w-full border-b-2 border-dashed border-gray-300 relative my-0">
                                                    <div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-4 py-1 border border-gray-200 rounded-full text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2 z-10">
                                                        ✂️ {tForLang(contractLang, 'contracts.cutHere')}
                                                    </div>
                                                </div>

                                                {/* Office Copy */}
                                                <div className="w-[210mm] h-[148.5mm] flex justify-center items-center">
                                                    <FinancialReceiptA5 contract={{ ...(previewTab === 'finance' ? (showContractPreview.financeContract?.receipt_data || showContractPreview.financeContract || {}) : showContractPreview), isCopy: 'office' }} lang={contractLang} />
                                                </div>
                                            </div>
                                        ) : showContractPreview.type === 'rent' ? (
                                            /* ====== RENT CONTRACT PREVIEW ====== */
                                            <div className="contract-preview p-[10mm]"
                                                style={{ position: 'relative', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '9.5pt', lineHeight: 1.45, color: '#0f172a', width: '210mm', minHeight: '297mm', fontWeight: 600 }}>

                                                {/* Header */}
                                                <div className="bg-white text-black border-b-2 border-black" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                                                    <div className="py-3">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex-1 text-right">
                                                                <div className="flex items-center gap-1.5 mb-1">
                                                                    <span className="text-[9.5pt] font-bold text-blue-900">{showContractPreview.companyName || tForLang(contractLang, 'contracts.companyName')}</span>
                                                                </div>
                                                                <p className="text-[9.5pt] text-black font-medium mt-0.5">{tForLang(contractLang, 'rentContract.subtitle')}</p>
                                                                <p className="text-[9.5pt] text-black mt-0.5">
                                                                    {tForLang(contractLang, 'contracts.template.manager')}
                                                                    <span className="text-blue-900 font-bold">{showContractPreview.companyManager || tForLang(contractLang, 'contracts.companyManager')}</span>
                                                                </p>
                                                            </div>
                                                            <div className="mx-8 flex flex-col items-center flex-shrink-0">
                                                                {showContractPreview.companyLogo ? (
                                                                    <img src={showContractPreview.companyLogo} alt="Company Logo" className="w-24 h-24 object-contain" />
                                                                ) : (
                                                                    <div className="w-24 h-24 border-2 border-black rounded flex items-center justify-center">
                                                                        <span className="text-[9.5pt] font-bold opacity-30">LOGO</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="flex-1 text-left space-y-1 pl-4">
                                                                <div className="text-blue-900 font-bold text-sm tracking-wide font-mono leading-tight">{showContractPreview.companyPhone1 || ''}</div>
                                                                <div className="text-blue-900 font-bold text-sm tracking-wide font-mono leading-tight">{showContractPreview.companyPhone2 || ''}</div>
                                                                <div className="text-blue-900 text-[9.5pt] font-medium">{showContractPreview.companyAddress || tForLang(contractLang, 'contracts.address')}</div>
                                                                <div className="text-blue-900 text-[9.5pt] font-mono">{showContractPreview.contractNumber || ''}</div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Contract Title */}
                                                <div className="pt-3 pb-2 text-center" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                                                    <h2 className="text-[14pt] font-bold text-blue-900 mb-1">{tForLang(contractLang, 'rentContract.contractTitle')}</h2>
                                                    <div className="flex justify-between items-center text-sm font-medium mt-2">
                                                        <div className="flex items-center gap-1">
                                                            <span>{tForLang(contractLang, 'contracts.template.date')}</span>
                                                            <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{showContractPreview.contractDate ? new Date(showContractPreview.contractDate).getDate() : '....'}</span>
                                                            <span>/</span>
                                                            <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{showContractPreview.contractDate ? new Date(showContractPreview.contractDate).getMonth() + 1 : '....'}</span>
                                                            <span>/</span>
                                                            <span className="text-blue-900 font-bold">{showContractPreview.contractDate ? new Date(showContractPreview.contractDate).getFullYear() : '....'}</span>
                                                        </div>
                                                        <div className="flex gap-3 text-xs">
                                                            {['cash', 'bank', 'check'].map(m => (
                                                                <label key={m} className="flex items-center gap-1">
                                                                    <input type="checkbox" checked={showContractPreview.paymentMethod === m} readOnly className="w-3.5 h-3.5 accent-black" />
                                                                    <span className="font-medium capitalize">{m}</span>
                                                                </label>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Main Content */}
                                                <div className="py-2 text-[9.5pt] leading-relaxed" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                                                    {/* Landlord Info */}
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <span className="font-bold text-sm">{tForLang(contractLang, 'rentContract.landlord')} :</span>
                                                        <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 text-blue-900 font-bold text-sm">{showContractPreview.landlordName || showContractPreview.sellerName || '............................................................'}</span>
                                                        <span className="font-medium">{tForLang(contractLang, 'contracts.phone')} :</span>
                                                        <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{showContractPreview.landlordPhone || showContractPreview.sellerPhone || '..........................'}</span>
                                                    </div>
                                                    {/* Tenant Info */}
                                                    <div className="flex items-center gap-2 mb-3">
                                                        <span className="font-bold text-sm">{tForLang(contractLang, 'rentContract.tenant')} :</span>
                                                        <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 mr-4 text-blue-900 font-bold text-sm">{showContractPreview.tenantName || showContractPreview.buyerName || '............................................................'}</span>
                                                        <span className="font-medium">{tForLang(contractLang, 'contracts.phone')} :</span>
                                                        <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{showContractPreview.tenantPhone || showContractPreview.buyerPhone || '..........................'}</span>
                                                    </div>

                                                    <div className="text-[11pt] text-gray-600 mb-3 leading-tight">
                                                        {tForLang(contractLang, 'contracts.template.agreementNotice')}
                                                    </div>

                                                    {/* Property Table */}
                                                    <div className="mb-2">
                                                        <p className="text-[9.5pt] font-medium mb-2">{tForLang(contractLang, 'contracts.template.propertyClause')}</p>
                                                        <div className="border border-gray-400">
                                                            <table className="w-full text-[9.5pt] border-collapse">
                                                                <thead className="bg-gray-100">
                                                                    <tr>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.type')}</th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.houseNo')}</th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.chain')}</th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.district')}</th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.parcel')}</th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.sectorNo')}</th>
                                                                        <th className="pb-3 pt-0 px-1 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.sectorName')}</th>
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

                                                    {/* Rent Details Box */}
                                                    <div className="border border-gray-400 rounded p-2 mb-2 bg-blue-50/30">
                                                        <div className="grid grid-cols-3 gap-2 text-[9.5pt]">
                                                            <div className="flex items-center gap-1">
                                                                <span className="font-bold">{tForLang(contractLang, 'rentContract.monthlyRent')}:</span>
                                                                <span className="text-blue-900 font-bold">{showContractPreview.monthlyRent ? Number(showContractPreview.monthlyRent).toLocaleString() : '............'}</span>
                                                                <span className="text-[8pt] text-gray-600">{showContractPreview.rentCurrency === 'Dinar' ? tForLang(contractLang, 'contracts.dinar') : tForLang(contractLang, 'contracts.dollar')}</span>
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <span className="font-bold">{tForLang(contractLang, 'rentContract.deposit')}:</span>
                                                                <span className="text-blue-900 font-bold">{showContractPreview.depositAmount ? Number(showContractPreview.depositAmount).toLocaleString() : '............'}</span>
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <span className="font-bold">{tForLang(contractLang, 'rentContract.duration')}:</span>
                                                                <span className="text-blue-900 font-bold">{showContractPreview.rentDurationMonths || '....'} {tForLang(contractLang, 'rentContract.months')}</span>
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <span className="font-bold">{tForLang(contractLang, 'rentContract.startDate')}:</span>
                                                                <span className="text-blue-900 font-bold">{showContractPreview.rentStartDate ? formatDate(showContractPreview.rentStartDate) : '../../....'}</span>
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <span className="font-bold">{tForLang(contractLang, 'rentContract.endDate')}:</span>
                                                                <span className="text-blue-900 font-bold">{showContractPreview.rentEndDate ? formatDate(showContractPreview.rentEndDate) : '../../....'}</span>
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <span className="font-bold">{tForLang(contractLang, 'rentContract.paymentMethod')}:</span>
                                                                <span className="text-blue-900 font-bold capitalize">{showContractPreview.paymentMethod || 'cash'}</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Rent Terms */}
                                                    <div className="text-[9.5pt] leading-[1.6] space-y-1 mb-2">
                                                        <p>2. The monthly rent is agreed upon as {showContractPreview.monthlyRent ? Number(showContractPreview.monthlyRent).toLocaleString() : '................'} {showContractPreview.rentCurrency === 'Dinar' ? tForLang(contractLang, 'contracts.dinar') : tForLang(contractLang, 'contracts.dollar')}, to be paid at the beginning of each month.</p>
                                                        <p>3. The tenant has paid a security deposit of {showContractPreview.depositAmount ? Number(showContractPreview.depositAmount).toLocaleString() : '................'} which will be returned at the end of the contract period provided the property is in good condition.</p>
                                                        <p>4. The rental period starts from {showContractPreview.rentStartDate ? formatDate(showContractPreview.rentStartDate) : '../../....'} and ends on {showContractPreview.rentEndDate ? formatDate(showContractPreview.rentEndDate) : '../../....'}.</p>
                                                        {showContractPreview.term1Details && <p>5. Special conditions: {showContractPreview.term1Details}</p>}
                                                        {showContractPreview.term2Utilities && <p>6. Utilities responsibility: {showContractPreview.term2Utilities}</p>}
                                                        {showContractPreview.term3Maintenance && <p>7. Maintenance terms: {showContractPreview.term3Maintenance}</p>}
                                                        {showContractPreview.term4Penalty && <p>8. Early termination: {showContractPreview.term4Penalty}</p>}
                                                        {showContractPreview.term5Renewal && <p>9. Renewal conditions: {showContractPreview.term5Renewal}</p>}
                                                    </div>

                                                    {/* Notice */}
                                                    <div className="text-[9.5pt] mb-1 p-1 pb-2 bg-gray-50 border border-gray-300 rounded flex justify-center flex-col">
                                                        <div className="flex gap-1 -mt-2">
                                                            <span className="font-bold text-black">{tForLang(contractLang, 'contracts.template.noteLabel')}</span>
                                                            <span className="text-gray-700">This contract is valid for the specified rental period. Any extension must be agreed upon by both parties in writing.</span>
                                                        </div>
                                                    </div>

                                                    {/* Notes */}
                                                    {showContractPreview.notes && (
                                                        <div className="text-[9.5pt] mb-2 p-2.5 pt-1 bg-gray-50 border border-gray-300 rounded">
                                                            <div className="-mt-2">
                                                                <div className="font-bold text-black mb-1">{tForLang(contractLang, 'contracts.template.noteLabel')}</div>
                                                                <pre className="text-gray-700 font-sans text-[9.5pt] whitespace-pre-wrap break-words leading-[1.5em] min-h-[4em] block">{showContractPreview.notes}</pre>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Signatures */}
                                                    <table className="w-full mt-4 text-[9.5pt] border-collapse table-fixed" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                                                        <tbody>
                                                            <tr>
                                                                <td className="w-1/4 text-right align-top px-2 break-words">
                                                                    <p className="font-bold mb-1">{tForLang(contractLang, 'rentContract.landlordSig')}</p>
                                                                    <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{showContractPreview.landlordSignatureName || showContractPreview.sellerSignatureName || ''}</p>
                                                                </td>
                                                                <td className="w-1/4 text-center align-top px-2 break-words">
                                                                    <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness1Sig')}</p>
                                                                    <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{showContractPreview.witness1 || ''}</p>
                                                                </td>
                                                                <td className="w-1/4 text-center align-top px-2 break-words">
                                                                    <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness2Sig')}</p>
                                                                    <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{showContractPreview.witness2 || ''}</p>
                                                                </td>
                                                                <td className="w-1/4 text-left align-top px-2 break-words">
                                                                    <p className="font-bold mb-1">{tForLang(contractLang, 'rentContract.tenantSig')}</p>
                                                                    <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{showContractPreview.tenantSignatureName || showContractPreview.buyerSignatureName || ''}</p>
                                                                </td>
                                                            </tr>
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="contract-preview p-[10mm]"
                                                style={{ position: 'relative', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '9.5pt', lineHeight: 1.45, color: '#0f172a', width: '210mm', minHeight: '297mm', fontWeight: 600 }}>

                                                {/* Header - Simple White Design */}
                                                <div className="bg-white text-black border-b-2 border-black" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>

                                                    <div className="py-3">
                                                        <div className="flex items-center justify-between">
                                                            {/* Right Side - Company Info */}
                                                            <div className="flex-1 text-right">
                                                                <div className="flex items-center gap-1.5 mb-1">
                                                                    <span
                                                                        className="text-[9.5pt] font-bold text-blue-900"
                                                                        dir={detectTextDirection(showContractPreview.companyName)}
                                                                        style={{ textAlign: getTextAlign(showContractPreview.companyName) }}>
                                                                        {showContractPreview.companyName || tForLang(contractLang, 'contracts.companyName')}
                                                                    </span>
                                                                </div>
                                                                <p className="text-[9.5pt] text-black font-medium mt-0.5">{tForLang(contractLang, 'contracts.template.subtitle')}</p>
                                                                <p className="text-[9.5pt] text-black mt-0.5">
                                                                    {tForLang(contractLang, 'contracts.template.manager')}
                                                                    <span
                                                                        className="text-blue-900 font-bold"
                                                                        dir={detectTextDirection(showContractPreview.companyManager)}
                                                                        style={{ display: 'inline-block' }}>
                                                                        {showContractPreview.companyManager || tForLang(contractLang, 'contracts.companyManager')}
                                                                    </span>
                                                                </p>
                                                                <div className="flex items-center gap-3 mt-1.5">
                                                                    <span className="text-blue-900 font-bold"
                                                                        dir="ltr">{showContractPreview.companyPhone1 || '0750 000 00 00'}</span>
                                                                    <span className="text-blue-900 font-bold"
                                                                        dir="ltr">{showContractPreview.companyPhone2 || '0750 000 00 00'}</span>
                                                                </div>
                                                                <p className="text-[9.5pt] font-medium text-black mt-1">
                                                                    {tForLang(contractLang, 'contracts.address')} /
                                                                    <span
                                                                        className="text-blue-900 font-bold"
                                                                        dir={detectTextDirection(showContractPreview.companyAddress)}
                                                                        style={{ display: 'inline-block' }}>
                                                                        {showContractPreview.companyAddress || tForLang(contractLang, 'contracts.address')}
                                                                    </span>
                                                                </p>
                                                            </div>

                                                            {/* Center - Simple Logo */}
                                                            <div className="mx-8 flex flex-col items-center flex-shrink-0">
                                                                {showContractPreview.companyLogo ? (
                                                                    <img src={showContractPreview.companyLogo} alt="Company Logo"
                                                                        className="w-24 h-24 object-contain" />
                                                                ) : (
                                                                    <div
                                                                        className="w-24 h-24 border-2 border-black rounded flex items-center justify-center">
                                                                        <span className="text-[9.5pt] font-bold opacity-30">LOGO</span>
                                                                    </div>
                                                                )}
                                                            </div>

                                                            {/* Left Side - Receipt Details */}
                                                            <div className="flex-1 text-left space-y-3 pl-4 pt-1">
                                                                <div className="flex items-center gap-2 justify-end mb-1">
                                                                    <span className="font-bold">{tForLang(contractLang, 'contracts.receiptNo')} :</span>
                                                                    <span
                                                                        className="px-2 min-w-[50pt] text-center text-blue-900 font-bold"
                                                                        dir="ltr">{showContractPreview.contractNumber ||
                                                                            showContractPreview.id}</span>
                                                                </div>

                                                                {/* Unit Type Checkboxes */}
                                                                {/* ... (unit type and other header specific logic for A4) */}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Contract Title Row - Simple B&W */}
                                                <div className="pt-2 pb-25 border-gray-300" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                                                    <div className="flex justify-between items-center">
                                                        {/* Unit Type Checkboxes */}
                                                        <div className="flex gap-4 text-xs">
                                                            <label className="flex items-center gap-1">
                                                                <input type="checkbox" checked={showContractPreview.unitType === 'donum'}
                                                                    readOnly className="w-3.5 h-3.5 accent-black" />
                                                                <span className="font-medium">{tForLang(contractLang, 'contracts.donum')}</span>
                                                            </label>
                                                            <label className="flex items-center gap-1">
                                                                <input type="checkbox" checked={showContractPreview.unitType === 'nolk'} readOnly
                                                                    className="w-3.5 h-3.5 accent-black" />
                                                                <span className="font-medium">{tForLang(contractLang, 'contracts.nolk')}</span>
                                                            </label>
                                                            <label className="flex items-center gap-1">
                                                                <input type="checkbox" checked={showContractPreview.unitType === 'meter'}
                                                                    readOnly className="w-3.5 h-3.5 accent-black" />
                                                                <span className="font-medium">{tForLang(contractLang, 'contracts.meter')}</span>
                                                            </label>
                                                        </div>


                                                        {/* Date */}
                                                        <div className="flex items-center gap-1 text-sm font-medium">
                                                            <span>{tForLang(contractLang, 'contracts.template.date')}</span>
                                                            <span
                                                                className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{showContractPreview.contractDate
                                                                    ? new Date(showContractPreview.contractDate).getDate() : '....'}</span>
                                                            <span>/</span>
                                                            <span
                                                                className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{showContractPreview.contractDate
                                                                    ? new Date(showContractPreview.contractDate).getMonth() + 1 : '....'}</span>
                                                            <span>/</span>
                                                            <span className="text-blue-900 font-bold">202{showContractPreview.contractDate ? new
                                                                Date(showContractPreview.contractDate).getFullYear().toString().slice(-1) :
                                                                '...'}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Main Content */}
                                                <div className="py-3 text-[9.5pt] leading-relaxed" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>

                                                    {/* Seller Info Row */}
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <span className="font-bold text-sm">{tForLang(contractLang, 'contracts.seller')} :</span>
                                                        <span
                                                            className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 text-blue-900 font-bold text-sm"
                                                            dir={detectTextDirection(showContractPreview.sellerName)}
                                                            style={{ textAlign: getTextAlign(showContractPreview.sellerName) }}>
                                                            {showContractPreview.sellerName || '............................................................'}
                                                        </span>
                                                        <span className="font-medium">{tForLang(contractLang, 'contracts.phone')} :</span>
                                                        <span
                                                            className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold"
                                                            dir="ltr">{showContractPreview.sellerPhone || '..........................'}</span>
                                                    </div>

                                                    {/* Buyer Info Row */}
                                                    <div className="flex items-center gap-2 mb-3">
                                                        <span className="font-bold text-sm">{tForLang(contractLang, 'contracts.buyer')} :</span>
                                                        <span
                                                            className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 mr-4 text-blue-900 font-bold text-sm"
                                                            dir={detectTextDirection(showContractPreview.buyerName)}
                                                            style={{ textAlign: getTextAlign(showContractPreview.buyerName) }}>
                                                            {showContractPreview.buyerName || '............................................................'}
                                                        </span>
                                                        <span className="font-medium">{tForLang(contractLang, 'contracts.phone')} :</span>
                                                        <span
                                                            className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold"
                                                            dir="ltr">{showContractPreview.buyerPhone || '..........................'}</span>
                                                    </div>

                                                    <div className="text-[11pt] text-gray-600 mb-3 leading-tight">
                                                        {tForLang(contractLang, 'contracts.template.agreementNotice')}
                                                    </div>

                                                    {/* Property Details Table */}
                                                    <div className="mb-2"> {/* increase margin-bottom for spacing */}
                                                        <p className="text-[9.5pt] font-medium mb-3">
                                                            {tForLang(contractLang, 'contracts.template.propertyClause')}
                                                        </p>
                                                        <div className="border border-gray-400">
                                                            <table className="w-full text-[9.5pt] border-collapse">
                                                                <thead className="bg-gray-100">
                                                                    <tr>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.type')}</th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.houseNo')}</th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.chain')}
                                                                        </th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.district')}
                                                                        </th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.parcel')}</th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.sectorNo')}</th>
                                                                        <th className="pb-3 pt-0 px-1 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.sectorName')}</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    <tr className="border-t border-gray-400 text-blue-900 font-bold">
                                                                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center"
                                                                            dir={detectTextDirection(showContractPreview.propertyType)}>
                                                                            {showContractPreview.propertyType || '............'}</td>
                                                                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center"
                                                                            dir="ltr">{showContractPreview.houseNumber || '............'}</td>
                                                                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center"
                                                                            dir="ltr">{showContractPreview.chainNumber || '............'}</td>
                                                                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center"
                                                                            dir={detectTextDirection(showContractPreview.district)}>
                                                                            {showContractPreview.district || '............'}</td>
                                                                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center"
                                                                            dir="ltr">{showContractPreview.parcelNumber || '............'}</td>
                                                                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center"
                                                                            dir="ltr">{showContractPreview.sectorNumber || '............'}</td>
                                                                        <td className="pb-3 pt-0 px-1 text-center"
                                                                            dir={detectTextDirection(showContractPreview.sectorName)}>
                                                                            {showContractPreview.sectorName || '............'}</td>
                                                                    </tr>
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    </div>


                                                    {/* Contract Terms - 9 Terms with Dotted Input Lines */}
                                                    <div className="text-[9.5pt] leading-[1.6] space-y-1 mb-3">
                                                        <p>{tForLang(contractLang, 'contracts.template.term2', { price: showContractPreview.term2Details || '................................', deposit: showContractPreview.term2Currency || '..................' })}</p>
                                                        <p className="pr-4">{tForLang(contractLang, 'contracts.template.term2Part2')}</p>

                                                        <p>{tForLang(contractLang, 'contracts.template.term3', { penalty: showContractPreview.term3Penalty || '..................' })}</p>

                                                        <p>{tForLang(contractLang, 'contracts.template.term4', { penalty: showContractPreview.guarantor || '..............................' })}</p>

                                                        <p>{tForLang(contractLang, 'contracts.template.term5', { person: showContractPreview.term5Details || '................................' })}</p>

                                                        <p>{tForLang(contractLang, 'contracts.template.term6')}</p>

                                                        <p>{tForLang(contractLang, 'contracts.template.term7', { percent: showContractPreview.commissionPercent || '........', name: showContractPreview.brokerName || '.....................' })}</p>

                                                        <p>{tForLang(contractLang, 'contracts.template.term8', { date: showContractPreview.vacateDate ? formatDate(showContractPreview.vacateDate) : '......../......../20........' })}</p>

                                                        <p>{tForLang(contractLang, 'contracts.template.term9', { rent: showContractPreview.witnessDetails || '..................' })}</p>
                                                    </div>

                                                    {/* Important Notice */}
                                                    <div
                                                        className="text-[9.5pt] mb-1 p-1 pb-2 bg-gray-50 border border-gray-300 rounded flex justify-center flex-col ">
                                                        <div className='flex gap-1 -mt-2'><span className="font-bold text-black ">{tForLang(contractLang, 'contracts.template.noteLabel')}</span>
                                                            <span className="text-gray-700  ">{tForLang(contractLang, 'contracts.template.validityNote')}</span></div>
                                                    </div>

                                                    {/* Price Summary Box */}
                                                    {/* <div
                                className="flex items-center justify-between gap-4 mb-4 text-[9.5pt] bg-gray-50 px-3 py-2 rounded border border-gray-300">
                                <div className="flex items-center gap-2">
                                    <span className="font-bold">بهای:</span>
                                    <span className="text-base font-bold text-black"
                                        dir="ltr">${formatCurrency(showContractPreview.salePrice) ||
                                        '............'}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="font-medium">دراو:</span>
                                    <span className="font-bold text-black"
                                        dir="ltr">${formatCurrency(showContractPreview.paidAmount) ||
                                        '............'}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="font-medium">ماوە:</span>
                                    <span className="font-bold text-black"
                                        dir="ltr">${formatCurrency(showContractPreview.remainingAmount) ||
                                        '............'}</span>
                                </div>
                                {showContractPreview.paymentDeadline && (
                                <div className="flex items-center gap-2">
                                    <span className="font-medium">دوماهی:</span>
                                    <span
                                        className="font-bold text-black">{formatDate(showContractPreview.paymentDeadline)}</span>
                                </div>
                                )}
                            </div> */}

                                                    {/* Additional Notes - User's Custom Notes */}
                                                    {showContractPreview.notes && (
                                                        <div className="text-[9.5pt] mb-3 p-2.5 pt-1 bg-gray-50 border border-gray-300 rounded">
                                                            <div className="-mt-2">
                                                                <div className="font-bold text-black mb-1">{tForLang(contractLang, 'contracts.template.noteLabel')}</div>

                                                                <pre className="
                                     text-gray-700
                                     font-sans text-[9.5pt]
                                     whitespace-pre-wrap break-words
                                     leading-[1.5em]
                                     min-h-[6.2em]
                                     block
                                                   "
                                                                    dir={detectTextDirection(showContractPreview.notes)}
                                                                    style={{ textAlign: getTextAlign(showContractPreview.notes) }}>
                                                                    {showContractPreview.notes}
                                                                </pre>
                                                            </div>
                                                        </div>
                                                    )}


                                                    {/* Signatures Section */}
                                                    <table className="w-full mt-6 text-[9.5pt] border-collapse table-fixed" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                                                        <tr>
                                                            {/* Right - Seller */}
                                                            <td className="w-1/4 text-right align-top px-2 break-words">
                                                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.sellerSig')}</p>
                                                                <p
                                                                    className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words"
                                                                    dir={detectTextDirection(showContractPreview.sellerSignatureName)}
                                                                    style={{ textAlign: getTextAlign(showContractPreview.sellerSignatureName) }}>
                                                                    {showContractPreview.sellerSignatureName || ''}
                                                                </p>
                                                            </td>

                                                            {/* Middle - Witness 1 */}
                                                            <td className="w-1/4 text-center align-top px-2 break-words">
                                                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness1Sig')}</p>
                                                                <p
                                                                    className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words"
                                                                    dir={detectTextDirection(showContractPreview.witness1)}
                                                                    style={{ textAlign: getTextAlign(showContractPreview.witness1) }}>
                                                                    {showContractPreview.witness1 || ''}
                                                                </p>
                                                            </td>

                                                            {/* Middle - Witness 2 */}
                                                            <td className="w-1/4 text-center align-top px-2 break-words">
                                                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness2Sig')}</p>
                                                                <p
                                                                    className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words"
                                                                    dir={detectTextDirection(showContractPreview.witness2)}
                                                                    style={{ textAlign: getTextAlign(showContractPreview.witness2) }}>
                                                                    {showContractPreview.witness2 || ''}
                                                                </p>
                                                            </td>

                                                            {/* Left - Buyer */}
                                                            <td className="w-1/4 text-left align-top px-2 break-words">
                                                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.buyerSig')}</p>
                                                                <p
                                                                    className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words"
                                                                    dir={detectTextDirection(showContractPreview.buyerSignatureName)}
                                                                    style={{ textAlign: getTextAlign(showContractPreview.buyerSignatureName) }}>
                                                                    {showContractPreview.buyerSignatureName || ''}
                                                                </p>
                                                            </td>
                                                        </tr>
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

            {/* Step 2 (Finance) Modal - Full Screen */}
            {
                financeModalContract && (
                    <div className="fixed inset-0 bg-gray-100 z-[60] flex flex-col animate-in fade-in duration-200">
                        {/* Header */}
                        <div className="bg-gradient-to-r from-blue-600 to-blue-700 shadow-lg border-b border-blue-500/30 shrink-0">
                            <div className="max-w-7xl mx-auto px-4 py-4">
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
                                            <Globe className="w-3 h-3 text-blue-200 ml-1" />
                                            {[
                                                { code: 'badini', name: 'Badini' },
                                                { code: 'sorani', name: 'Sorani' },
                                                { code: 'en', name: 'EN' },
                                                { code: 'ar', name: 'AR' },
                                                { code: 'tr', name: 'TR' }
                                            ].map((lang) => (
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
                                    {/* LEFT SECTION: FORM */}
                                    <div className="space-y-4">
                                        {/* Company Settings */}
                                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                                            <h3 className="text-sm font-bold text-gray-700 mb-4 pb-2 border-b border-gray-100 flex items-center gap-2">
                                                <span className="w-6 h-6 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center text-xs">🏢</span>
                                                {t('contracts.companyInfo')}
                                            </h3>
                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="col-span-2">
                                                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.logo')}</label>
                                                    <input type="file" accept="image/*" onChange={handleFinancialLogoUpload}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" />
                                                </div>
                                                <div className="col-span-2">
                                                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companyName')}</label>
                                                    <input type="text" value={financialData.companyName || ''} onChange={e => handleFinancialInput('companyName', e.target.value)}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                                                </div>
                                                <div className="col-span-2">
                                                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companySubtitle') || t('contracts.subtitle')}</label>
                                                    <input type="text" value={financialData.companySubtitle || ''} onChange={e => handleFinancialInput('companySubtitle', e.target.value)}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                                                </div>
                                                <div className="col-span-1">
                                                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companyManager')}</label>
                                                    <input type="text" value={financialData.companyManager || ''} onChange={e => handleFinancialInput('companyManager', e.target.value)}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                                                </div>
                                                <div className="col-span-1">
                                                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('property.city')}</label>
                                                    <input type="text" value={financialData.companyCity || ''} onChange={e => handleFinancialInput('companyCity', e.target.value)}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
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
                                                        <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.date')}</label>
                                                        <input type="date" value={financialData.receiptDate || ''} onChange={e => handleFinancialInput('receiptDate', e.target.value)}
                                                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.receiptNo')}</label>
                                                        <input type="text" value={financialData.contractNumber || ''} readOnly
                                                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-600 cursor-not-allowed font-mono text-center" />
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.payerName')}</label>
                                                        <input type="text" value={financialData.payerName || ''} onChange={e => handleFinancialInput('payerName', e.target.value)}
                                                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.receiverName')}</label>
                                                        <input type="text" value={financialData.receiverName || ''} onChange={e => handleFinancialInput('receiverName', e.target.value)}
                                                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.receivedFrom')}</label>
                                                    <input type="text" value={financialData.receivedFrom || ''} onChange={e => handleFinancialInput('receivedFrom', e.target.value)}
                                                        placeholder={t('contracts.payerName')}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                                                </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.totalAmount')}</label>
                                                        <input type="number" value={financialData.totalAmount || ''} onChange={e => handleFinancialInput('totalAmount', e.target.value)}
                                                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.currency')}</label>
                                                        <select
                                                            value={financialData.currencyType || t('contracts.dollar')}
                                                            onChange={(e) => handleFinancialInput('currencyType', e.target.value)}
                                                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-bold text-right"
                                                        >
                                                            <option value={t('contracts.dollar')}>{t('contracts.dollar')}</option>
                                                            <option value={t('contracts.dinar')}>{t('contracts.dinar')}</option>
                                                        </select>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.cashAmount')}</label>
                                                        <input type="number" value={financialData.cashAmount || ''} onChange={e => handleFinancialInput('cashAmount', e.target.value)}
                                                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.remainingAmount')}</label>
                                                        <input type="number" value={financialData.remainingAmount || 0} readOnly
                                                            className="w-full px-3 py-2 border border-red-100 rounded-lg text-sm bg-red-50 text-red-600 font-bold font-mono" />
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.paymentPurpose')}</label>
                                                    <input type="text" value={financialData.paymentPurpose || ''} onChange={e => handleFinancialInput('paymentPurpose', e.target.value)}
                                                        placeholder={t('contracts.paymentPurpose')}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.reason')}</label>
                                                    <input type="text" value={financialData.reason || ''} onChange={e => handleFinancialInput('reason', e.target.value)}
                                                        placeholder={t('contracts.reason')}
                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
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
                                                        <>
                                                            {t('contracts.saveAndFinish')}
                                                        </>
                                                    )}
                                                </button>
                                                <p className="text-center text-gray-400 text-xs mt-4 font-medium">
                                                    {t('contracts.linkingNotice')} #{financeModalContract.contractNumber}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* PREVIEW */}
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
                                                    <FinancialReceiptA5 contract={{ ...financialData }} lang={contractLang} />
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
                )
            }

            {/* Permanent Delete Confirmation Modal */}
            {
                showPermanentDeleteConfirm && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center">
                            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Trash2 className="w-6 h-6 text-red-600" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mb-2">
                                ⚠️ {t('modals.confirmDeleteContract') || t('modals.confirmDelete')}
                            </h3>
                            <p className="text-sm text-gray-500 text-center mb-6 px-2">
                                <span className="block font-bold text-red-600 mb-2">{t('modals.deleteWarning')}</span>
                                {t('modals.deleteContractDesc') || t('modals.confirmDelete')}
                                <span className="block mt-2 font-bold text-amber-600">{t('contracts.numberReuse') || 'Contract number will be reused.'}</span>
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
                                    {t('actions.delete')}
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

        </div >
    )
}

// Fixing the unterminated template literal in contractPrintStyles
const contractPrintStyles = `
            /* Use A4 with 15mm page margins and real-world typographic sizes (pt) */
            @page {
                size: A4;
            margin: 15mm;
}

            /* Base adjustments for screen and for explicit print override below */
            * {
                -webkit - print - color - adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
            font-family: Aptos, 'Segoe UI', Arial, sans-serif !important;
}

            html, body {
                margin: 0;
            padding: 0;
            background: #fff;
            color: #0f172a;
}

            /* Contract preview element: define sizes in mm and typographic sizes in pt */
            .contract-preview {
                box - sizing: border-box;
            /* Full A4 sheet but content area is reduced by page margins (handled in @media print) */
            width: 210mm;
            height: 297mm;
            padding: 10mm;
            overflow: hidden;
            page-break-after: avoid;
            page-break-inside: avoid;
            font-family: Aptos, 'Segoe UI', Arial, sans-serif !important;
            font-size: 11pt; /* body between 12-13pt */
            line-height: 1.45;
            color: #0f172a;
            font-weight: 600 !important;
}

            /* Semantic typographic scale for print */
            .contract-preview .text-lg.font-bold {font - size: 20pt !important; } /* Title */
            .contract-preview h3, .contract-preview h4, .contract-preview .font-semibold {font - size: 15pt !important; } /* Headings
            */
            .contract-preview p, .contract-preview .font-medium, .contract-preview .text-sm {font - size: 9.5pt !important; } /*
            Notes / body */

            table {width: 100%; border-collapse: collapse; page-break-inside: avoid; }
            th, td {font - size: 9.5pt !important; font-weight: 600; padding: 3mm 4mm !important; }

            /* Footer inside printed A4 */
            .contract-footer {position: absolute; left: 10mm; right: 10mm; bottom: 8mm; text-align: center; font-size: 9.5pt;
    color: #6b7280; }

            img {max - width: 100%; height: auto; }

            /* Print-specific overrides to ensure layout fits the printable area and nothing is scaled down */
            @media print {
                html, body {width: 210mm; height: 297mm; margin: 0; padding: 0; }

            /* Ensure the visible contract content fits within the page margins (15mm each side) */
            .contract-preview {
                /* printable content area = 210mm - 2*15mm = 180mm */
                width: calc(210mm - 30mm);
            height: calc(297mm - 30mm);
            padding: 10mm;
            overflow: visible;
            font-size: 12.5pt; /* maintain readable body size */
            line-height: 1.45;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
}

            /* Typography for print */
            .contract-preview .text-lg.font-bold {font - size: 20pt !important; }
            .contract-preview h3, .contract-preview h4, .font-semibold {font - size: 15pt !important; }
            .contract-preview p, .contract-preview .font-medium, .contract-preview .text-sm {font - size: 9.5pt !important; }

            /* Tables use pt/mm units for spacing */
            th, td {font - size: 9.5pt !important; padding: 3mm 4mm !important; }

            /* Keep footer pinned to bottom of printable area */
            .contract-footer {position: absolute; left: 10mm; right: 10mm; bottom: 8mm; font-size: 9.5pt; }

            /* Force colors and avoid scaling */
            * {-webkit - print - color - adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important;
}

            /* Prevent page breaks inside signature blocks */
            .signatures-section {page -break-inside: avoid; }

            /* Ensure no downscaling by browser print settings */
            body {-webkit - transform: none !important; transform: none !important; }
}
            `;
