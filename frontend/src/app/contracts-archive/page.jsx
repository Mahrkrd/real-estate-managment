'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '../../lib/auth'
import { useContractStore, useClientStore } from '../../lib/data'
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
    Trash2,
    Plus,
    X,
    ChevronDown,
    ChevronUp,
    Clock,
    TrendingUp,
    FileCheck,
    AlertCircle,
    CheckCircle2,
    Grid3X3,
    List,
    Printer,
    Copy,
    ArrowLeft
} from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import FinancialReceiptA5 from '../../components/FinancialReceiptA5'

export default function ContractsArchivePage() {
    const router = useRouter()
    const { user, can } = useAuthStore()
    const { contracts, getContracts, searchContracts, permanentlyHideContract, getTotalContractValue, getContractCount, updateContract, clearAllContracts } =
        useContractStore()
    const { clearAllClients } = useClientStore()
    const getContractById = useContractStore(s => s.getContractById)

    const [searchQuery, setSearchQuery] = useState('')
    const [dateFilter, setDateFilter] = useState('')
    const [showFilters, setShowFilters] = useState(false)
    const [viewMode, setViewMode] = useState('table') // 'table' or 'cards'
    const [sortBy, setSortBy] = useState('date') // 'date', 'seller', 'price'
    const [sortOrder, setSortOrder] = useState('desc')
    const [selectedContract, setSelectedContract] = useState(null)
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(null)
    const [showResetConfirm, setShowResetConfirm] = useState(false)
    const [showContractPreview, setShowContractPreview] = useState(null)
    const [previewTab, setPreviewTab] = useState('land') // 'land' or 'finance'
    const contractPreviewRef = useRef(null)
    const [highlightedContractId, setHighlightedContractId] = useState(null)
    const highlightedCardRef = useRef(null)
    const qsParams = useSearchParams()

    // Step 2 Modal state
    const [financeModalContract, setFinanceModalContract] = useState(null)
    const [financialData, setFinancialData] = useState({})
    const [isSavingFinance, setIsSavingFinance] = useState(false)

    const openFinanceModal = (contract) => {
        setFinanceModalContract(contract)
        setFinancialData({
            companyName: contract.companyName || 'نڤیسیگەها مکتب',
            companySubtitle: contract.companySubtitle || 'بو کرین وفرۆتنا ئەرد وخانیا وشقە',
            receiptDate: new Date().toISOString().split('T')[0],
            paymentPurpose: '',
            reason: '',
            totalAmount: contract.salePrice || '',
            cashAmount: contract.paidAmount || '',
            remainingAmount: contract.remainingAmount || '',
            contractNumber: contract.contractNumber || '',
            receivedFrom: contract.buyerName || '',
            amount: contract.paidAmount || '',
            currencyType: (contract.term2Currency === 'دینار' || contract.term2Currency === 'دولار') ? contract.term2Currency : 'دولار',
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

    const handleFinancialSave = () => {
        if (!financeModalContract || !financeModalContract.id) return
        if (!financialData.receivedFrom || !financialData.totalAmount) {
            alert('تکایە خانێن پێویست پڕ بکە')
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
            updateContract(financeModalContract.id, { financeContract: financePayload })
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
    }, [user, searchQuery, dateFilter, sortBy, sortOrder, contracts, searchContracts, highlightedContractId])

    // Stats
    const stats = useMemo(() => {
        if (!user) return { total: 0, value: 0 }
        return {
            total: getContractCount(user),
            value: getTotalContractValue(user)
        }
    }, [user, contracts, getContractCount, getTotalContractValue])

    // Find the latest active contract number for each creator to restrict hiding
    const maxActiveNumsPerUser = useMemo(() => {
        const map = {}
        contracts.forEach(c => {
            if (c.status === 'hidden') return
            const uid = String(c.createdBy)
            const num = parseInt(c.contractNumber, 10) || 0
            if (!map[uid] || num > map[uid]) {
                map[uid] = num
            }
        })
        return map
    }, [contracts])

    const handleConfirmHide = (contractId) => {
        if (!user) return
        const result = permanentlyHideContract(contractId, user.id)
        if (result && !result.success) {
            alert(result.message || 'Failed to hide contract.')
        }
        setShowDeleteConfirm(null)
    }

    const handleConfirmReset = () => {
        if (!user || user.role !== 'super_admin') return
        clearAllContracts()
        clearAllClients()
        setShowResetConfirm(false)
        // Redirect to dashboard or refresh local state
        router.refresh()
    }

    const handleCopyGroup = (contractId) => {
        if (!user) return
        const newRecord = copyContractGroup(contractId, user.id)
        if (newRecord) {
            // Optional: Show success notification or auto-scroll to it
            // alert('Contract group copied successfully!')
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
            const pdf = isReceipt ? new jsPDF('l', 'mm', 'a5') : new jsPDF('p', 'mm', 'a4')
            const imgData = canvas.toDataURL('image/jpeg', 0.95)

            if (isReceipt) {
                pdf.addImage(imgData, 'JPEG', 0, 0, 210, 148) // A5 landscape
            } else {
                pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297) // A4 portrait
            }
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
            size: A4 portrait; /* Keep paper vertical as requested */
            margin: 0;
        }
        * { margin:0; padding:0; box-sizing: border-box; }
        body { 
            width: 210mm; 
            height: 297mm; 
            margin: 0; 
            display: flex; 
            flex-direction: column;
            align-items: center; 
            padding-top: 3px; 
            background: white; 
        }
        img { 
            width: calc(210mm - 6px); 
            height: auto; 
            object-fit: contain; 
        }
    </style>
</head>
<body>
    <img src="${imgData}" />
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
            size: A4 portrait; /* A4 portrait for standard contracts */
            margin: 15mm;
        }
        * { margin:0; padding:0; box-sizing: border-box; }
        body { width: 210mm; margin: 0; background: white; }
        img { width: 100%; height: auto; display: block; }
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

        setTimeout(() => {
            printWindow.print()
            printWindow.close()
        }, 500)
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
                                Contract Archive
                                <span className="text-sm font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                                    ئەرشیڤی گرێبەست
                                </span>
                            </h1>
                            <p className="mt-1 text-sm text-gray-500">
                                {user.role === 'super_admin'
                                    ? 'View all contracts from all admins'
                                    : 'View your saved contracts'}
                            </p>
                        </div>

                        {/* Quick Stats & Reset */}
                        <div className="flex items-center gap-4">
                            <div className="bg-white rounded-xl px-4 py-2 border border-gray-200 shadow-sm">
                                <div className="text-xs text-gray-500 font-medium">Total Contracts</div>
                                <div className="text-xl font-bold text-gray-900">{stats.total}</div>
                            </div>

                            {user.role === 'super_admin' && (
                                <button
                                    onClick={() => setShowResetConfirm(true)}
                                    className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-xl transition-all font-bold border border-red-200 shadow-sm"
                                >
                                    <Trash2 className="w-4 h-4" />
                                    Reset System
                                </button>
                            )}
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

                        {/* Sort Dropdown */}
                        <div className="flex items-center gap-2">
                            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
                                className="px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20
                        focus:border-blue-500 outline-none text-sm bg-white"
                            >
                                <option value="date">Sort by Date</option>
                                <option value="seller">Sort by Seller</option>
                                <option value="price">Sort by Price</option>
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
                    {(searchQuery || dateFilter) && (
                        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
                            <span className="text-xs text-gray-500">Active filters:</span>
                            {searchQuery && (
                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded-lg text-xs">
                                    Search: "{searchQuery}"
                                    <button onClick={() => setSearchQuery('')} className="hover:text-blue-900">
                                        <X className="w-3 h-3" />
                                    </button>
                                </span>
                            )}
                            {dateFilter && (
                                <span
                                    className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-700 rounded-lg text-xs">
                                    Date: {formatDate(dateFilter)}
                                    <button onClick={() => setDateFilter('')} className="hover:text-purple-900">
                                        <X className="w-3 h-3" />
                                    </button>
                                </span>
                            )}
                            <button onClick={() => { setSearchQuery(''); setDateFilter(''); }}
                                className="text-xs text-red-500 hover:text-red-700 ml-2"
                            >
                                Clear all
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
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">No Contracts Found</h3>
                        <p className="text-gray-500 text-sm mb-4">
                            {searchQuery || dateFilter
                                ? 'Try adjusting your search or filters'
                                : 'When you complete a sale, contracts will appear here'}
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
                                            Contract #
                                        </th>
                                        <th
                                            className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1">
                                                <User className="w-3 h-3" />
                                                Seller (فروشیار)
                                            </div>
                                        </th>
                                        <th
                                            className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1">
                                                <Phone className="w-3 h-3" />
                                                Phone (تەلەفون)
                                            </div>
                                        </th>
                                        <th
                                            className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                Date (بەروار)
                                            </div>
                                        </th>
                                        <th
                                            className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1">
                                                <Building2 className="w-3 h-3" />
                                                Property
                                            </div>
                                        </th>
                                        <th
                                            className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <div className="flex items-center gap-1">
                                                <DollarSign className="w-3 h-3" />
                                                Price
                                            </div>
                                        </th>
                                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            Steps
                                        </th>
                                        <th
                                            className="px-4 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filteredContracts.map((contract, index) => {
                                        const isNew = contract.id === highlightedContractId
                                        return (
                                            <tr key={contract.id}
                                                ref={isNew ? highlightedCardRef : null}
                                                className={`hover:bg-blue-50/50 transition-colors ${contract.status === 'hidden' ? 'opacity-60 bg-gray-100/50' : (index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30')} ${isNew ? 'ring-2 ring-inset ring-blue-400 bg-blue-50/70 animate-pulse' : ''}`}
                                            >
                                                <td className="px-4 py-4">
                                                    <span
                                                        className="inline-flex items-center px-2.5 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium">
                                                        #{contract.contractNumber || contract.id}
                                                    </span>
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
                                                                <div className="text-xs text-gray-500">by {contract.createdByName}</div>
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
                                                        {contract.status === 'hidden' ? (
                                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-50 text-red-700 rounded-lg text-xs font-black uppercase tracking-tighter w-fit border border-red-200 animate-pulse">
                                                                🚫 Hidden
                                                            </span>
                                                        ) : contract.financeContract || contract.type === 'financial_receipt' ? (
                                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold w-fit border border-emerald-200">
                                                                <span>✅</span> Completed
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-xs font-bold w-fit border border-amber-200">
                                                                <span>⚠️</span> Step 2 Pending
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
                                                        {(!contract.financeContract && contract.type !== 'financial_receipt') && !can('view_only') && can('edit_contracts') && (
                                                            <button onClick={() => openFinanceModal(contract)}
                                                                className="p-2 text-amber-600 hover:bg-amber-100 rounded-lg transition-colors"
                                                                title="Complete Step 2"
                                                            >
                                                                <Plus className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                        {contract.status !== 'hidden' && !can('view_only') && can('hide_contracts') && (parseInt(contract.contractNumber, 10) === maxActiveNumsPerUser[String(contract.createdBy)]) && (
                                                            <button onClick={() => setShowDeleteConfirm(contract.id)}
                                                                className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"
                                                                title="Permanently Hide (Releases Number)"
                                                            >
                                                                <Trash2 className="w-4 h-4 text-red-400" />
                                                            </button>
                                                        )}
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
                            Showing {filteredContracts.length} of {stats.total} contracts
                        </div>
                    </div>
                ) : (
                    /* Cards View */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredContracts.map((contract) => {
                            const isNew = contract.id === highlightedContractId
                            return (
                                <div key={contract.id}
                                    ref={isNew ? highlightedCardRef : null}
                                    className={`bg-white rounded-2xl shadow-sm border overflow-hidden hover:shadow-lg transition-all ${isNew
                                        ? 'border-blue-400 ring-2 ring-blue-400 shadow-blue-200 shadow-lg animate-pulse'
                                        : 'border-gray-200'
                                        }`}>
                                    {/* Card Header */}
                                    <div className={`bg-gradient-to-r ${contract.status === 'hidden' ? 'from-gray-400 to-gray-600' : 'from-blue-500 to-indigo-600'} px-4 py-3 text-white flex items-center justify-between`}>
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold">#{contract.contractNumber || contract.id}</span>
                                            {contract.status === 'hidden' && (
                                                <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-black uppercase tracking-tighter animate-pulse">
                                                    🚫 Hidden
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
                                                <div className="text-xs text-gray-500">Seller (فروشیار)</div>
                                                <div className="font-semibold text-gray-900">{contract.sellerName || '-'}</div>
                                            </div>
                                        </div>

                                        {/* Info Grid */}
                                        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                                            <div>
                                                <div className="text-xs text-gray-500 flex items-center gap-1">
                                                    <Phone className="w-3 h-3" /> Phone
                                                </div>
                                                <div className="text-sm font-medium text-gray-700 font-mono">{contract.sellerPhone || '-'}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-xs text-gray-500 flex items-center gap-1">
                                                    <DollarSign className="w-3 h-3" /> Price
                                                </div>
                                                <div className="text-sm font-bold text-emerald-600">${formatCurrency(contract.salePrice)}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Property */}
                                        {(contract.propertyTitle || contract.propertyType) && (
                                            <div className="bg-gray-50 rounded-lg px-3 py-2">
                                                <div className="text-xs text-gray-500 flex items-center gap-1">
                                                    <Building2 className="w-3 h-3" /> Property
                                                </div>
                                                <div className="text-sm text-gray-700">{contract.propertyTitle || contract.propertyType}</div>
                                            </div>
                                        )}

                                        {/* Step Status Badges for Cards */}
                                        <div className="flex gap-2 pt-1">
                                            {contract.financeContract || contract.type === 'financial_receipt' ? (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-[10px] font-bold border border-emerald-200">
                                                    <span>✅</span> Completed
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-[10px] font-bold border border-amber-200">
                                                    <span>⚠️</span> Step 2 Pending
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
                                            <Eye className="w-4 h-4" /> View
                                        </button>
                                        {(!contract.financeContract && contract.type !== 'financial_receipt') && !can('view_only') && can('edit_contracts') && (
                                            <button onClick={() => openFinanceModal(contract)}
                                                className="px-3 py-1.5 text-sm text-amber-600 hover:bg-amber-100 rounded-lg transition-colors flex items-center gap-1"
                                            >
                                                <Plus className="w-4 h-4" /> Finish
                                            </button>
                                        )}
                                        {contract.status !== 'hidden' && !can('view_only') && can('hide_contracts') && (parseInt(contract.contractNumber, 10) === maxActiveNumsPerUser[String(contract.createdBy)]) && (
                                            <button onClick={() => setShowDeleteConfirm(contract.id)}
                                                className="px-3 py-1.5 text-sm text-gray-500 hover:bg-gray-100 rounded-lg transition-colors flex items-center gap-1"
                                                title="Permanently Hide (Releases Number)"
                                            >
                                                <Trash2 className="w-4 h-4 text-red-400" /> Hide
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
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
                                    <h3 className="text-lg font-bold">Contract Details</h3>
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
                                        <p className="font-bold text-emerald-600 text-lg">${formatCurrency(selectedContract.salePrice)}
                                        </p>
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
                                            <p className="font-bold text-green-600 text-lg">${formatCurrency(selectedContract.paidAmount)}
                                            </p>
                                        </div>
                                        <div className="bg-red-50 rounded-xl p-4 border border-red-200 text-center">
                                            <span className="text-xs text-gray-500 block">Remaining</span>
                                            <p className="font-bold text-red-600 text-lg">
                                                ${formatCurrency(selectedContract.remainingAmount)}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Notes */}
                                {selectedContract.notes && (
                                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                                        <h4 className="text-sm font-semibold text-gray-700 mb-2">Notes</h4>
                                        <p className="text-gray-600 text-sm whitespace-pre-wrap break-words">
                                            {selectedContract.notes}
                                        </p>
                                    </div>
                                )}
                                {/* Meta Info */}
                                <div className="text-xs text-gray-400 text-center pt-4 border-t border-gray-100">
                                    Created: {new Date(selectedContract.createdAt).toLocaleString()}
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
                                        View Full Contract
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
                                className="bg-gradient-to-r from-emerald-600 to-emerald-700 px-6 py-4 text-white flex items-center justify-between sticky top-0 z-10 rounded-t-2xl">
                                <div>
                                    <h3 className="text-lg font-bold flex items-center gap-2">
                                        <FileText className="w-5 h-5" />
                                        {showContractPreview.financeContract ? `Contract Group #${showContractPreview.contractNumber || showContractPreview.id}` : `Contract #${showContractPreview.contractNumber || showContractPreview.id}`}
                                    </h3>
                                    <p className="text-sm text-emerald-100">Official Document View - Ready to Print/Download</p>
                                </div>

                                {/* Tab toggles if grouped contract */}
                                {showContractPreview.financeContract && (
                                    <div className="flex bg-emerald-800/50 p-1 rounded-lg">
                                        <button
                                            onClick={() => setPreviewTab('land')}
                                            className={`px-4 py-1.5 text-sm font-medium rounded transition-colors ${previewTab === 'land' ? 'bg-white text-emerald-700 shadow' : 'text-emerald-50 hover:bg-emerald-700'}`}
                                        >
                                            Step 1: Land
                                        </button>
                                        <button
                                            onClick={() => setPreviewTab('finance')}
                                            className={`px-4 py-1.5 text-sm font-medium rounded transition-colors ${previewTab === 'finance' ? 'bg-white text-emerald-700 shadow' : 'text-emerald-50 hover:bg-emerald-700'}`}
                                        >
                                            Step 2: Finance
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
                                                <span className="hidden sm:inline">Download PDF</span>
                                            </button>
                                            <button onClick={() => handlePrintRawPdf(showContractPreview)}
                                                className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors flex items-center gap-2"
                                                title="Print PDF">
                                                <Printer className="w-4 h-4" />
                                                <span className="hidden sm:inline">Print</span>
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
                                    <button onClick={() => setShowContractPreview(null)}
                                        className="p-2 hover:bg-white/20 rounded-lg transition-colors ml-2"
                                    >
                                        <X className="w-5 h-5" />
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
                                            minHeight: '297mm', // Always show A4 paper size for consistency with "vertical half" design
                                            paddingTop: (showContractPreview.type === 'financial_receipt' || previewTab === 'finance') ? '3px' : '0'
                                        }}>
                                        {(showContractPreview.type === 'financial_receipt' || previewTab === 'finance') ? (
                                            <div className="flex flex-col items-center">
                                                {/* Customer Copy */}
                                                <div className="w-[210mm] h-[148.5mm] flex justify-center items-center">
                                                    <FinancialReceiptA5 contract={{ ...(previewTab === 'finance' ? showContractPreview.financeContract : showContractPreview), isCopy: 'customer' }} />
                                                </div>

                                                {/* Dotted Cut Line */}
                                                <div className="w-full border-b-2 border-dashed border-gray-300 relative my-0">
                                                    <div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-4 py-1 border border-gray-200 rounded-full text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2 z-10">
                                                        ✂️ ڤیرە ببرە  (Cut Here)
                                                    </div>
                                                </div>

                                                {/* Office Copy */}
                                                <div className="w-[210mm] h-[148.5mm] flex justify-center items-center">
                                                    <FinancialReceiptA5 contract={{ ...(previewTab === 'finance' ? showContractPreview.financeContract : showContractPreview), isCopy: 'office' }} />
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="contract-preview p-[10mm]"
                                                style={{ position: 'relative', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '9.5pt', lineHeight: 1.45, color: '#0f172a', width: '210mm', minHeight: '297mm', fontWeight: 600 }}>

                                                {/* Header - Simple White Design */}
                                                <div className="bg-white text-black border-b-2 border-black" dir="rtl">

                                                    <div className="py-3">
                                                        <div className="flex items-center justify-between">
                                                            {/* Right Side - Company Info */}
                                                            <div className="flex-1 text-right">
                                                                <div className="flex items-center gap-1.5 mb-1">
                                                                    <span className="text-[9.5pt] font-medium text-black">مکتب</span>
                                                                    <span
                                                                        className="text-[9.5pt] font-bold text-blue-900">{showContractPreview.companyName
                                                                            || 'ناڤئ مەکتەبئ داخلبلکە'}</span>
                                                                </div>
                                                                <p className="text-[9.5pt] text-black font-medium mt-0.5">بو کرین و فروتنا ئەرد
                                                                    و
                                                                    خانیا و شقە</p>
                                                                <p className="text-[9.5pt] text-black mt-0.5">ڕیقەبەڕیا : <span
                                                                    className="text-blue-900 font-bold">{showContractPreview.companyManager
                                                                        || 'ناڤئ رئڤەبەری'}</span></p>
                                                                <div className="flex items-center gap-3 mt-1.5">
                                                                    <span className="text-blue-900 font-bold"
                                                                        dir="ltr">{showContractPreview.companyPhone1 || '0750 000 00 00'}</span>
                                                                    <span className="text-blue-900 font-bold"
                                                                        dir="ltr">{showContractPreview.companyPhone2 || '0750 000 00 00'}</span>
                                                                </div>
                                                                <p className="text-[9.5pt] font-medium text-black mt-1">ناڤونیشان / <span
                                                                    className="text-blue-900 font-bold">{showContractPreview.companyAddress
                                                                        || 'ناڤونیشانئ مەکتەبئ داخلبلکە'}</span></p>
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
                                                                    <span className="font-bold">ژمارە :</span>
                                                                    <span
                                                                        className="border border-gray-400 bg-gray-50 px-2 min-w-[50pt] text-center text-blue-900 font-bold"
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
                                                <div className="pt-2 pb-25 border-gray-300" dir="rtl">
                                                    <div className="flex justify-between items-center">
                                                        {/* Unit Type Checkboxes */}
                                                        <div className="flex gap-4 text-xs">
                                                            <label className="flex items-center gap-1">
                                                                <input type="checkbox" checked={showContractPreview.unitType === 'donum'}
                                                                    readOnly className="w-3.5 h-3.5 accent-black" />
                                                                <span className="font-medium">دونەم</span>
                                                            </label>
                                                            <label className="flex items-center gap-1">
                                                                <input type="checkbox" checked={showContractPreview.unitType === 'nolk'} readOnly
                                                                    className="w-3.5 h-3.5 accent-black" />
                                                                <span className="font-medium">نولک</span>
                                                            </label>
                                                            <label className="flex items-center gap-1">
                                                                <input type="checkbox" checked={showContractPreview.unitType === 'meter'}
                                                                    readOnly className="w-3.5 h-3.5 accent-black" />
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
                                                <div className="py-3 text-[9.5pt] leading-relaxed" dir="rtl">

                                                    {/* Seller Info Row */}
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <span className="font-bold text-sm">فروشیار :</span>
                                                        <span
                                                            className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 text-blue-900 font-bold text-sm">{showContractPreview.sellerName
                                                                || '............................................................'}</span>
                                                        <span className="font-medium">تەلەفون :</span>
                                                        <span
                                                            className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold"
                                                            dir="ltr">{showContractPreview.sellerPhone || '..........................'}</span>
                                                    </div>

                                                    {/* Buyer Info Row */}
                                                    <div className="flex items-center gap-2 mb-3">
                                                        <span className="font-bold text-sm">بکر :</span>
                                                        <span
                                                            className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 mr-4 text-blue-900 font-bold text-sm">{showContractPreview.buyerName
                                                                || '............................................................'}</span>
                                                        <span className="font-medium">تەلەفون :</span>
                                                        <span
                                                            className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold"
                                                            dir="ltr">{showContractPreview.buyerPhone || '..........................'}</span>
                                                    </div>

                                                    {/* Notice Line */}
                                                    <div className="text-[11pt] text-gray-600 mb-3 leading-tight">
                                                        ـ هەردوو لا سەر ناڤی هەڤبەستی ل دیڤ ئەڤان مرجان ل خوارئ رئککەفتن
                                                    </div>

                                                    {/* Property Details Table */}
                                                    <div className="mb-2"> {/* increase margin-bottom for spacing */}
                                                        <p className="text-[9.5pt] font-medium mb-3">
                                                            1. فروشیار دوپات دکەت کو ئەڤ ئاڤاهیێ ساخلەتێن وی ل خوارێ یێ فروتیە بکری.
                                                        </p>
                                                        <div className="border border-gray-400">
                                                            <table className="w-full text-[9.5pt] border-collapse">
                                                                <thead className="bg-gray-100">
                                                                    <tr>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">جورا
                                                                            ئاڤاهی</th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">ژمارا
                                                                            خانی</th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">زنجیره
                                                                        </th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">تاخ
                                                                        </th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">ژمارا
                                                                            پارچن</th>
                                                                        <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">ژمارا
                                                                            کورتی</th>
                                                                        <th className="pb-3 pt-0 px-1 font-bold">ناڤی کورتی</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    <tr className="border-t border-gray-400 text-blue-900 font-bold">
                                                                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center">
                                                                            {showContractPreview.propertyType || '............'}</td>
                                                                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center"
                                                                            dir="ltr">{showContractPreview.houseNumber || '............'}</td>
                                                                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center"
                                                                            dir="ltr">{showContractPreview.chainNumber || '............'}</td>
                                                                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center">
                                                                            {showContractPreview.district || '............'}</td>
                                                                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center"
                                                                            dir="ltr">{showContractPreview.parcelNumber || '............'}</td>
                                                                        <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center"
                                                                            dir="ltr">{showContractPreview.sectorNumber || '............'}</td>
                                                                        <td className="pb-3 pt-0 px-1 text-center">
                                                                            {showContractPreview.sectorName || '............'}</td>
                                                                    </tr>
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    </div>


                                                    {/* Contract Terms - 9 Terms with Dotted Input Lines */}
                                                    <div className="text-[9.5pt] leading-[1.6] space-y-1 mb-3">
                                                        <p>2. بهایێ فروتنێ ئەو ل سەر پێک هاتین <span
                                                            className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.term2Details
                                                                || '................................'}</span>  بو فروشیاری<span
                                                                    className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.term2Currency
                                                                        || '..................'}</span> وەک دەسیع</p>
                                                        <p className="pr-4">ژ بکری وەرگرتن و پشتی مامەلەت و راپورت ل تاپویێ ب دوماهیک دهێن دێ
                                                            پارچن وەرگریت .</p>

                                                        <p>3. هەکە فروشیاری مامەلە برێڤە نەبر یان لێڤەبو پێتڤیە دسبعی بو بکری بزڤرینیت . ژ بلی
                                                            هندێ دێ سوزێ دەت کو <span
                                                                className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.term3Penalty
                                                                    || '..................'}</span>  بدەتێ و پێتڤی چ هوژداریێن فەرمی نینە .
                                                        </p>

                                                        <p>4. هە کە بکر ب مەرجێن ل سەری رازی بوو . دێ سوزێ دەت کو هەقی کرینێ بدەتە فروشیاری
                                                            ئەوژی پشتی مامەلەت و راپورت ل فەرمانگەها</p>
                                                        <p className="pr-4">تاپویێ ب دوماهیک دهێن و هەکە ژ کرینێ یان هەقی لێڤەبو دێ سوزێ دەت
                                                            <span
                                                                className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.guarantor
                                                                    || '..............................'}</span>  بدەتە فروشیاری و پێتڤی چ</p>
                                                        <p className="pr-4">هوژداریێن فەرمی نینە داخازا دسبعی بکەت</p>

                                                        <p>5. هەمى خويكێن فروتنێ و مەزاختنین دی دێ بو <span
                                                            className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.term5Details
                                                                || '................................'}</span> كه‌ڤن .</p>

                                                        <p>6. باجین وەرگرتن و ژێک جوداکرن و راستکرنێ و خويكا ملكى دێ ل سه‌ر فروشيارى بن .</p>

                                                        <p>7. هه‌ر دوو لا دێ سوزێ ده‌ن كو هه‌ر ئيك ژ وان ده‌لالين ب رێژا <span
                                                            className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold"
                                                            dir="ltr">{showContractPreview.commissionPercent || '........'}</span> ژ سه‌دێ ب
                                                            ده‌ته‌ ده‌لالى <span
                                                                className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.brokerName
                                                                    || '.....................'}</span> يێ كو</p>
                                                        <p className="pr-4">ب ناڤبژێڤانى د هه‌ڤبه‌ستا فروتنێ دا كرى و هه‌كه‌ ئيك ژ هه‌ردوكا ل
                                                            مه‌رجێن ڤێ هه‌ڤبه‌ستێ لێڤه‌بوو دێ سوزێ ده‌ت كو دووجاركى ده‌لاليا ل سه‌رى</p>
                                                        <p className="pr-4">بده‌ت . به‌لێ هه‌كه‌ هه‌ردو لا پێك هاتن كو ل هه‌ڤبه‌ستێ لێ ڤه‌بنه‌ڤه
                                                            دێ ده‌لاليا ل سه‌رى ده‌ن ل ديف رازيبون و پيكهاتنا هه‌ردوو لا</p>
                                                        <p className="pr-4">ئه‌ڤ هه‌ڤبه‌سته هاته‌ ئيمزاكرن .</p>

                                                        <p>8. ژڤانێ ڤالاکرنا خانی بەر : <span
                                                            className="border-b border-dotted border-gray-500 px-3 text-blue-900 font-bold">{showContractPreview.vacateDate
                                                                ? formatDate(showContractPreview.vacateDate) :
                                                                '......../......../20........'}</span></p>

                                                        <p>9. فروشیار دێ سوزێ دەت کو خانی ل ژڤانێ دیارکری ل سەری ڤالاکەت بەرەڤاژى وێ دێ کریا
                                                            هەيڤانه <span
                                                                className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{showContractPreview.witnessDetails
                                                                    || '..................'}</span>  ده‌ت .</p>
                                                    </div>

                                                    {/* Important Notice */}
                                                    <div
                                                        className="text-[9.5pt] mb-1 p-1 pb-2 bg-gray-50 border border-gray-300 rounded flex justify-center flex-col ">
                                                        <div className='flex gap-1 -mt-2'><span className="font-bold text-black ">تیبینی
                                                            :</span>
                                                            <span className="text-gray-700  ">هەر ژ روژا ئیمزاکرنا هەڤبەست پئتڤیە هەردولا
                                                                مامەلەتا
                                                                خانی د (15) روژادا ب دوماهی بینن، بەروڤاژی وئ نڤیسیگە</span></div>
                                                        <span className="text-gray-700 pr-10">نەیا بەریسیاره.</span>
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
                                                                <div className="font-bold text-black mb-1">تئبینی :</div>

                                                                <pre className="
                                     text-gray-700
                                     font-sans text-[9.5pt]
                                     whitespace-pre-wrap break-words
                                     leading-[1.5em]
                                     min-h-[6.2em]
                                     block
                                   ">
                                                                    {showContractPreview.notes}
                                                                </pre>
                                                            </div>
                                                        </div>
                                                    )}


                                                    {/* Signatures Section */}
                                                    <table className="w-full mt-6 text-[9.5pt] border-collapse table-fixed" dir="rtl">
                                                        <tr>
                                                            {/* Right - Seller */}
                                                            <td className="w-1/4 text-right align-top px-2 break-words">
                                                                <p className="font-bold mb-1">ناڤ ونیمزا فروشیاری</p>
                                                                <p
                                                                    className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">
                                                                    {showContractPreview.sellerSignatureName || ''}
                                                                </p>
                                                            </td>

                                                            {/* Middle - Witness 1 */}
                                                            <td className="w-1/4 text-center align-top px-2 break-words">
                                                                <p className="font-bold mb-1">ناڤ ونیمزا شاهید 1</p>
                                                                <p
                                                                    className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">
                                                                    {showContractPreview.witness1 || ''}
                                                                </p>
                                                            </td>

                                                            {/* Middle - Witness 2 */}
                                                            <td className="w-1/4 text-center align-top px-2 break-words">
                                                                <p className="font-bold mb-1">ناڤ ونیمزا شاهید 2</p>
                                                                <p
                                                                    className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">
                                                                    {showContractPreview.witness2 || ''}
                                                                </p>
                                                            </td>

                                                            {/* Left - Buyer */}
                                                            <td className="w-1/4 text-left align-top px-2 break-words">
                                                                <p className="font-bold mb-1">ناڤ ونیمزا بکری</p>
                                                                <p
                                                                    className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">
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

            {/* Step 2 (Finance) Modal */}
            {
                financeModalContract && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-in fade-in duration-200">
                        <div className="bg-white rounded-3xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-gray-100 scale-in-center">
                            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-8 py-6 text-white flex items-center justify-between sticky top-0 z-10 shrink-0">
                                <div>
                                    <h3 className="text-xl font-black flex items-center gap-2">
                                        بسوولا وەرگرتنا پاری (Step 2)
                                    </h3>
                                    <p className="text-emerald-50/80 text-sm mt-1 font-medium">Adding Finance Receipt for #{financeModalContract.contractNumber}</p>
                                </div>
                                <button onClick={() => setFinanceModalContract(null)} className="p-2.5 hover:bg-white/20 rounded-xl transition-all hover:rotate-90 text-white border-0 bg-transparent">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
                                <div className="grid grid-cols-1 lg:grid-cols-[400px,1fr] gap-8" dir="rtl">
                                    {/* Form Fields Side */}
                                    <div className="space-y-4">
                                        <div className="bg-gray-50/50 p-6 rounded-2xl border border-gray-100 space-y-4">
                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-1.5 px-1 text-right">ڕێکەفت (Date)</label>
                                                <input
                                                    type="date"
                                                    value={financialData.receiptDate || ''}
                                                    onChange={(e) => handleFinancialInput('receiptDate', e.target.value)}
                                                    className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-emerald-500 outline-none transition-all font-medium text-right"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-1.5 px-1 text-right">Logo / لۆگۆ</label>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={handleFinancialLogoUpload}
                                                    className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-emerald-500 outline-none transition-all font-medium text-right"
                                                />
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-bold text-gray-700 mb-1.5 px-1 text-right">تەلەفون 1</label>
                                                    <input
                                                        type="text"
                                                        value={financialData.companyPhone1 || ''}
                                                        onChange={(e) => handleFinancialInput('companyPhone1', e.target.value)}
                                                        className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-emerald-500 outline-none transition-all font-mono"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-bold text-gray-700 mb-1.5 px-1 text-right">تەلەفون 2</label>
                                                    <input
                                                        type="text"
                                                        value={financialData.companyPhone2 || ''}
                                                        onChange={(e) => handleFinancialInput('companyPhone2', e.target.value)}
                                                        className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-emerald-500 outline-none transition-all font-mono"
                                                    />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-bold text-gray-700 mb-1.5 px-1 text-right">یێ دایە ڤێ (Payer Name)</label>
                                                    <input
                                                        type="text"
                                                        value={financialData.payerName || ''}
                                                        onChange={(e) => handleFinancialInput('payerName', e.target.value)}
                                                        className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-emerald-500 outline-none transition-all font-medium text-right"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-bold text-gray-700 mb-1.5 px-1 text-right">یێ وەرگرتی (Receiver Name)</label>
                                                    <input
                                                        type="text"
                                                        value={financialData.receiverName || ''}
                                                        onChange={(e) => handleFinancialInput('receiverName', e.target.value)}
                                                        className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-emerald-500 outline-none transition-all font-medium text-right"
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-1.5 px-1 text-right">من وەرگرت ژبەرێز (Received From)</label>
                                                <input
                                                    type="text"
                                                    value={financialData.receivedFrom || ''}
                                                    onChange={(e) => handleFinancialInput('receivedFrom', e.target.value)}
                                                    className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-emerald-500 outline-none transition-all font-medium text-right"
                                                />
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-bold text-gray-700 mb-1.5 px-1 text-right">بهایێ گشتی (Total)</label>
                                                    <input
                                                        type="number"
                                                        value={financialData.totalAmount || ''}
                                                        onChange={(e) => handleFinancialInput('totalAmount', e.target.value)}
                                                        className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-emerald-500 outline-none transition-all font-mono"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-bold text-gray-700 mb-1.5 px-1 text-right">دراو (Currency)</label>
                                                    <select
                                                        value={financialData.currencyType || 'دولار'}
                                                        onChange={(e) => handleFinancialInput('currencyType', e.target.value)}
                                                        className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-emerald-500 outline-none transition-all font-bold text-right"
                                                    >
                                                        <option value="دولار">دولار (USD)</option>
                                                        <option value="دینار">دینار (IQD)</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-bold text-gray-700 mb-1.5 px-1 text-right">کۆژمێ پارەی (Cash)</label>
                                                    <input
                                                        type="number"
                                                        value={financialData.cashAmount || ''}
                                                        onChange={(e) => handleFinancialInput('cashAmount', e.target.value)}
                                                        className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-emerald-500 outline-none transition-all font-mono"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-bold text-gray-700 mb-1.5 px-1 text-right">پاری مایی (Remain)</label>
                                                    <input
                                                        type="number"
                                                        readOnly
                                                        value={financialData.remainingAmount || 0}
                                                        className="w-full px-4 py-3 bg-gray-100 border-2 border-gray-100 rounded-xl text-red-600 font-bold font-mono outline-none"
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-1.5 px-1 text-right">مەرەما پێدانێ (Purpose)</label>
                                                <input
                                                    type="text"
                                                    value={financialData.paymentPurpose || ''}
                                                    onChange={(e) => handleFinancialInput('paymentPurpose', e.target.value)}
                                                    className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-emerald-500 outline-none transition-all font-medium text-right"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-1.5 px-1 text-right">ژبە‌ ر (Reason)</label>
                                                <input
                                                    type="text"
                                                    value={financialData.reason || ''}
                                                    onChange={(e) => handleFinancialInput('reason', e.target.value)}
                                                    className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-emerald-500 outline-none transition-all font-medium text-right"
                                                />
                                            </div>
                                        </div>

                                        <div className="pt-4 flex gap-3">
                                            <button
                                                onClick={() => setFinanceModalContract(null)}
                                                className="flex-1 py-4 px-6 border-2 border-gray-200 rounded-2xl text-gray-600 font-bold hover:bg-gray-100 transition-all font-sans"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                onClick={handleFinancialSave}
                                                disabled={isSavingFinance}
                                                className="flex-[2] py-4 px-8 bg-emerald-600 text-white rounded-2xl font-black shadow-lg shadow-emerald-200 hover:bg-emerald-700 active:scale-95 transition-all flex items-center justify-center gap-2 font-sans"
                                            >
                                                {isSavingFinance ? 'Saving...' : 'Confirm & Save Receipt'}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Preview Side - Scrollable and Scaled */}
                                    <div className="bg-gray-100 rounded-3xl border-2 border-dashed border-gray-300 p-6 flex flex-col min-h-[500px]">
                                        <div className="flex items-center justify-between mb-4">
                                            <h4 className="text-sm font-black uppercase tracking-widest text-gray-500">Live Receipt Preview</h4>
                                            <span className="text-[10px] bg-white px-2 py-1 rounded-full border text-gray-400 font-sans">A5 Landscape</span>
                                        </div>

                                        <div className="overflow-hidden bg-gray-200 p-4 sm:p-6 flex justify-center custom-scrollbar max-h-[600px] rounded-xl border border-gray-300">
                                            {/* Show an A4 paper in the preview with the receipt at the top to match the "vertical half" print design */}
                                            <div ref={contractPreviewRef} className="shadow-2xl bg-white shrink-0 flex flex-col items-center"
                                                style={{ width: '210mm', height: '297mm', transform: 'scale(0.55)', transformOrigin: 'top center', marginBottom: '-133.6mm' }}>

                                                {/* Top Copy */}
                                                <div className="w-[210mm] h-[148.5mm] flex justify-center items-center pt-2">
                                                    <FinancialReceiptA5 contract={{ ...financialData, isCopy: 'customer' }} />
                                                </div>

                                                {/* Cut Line */}
                                                <div className="w-full border-b-2 border-dashed border-gray-300 relative">
                                                    <div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-3 py-1 border border-gray-100 rounded-full text-[8px] font-bold text-gray-400 uppercase z-10">
                                                        Cut Here
                                                    </div>
                                                </div>

                                                {/* Bottom Copy */}
                                                <div className="w-[210mm] h-[148.5mm] flex justify-center items-center">
                                                    <FinancialReceiptA5 contract={{ ...financialData, isCopy: 'office' }} />
                                                </div>
                                            </div>
                                        </div>

                                        <p className="mt-4 text-center text-xs text-gray-400 font-medium font-sans">This is how the paper will look when printed</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Delete Confirmation Modal */}
            {
                showDeleteConfirm && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center">
                            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertCircle className="w-6 h-6 text-amber-600" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mb-2">
                                Permanently Hide this Contract?
                            </h3>
                            <p className="text-sm text-gray-500 text-center mb-6 px-2">
                                This action is permanent and cannot be undone.
                                <span className="block mt-2 font-bold text-red-600">This contract number will be released and reused for the next new contract.</span>
                            </p>
                            <div className="flex gap-3">
                                <button onClick={() => setShowDeleteConfirm(null)}
                                    className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 transition-colors font-medium font-sans"
                                >
                                    Cancel
                                </button>
                                <button onClick={() => handleConfirmHide(showDeleteConfirm)}
                                    className="flex-[2] px-4 py-2.5 bg-amber-500 text-white rounded-xl hover:bg-amber-600 transition-colors font-medium font-sans"
                                >
                                    Confirm & Permanent Hide
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* FULL SYSTEM RESET Confirmation Modal */}
            {
                showResetConfirm && (
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
                        <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 text-center border-t-8 border-red-600 animate-in fade-in zoom-in duration-200">
                            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Trash2 className="w-10 h-10 text-red-600" />
                            </div>
                            <h3 className="text-2xl font-black text-gray-900 mb-4 uppercase tracking-tight">
                                FULL SYSTEM RESET
                            </h3>
                            <div className="space-y-4 mb-8">
                                <div className="p-4 bg-red-50 rounded-2xl border border-red-100">
                                    <p className="text-red-700 font-bold mb-1">THIS ACTION IS IRREVERSIBLE!</p>
                                    <p className="text-xs text-red-600/80">Every contract, client profile, and historical record will be permanently deleted from the database.</p>
                                </div>
                                <ul className="text-left space-y-2 text-sm text-gray-600 px-4">
                                    <li className="flex items-center gap-2"><span>❌</span> Delete all contracts</li>
                                    <li className="flex items-center gap-2"><span>❌</span> Delete all client profiles</li>
                                    <li className="flex items-center gap-2"><span>🔄</span> Reset IDs to start from 1</li>
                                </ul>
                            </div>
                            <div className="flex flex-col gap-3">
                                <button onClick={handleConfirmReset}
                                    className="w-full px-6 py-4 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-all font-black uppercase tracking-widest text-sm shadow-lg shadow-red-200"
                                >
                                    YES, DELETE EVERYTHING
                                </button>
                                <button onClick={() => setShowResetConfirm(false)}
                                    className="w-full px-6 py-4 bg-gray-100 text-gray-700 rounded-2xl hover:bg-gray-200 transition-all font-bold text-sm uppercase tracking-widest"
                                >
                                    No, Keep my data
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
