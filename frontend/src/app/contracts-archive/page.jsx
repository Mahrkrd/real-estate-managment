'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '../../lib/auth'
import { useContractStore } from '../../lib/data'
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
  Grid3X3,
  List,
  Printer
} from 'lucide-react'

export default function ContractsArchivePage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const { contracts, getContracts, searchContracts, deleteContract, getTotalContractValue, getContractCount } = useContractStore()
  
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [viewMode, setViewMode] = useState('table') // 'table' or 'cards'
  const [sortBy, setSortBy] = useState('date') // 'date', 'seller', 'price'
  const [sortOrder, setSortOrder] = useState('desc')
  const [selectedContract, setSelectedContract] = useState(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null)
  const [showContractPreview, setShowContractPreview] = useState(null)
  const contractPreviewRef = useRef(null)

  // Redirect if not logged in
  useEffect(() => {
    if (!user) {
      router.push('/login')
    }
  }, [user, router])

  // Get filtered and sorted contracts
  const filteredContracts = useMemo(() => {
    if (!user) return []
    
    let results = searchContracts(user, searchQuery, { date: dateFilter })
    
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
  }, [user, searchQuery, dateFilter, sortBy, sortOrder, contracts, searchContracts])

  // Stats
  const stats = useMemo(() => {
    if (!user) return { total: 0, value: 0 }
    return {
      total: getContractCount(user),
      value: getTotalContractValue(user)
    }
  }, [user, contracts, getContractCount, getTotalContractValue])

  const handleDelete = (contractId) => {
    deleteContract(contractId)
    setShowDeleteConfirm(null)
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
      
      // Create PDF - exactly one A4 page
      const pdf = new jsPDF('p', 'mm', 'a4')
      const imgData = canvas.toDataURL('image/jpeg', 0.95)
      
      // Scale image to fit exactly on one A4 page (210mm × 297mm)
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297)
      pdf.save(filename)
    } catch (error) {
      console.error('PDF generation failed:', error)
      alert('PDF نەچووە - تکایە دووبارە هەوڵبدە.')
    }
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
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <title>Contract #${contract.contractNumber || contract.id}</title>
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
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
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
            
            {/* Quick Stats */}
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl px-4 py-2 border border-blue-200">
                <div className="text-xs text-blue-600 font-medium">Total Contracts</div>
                <div className="text-xl font-bold text-blue-700">{stats.total}</div>
              </div>
              <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl px-4 py-2 border border-emerald-200">
                <div className="text-xs text-emerald-600 font-medium">Total Value</div>
                <div className="text-xl font-bold text-emerald-700">${formatCurrency(stats.value)}</div>
              </div>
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
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by seller name, phone, buyer, property... (گەڕان بە ناو، تەلەفون)"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm"
                dir="auto"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Date Filter */}
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm min-w-[180px]"
              />
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm bg-white"
              >
                <option value="date">Sort by Date</option>
                <option value="seller">Sort by Seller</option>
                <option value="price">Sort by Price</option>
              </select>
              
              <button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                title={sortOrder === 'asc' ? 'Ascending' : 'Descending'}
              >
                {sortOrder === 'asc' ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </button>
            </div>

            {/* View Toggle */}
            <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setViewMode('table')}
                className={`p-3 transition-colors ${viewMode === 'table' ? 'bg-blue-500 text-white' : 'hover:bg-gray-50'}`}
              >
                <List className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('cards')}
                className={`p-3 transition-colors ${viewMode === 'cards' ? 'bg-blue-500 text-white' : 'hover:bg-gray-50'}`}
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
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-700 rounded-lg text-xs">
                  Date: {formatDate(dateFilter)}
                  <button onClick={() => setDateFilter('')} className="hover:text-purple-900">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              <button 
                onClick={() => { setSearchQuery(''); setDateFilter(''); }}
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
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Contract #
                    </th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      <div className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        Seller (فروشیار)
                      </div>
                    </th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      <div className="flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        Phone (تەلەفون)
                      </div>
                    </th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        Date (بەروار)
                      </div>
                    </th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      <div className="flex items-center gap-1">
                        <Building2 className="w-3 h-3" />
                        Property
                      </div>
                    </th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      <div className="flex items-center gap-1">
                        <DollarSign className="w-3 h-3" />
                        Price
                      </div>
                    </th>
                    <th className="px-4 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredContracts.map((contract, index) => (
                    <tr 
                      key={contract.id}
                      className={`hover:bg-blue-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}
                    >
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center px-2.5 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium">
                          #{contract.contractNumber || contract.id}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                            {(contract.sellerName || 'U')[0].toUpperCase()}
                          </div>
                          <div>
                            <div className="font-medium text-gray-900 text-sm">{contract.sellerName || '-'}</div>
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
                        <span className="text-sm text-gray-900">{contract.propertyTitle || contract.propertyType || '-'}</span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-sm font-semibold text-emerald-600">${formatCurrency(contract.salePrice)}</span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedContract(contract)}
                            className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setShowDeleteConfirm(contract.id)}
                            className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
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
            {filteredContracts.map((contract) => (
              <div 
                key={contract.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
              >
                {/* Card Header */}
                <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-3 text-white">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">#{contract.contractNumber || contract.id}</span>
                    <span className="text-xs bg-white/20 px-2 py-1 rounded-full">
                      {formatDate(contract.contractDate)}
                    </span>
                  </div>
                </div>
                
                {/* Card Body */}
                <div className="p-4 space-y-3">
                  {/* Seller */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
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
                      <div className="text-sm font-medium text-gray-700 font-mono">{contract.sellerPhone || '-'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 flex items-center gap-1">
                        <DollarSign className="w-3 h-3" /> Price
                      </div>
                      <div className="text-sm font-bold text-emerald-600">${formatCurrency(contract.salePrice)}</div>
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
                </div>
                
                {/* Card Actions */}
                <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
                  <button
                    onClick={() => setSelectedContract(contract)}
                    className="px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Eye className="w-4 h-4" /> View
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(contract.id)}
                    className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-100 rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Contract Details Modal */}
      {selectedContract && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-4 text-white flex items-center justify-between sticky top-0">
              <div>
                <h3 className="text-lg font-bold">Contract Details</h3>
                <p className="text-sm text-blue-100">#{selectedContract.contractNumber || selectedContract.id}</p>
              </div>
              <button 
                onClick={() => setSelectedContract(null)}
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
                  <p className="text-gray-600 text-sm">{selectedContract.notes}</p>
                </div>
              )}
              
              {/* Meta Info */}
              <div className="text-xs text-gray-400 text-center pt-4 border-t border-gray-100">
                Created: {new Date(selectedContract.createdAt).toLocaleString()}
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-gray-100">
                <button
                  onClick={() => {
                    setShowContractPreview(selectedContract)
                    setSelectedContract(null)
                  }}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  View Full Contract
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Contract Preview Modal with PDF/Print */}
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
                <button
                  onClick={() => handleDownloadPDF(showContractPreview)}
                  className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors flex items-center gap-2"
                  title="Download PDF"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">PDF</span>
                </button>
                <button
                  onClick={() => handlePrintContract(showContractPreview)}
                  className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors flex items-center gap-2"
                  title="Print Contract"
                >
                  <Printer className="w-4 h-4" />
                  <span className="hidden sm:inline">Print</span>
                </button>
                <button 
                  onClick={() => setShowContractPreview(null)}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors ml-2"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            {/* Contract Preview - A4 Format */}
            <div className="p-6 bg-gray-100 overflow-y-auto max-h-[calc(100vh-180px)]">
              <div 
                ref={contractPreviewRef}
                className="bg-white mx-auto shadow-lg overflow-hidden"
                style={{ width: '210mm', height: '297mm', maxHeight: '297mm', maxWidth: '100%' }}
              >
                {/* Contract Content - A4 Layout - Exact Template Match */}
                <div className="contract-preview" style={{ fontFamily: 'Arial, sans-serif', width: '210mm', height: '297mm', overflow: 'hidden' }}>
                  
                  {/* Header - Professional Design with Logo */}
                  <div className="bg-gradient-to-l from-teal-600 via-teal-700 to-emerald-800 text-white" dir="rtl">
                    {/* Top gold accent line */}
                    <div className="h-1.5 bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-400"></div>
                    
                    <div className="px-5 py-3">
                      <div className="flex items-center justify-between">
                        {/* Right Side - Company Info */}
                        <div className="flex-1 text-right">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="text-[11px] font-medium text-teal-200">مکتب</span>
                            <span className="text-[11px] font-bold text-white">{showContractPreview.companyName || 'نووسینگەها'}</span>
                          </div>
                          <p className="text-yellow-300 font-bold text-lg leading-tight">{showContractPreview.companyOwner || 'بابی یوسفی'}</p>
                          <p className="text-[9px] text-teal-200 mt-0.5">بو کرین و فروتنا ئەرد و خانیا و شقە</p>
                          <p className="text-[9px] text-teal-300 mt-0.5">ڕیقەبەڕیا : <span className="text-yellow-300 font-medium">{showContractPreview.companyManager || 'ئانس بروای'}</span></p>
                        </div>

                        {/* Center - Logo Space */}
                        <div className="flex-shrink-0 mx-4">
                          {showContractPreview.companyLogo ? (
                            <div className="w-[70px] h-[70px] rounded-full border-2 border-yellow-400/70 shadow-lg overflow-hidden bg-white flex items-center justify-center">
                              <img src={showContractPreview.companyLogo} alt="Logo" className="w-full h-full object-contain p-1" />
                            </div>
                          ) : (
                            <div className="w-[70px] h-[70px] rounded-full border-2 border-dashed border-teal-300/50 flex items-center justify-center bg-teal-800/40">
                              <div className="text-center">
                                <div className="flex items-end justify-center gap-[2px] mb-1">
                                  <div className="w-[5px] h-[10px] bg-teal-400/60 rounded-t-sm"></div>
                                  <div className="w-[5px] h-[14px] bg-teal-300/60 rounded-t-sm"></div>
                                  <div className="w-[5px] h-[18px] bg-yellow-400/60 rounded-t-sm"></div>
                                </div>
                                <p className="text-[6px] text-teal-300/70">لۆگۆ</p>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Left Side - Phone Numbers & Info */}
                        <div className="flex-1 text-left">
                          <div className="text-yellow-300 font-bold text-sm tracking-wide font-mono leading-tight">{showContractPreview.companyPhone1 || '0751 744 7374'}</div>
                          <div className="text-yellow-300 font-bold text-sm tracking-wide font-mono leading-tight">{showContractPreview.companyPhone2 || '0750 429 5601'}</div>
                          <div className="text-teal-300 text-[9px] mt-1">{showContractPreview.companyAddress || 'ناڤ و نیشان'}</div>
                          <div className="text-teal-200/70 text-[9px]">ژ. {showContractPreview.contractNumber || showContractPreview.id}</div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Bottom gold accent line */}
                    <div className="h-0.5 bg-gradient-to-r from-yellow-400/60 via-amber-300/40 to-yellow-400/60"></div>
                  </div>

                  {/* Contract Title Row */}
                  <div className="px-4 py-2 border-b border-gray-300 bg-gray-50" dir="rtl">
                    <div className="flex justify-between items-center">
                      {/* Unit Type Checkboxes */}
                      <div className="flex gap-4 text-xs">
                        <label className="flex items-center gap-1">
                          <input type="checkbox" checked={showContractPreview.unitType === 'donum'} readOnly className="w-3.5 h-3.5 accent-teal-600" />
                          <span className="font-medium">دونەم</span>
                        </label>
                        <label className="flex items-center gap-1">
                          <input type="checkbox" checked={showContractPreview.unitType === 'nolk'} readOnly className="w-3.5 h-3.5 accent-teal-600" />
                          <span className="font-medium">نولک</span>
                        </label>
                        <label className="flex items-center gap-1">
                          <input type="checkbox" checked={showContractPreview.unitType === 'meter'} readOnly className="w-3.5 h-3.5 accent-teal-600" />
                          <span className="font-medium">مەتر</span>
                        </label>
                      </div>
                      
                      {/* Title in Red Box */}
                      <div className="border-2 border-red-500 px-4 py-1 bg-white">
                        <span className="text-red-600 font-bold text-sm">هەڤبەستا فروتنێ</span>
                      </div>
                      
                      {/* Date */}
                      <div className="flex items-center gap-1 text-sm font-medium">
                        <span>بەروار :</span>
                        <span className="border-b border-gray-400 px-1 min-w-[20px] text-center">{showContractPreview.contractDate ? new Date(showContractPreview.contractDate).getDate() : '....'}</span>
                        <span>/</span>
                        <span className="border-b border-gray-400 px-1 min-w-[20px] text-center">{showContractPreview.contractDate ? new Date(showContractPreview.contractDate).getMonth() + 1 : '....'}</span>
                        <span>/</span>
                        <span>202{showContractPreview.contractDate ? new Date(showContractPreview.contractDate).getFullYear().toString().slice(-1) : '...'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Main Content */}
                  <div className="px-4 py-3 text-[11px] leading-relaxed" dir="rtl">
                    
                    {/* Seller Info Row */}
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-bold text-sm">فروشیار :</span>
                      <span className="flex-1 border-b border-dotted border-gray-500 min-h-[18px] px-1">{showContractPreview.sellerName || '............................................................'}</span>
                      <span className="font-medium">تەلەفون :</span>
                      <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left" dir="ltr">{showContractPreview.sellerPhone || '..........................'}</span>
                    </div>
                    
                    {/* Buyer Info Row */}
                    <div className="flex items-center gap-2 mb-3">
                      <span className="font-bold text-sm">بکر :</span>
                      <span className="flex-1 border-b border-dotted border-gray-500 min-h-[18px] px-1 mr-4">{showContractPreview.buyerName || '............................................................'}</span>
                      <span className="font-medium">تەلەفون :</span>
                      <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left" dir="ltr">{showContractPreview.buyerPhone || '..........................'}</span>
                    </div>
                    
                    {/* Notice Line */}
                    <div className="text-[10px] text-gray-600 mb-3 leading-tight">
                      ـ هەردوو لا سەر ناڤی هەڤبەستی ل دیڤ ئەڤان مرجان ل خوارئ رئککەفتن
                    </div>

                    {/* Property Details Table */}
                    <div className="mb-3">
                      <p className="text-[10px] mb-1 font-medium">1. فروشیار دوپات دکەت کو ئەڤ ئاڤاهیێ ساخلەتێن وی ل خوارێ یێ فروتیە بکری.</p>
                      <div className="border border-gray-400">
                        <table className="w-full text-[10px]">
                          <thead className="bg-amber-50">
                            <tr>
                              <th className="py-1.5 px-1 border-l border-gray-400 font-bold">جورا ئاڤاهی</th>
                              <th className="py-1.5 px-1 border-l border-gray-400 font-bold">ژمارا خانی</th>
                              <th className="py-1.5 px-1 border-l border-gray-400 font-bold">زنجیره</th>
                              <th className="py-1.5 px-1 border-l border-gray-400 font-bold">تاخ</th>
                              <th className="py-1.5 px-1 border-l border-gray-400 font-bold">ژمارا پارچن</th>
                              <th className="py-1.5 px-1 border-l border-gray-400 font-bold">ژمارا کورتی</th>
                              <th className="py-1.5 px-1 font-bold">ناڤی کورتی</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-t border-gray-400">
                              <td className="py-2 px-1 border-l border-gray-400 text-center">{showContractPreview.propertyType || '............'}</td>
                              <td className="py-2 px-1 border-l border-gray-400 text-center">{showContractPreview.houseNumber || '............'}</td>
                              <td className="py-2 px-1 border-l border-gray-400 text-center">{showContractPreview.chainNumber || '............'}</td>
                              <td className="py-2 px-1 border-l border-gray-400 text-center">{showContractPreview.district || '............'}</td>
                              <td className="py-2 px-1 border-l border-gray-400 text-center">{showContractPreview.parcelNumber || '............'}</td>
                              <td className="py-2 px-1 border-l border-gray-400 text-center">{showContractPreview.sectorNumber || '............'}</td>
                              <td className="py-2 px-1 text-center">{showContractPreview.sectorName || '............'}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Contract Terms - 9 Terms with Dotted Input Lines */}
                    <div className="text-[10px] leading-[1.6] space-y-1 mb-3">
                      <p>2. بهایێ فروتنێ ئەو ل سەر پێک هاتین <span className="border-b border-dotted border-gray-500 px-2">{showContractPreview.term2Details || '................................'}</span> دینار و فروشیاری <span className="border-b border-dotted border-gray-500 px-2">{showContractPreview.term2Currency || '..................'}</span> وەک دەسیع</p>
                      <p className="pr-4">ژ بکری وەرگرتن و پشتی مامەلەت و راپورت ل تاپویێ ب دوماهیک دهێن دێ پارێ مای وەرگریت .</p>
                      
                      <p>3. هەکە فروشیاری مامەلە برێڤە نەبر یان لێڤەبو پێتڤیە دسبعی بو بکری بزڤرینیت . ژ بلی هندێ دێ سوزێ دەت کو <span className="border-b border-dotted border-gray-500 px-2 text-blue-600 font-medium">{showContractPreview.term3Penalty || '..................'}</span> دینارا بدەتێ و پێتڤی چ هوژداریێن فەرمی نینە .</p>
                      
                      <p>4. هە کە بکر ب مەرجێن ل سەری رازی بوو . دێ سوزێ دەت کو هەقی کرینێ بدەتە فروشیاری ئەوژی پشتی مامەلەت و راپورت ل فەرمانگەها</p>
                      <p className="pr-4">تاپویێ ب دوماهیک دهێن و هەکە ژ کرینێ یان هەقی لێڤەبو دێ سوزێ دەت <span className="border-b border-dotted border-gray-500 px-2">{showContractPreview.guarantor || '..............................'}</span> دینارا بدەتە فروشیاری و پێتڤی چ</p>
                      <p className="pr-4">هوژداریێن فەرمی نینە داخازا دسبعی بکەت</p>
                      
                      <p>5. هەمى خويكێن فروتنێ و مەزاختنین دی دێ بو <span className="border-b border-dotted border-gray-500 px-2">{showContractPreview.term5Details || '................................'}</span> كه‌ڤن .</p>
                      
                      <p>6. باجین وەرگرتن و ژێک جوداکرن و راستکرنێ و خويكا ملكى دێ ل سه‌ر فروشيارى بن .</p>
                      
                      <p>7. هه‌ر دوو لا دێ سوزێ ده‌ن كو هه‌ر ئيك ژ وان ده‌لالين ب رێژا <span className="border-b border-dotted border-gray-500 px-2">{showContractPreview.commissionPercent || '........'}</span> ژ سه‌دێ ب ده‌ته‌ ده‌لالى <span className="border-b border-dotted border-gray-500 px-2">{showContractPreview.brokerName || '.....................'}</span> يێ كو</p>
                      <p className="pr-4">ب ناڤبژێڤانى د هه‌ڤبه‌ستا فروتنێ دا كرى و هه‌كه‌ ئيك ژ هه‌ردوكا ل مه‌رجێن ڤێ هه‌ڤبه‌ستێ لێڤه‌بوو دێ سوزێ ده‌ت كو دووجاركى ده‌لاليا ل سه‌رى</p>
                      <p className="pr-4">بده‌ت . به‌لێ هه‌كه‌ هه‌ردو لا پێك هاتن كو ل هه‌ڤبه‌ستێ لێ ڤه‌بنه‌ڤه دێ ده‌لاليا ل سه‌رى ده‌ن ل ديف رازيبون و پيكهاتنا هه‌ردوو لا</p>
                      <p className="pr-4">ئه‌ڤ هه‌ڤبه‌سته هاته‌ ئيمزاكرن .</p>
                      
                      <p>8. ژڤانێ ڤالاکرنا خانی بەر : <span className="border-b border-dotted border-gray-500 px-3">{showContractPreview.vacateDate ? formatDate(showContractPreview.vacateDate) : '........ / ........ / 20........'}</span></p>
                      
                      <p>9. فروشیار دێ سوزێ دەت کو خانی ل ژڤانێ دیارکری ل سەری ڤالاکەت بەرەڤاژى وێ دێ کریا هەيڤانه <span className="border-b border-dotted border-gray-500 px-2">{showContractPreview.witnessDetails || '..................'}</span> دينارا ده‌ت .</p>
                    </div>

                    {/* Important Notice */}
                    <div className="text-[9px] mb-3 p-2 bg-gray-50 border border-gray-300 rounded">
                      <span className="font-bold text-red-600">تیبینی :</span>
                      <span className="text-gray-700">هەر ژ روژا ئیمزاکرنا هەڤبەست پئتڤیە هەردولا مامەلەتا خانی د (15) روژادا ب دوماهی بینن، بەروڤاژی وئ نڤیسیگە</span>
                      <br />
                      <span className="text-gray-700 pr-8">نەیا بەریسیاره.</span>
                    </div>

                    {/* Price Summary Box */}
                    <div className="flex items-center justify-between gap-4 mb-4 text-[11px] bg-emerald-50 px-3 py-2 rounded border border-emerald-300">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">بهای:</span>
                        <span className="text-base font-bold text-emerald-700" dir="ltr">${formatCurrency(showContractPreview.salePrice) || '............'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">دراو:</span>
                        <span className="font-bold text-blue-600" dir="ltr">${formatCurrency(showContractPreview.paidAmount) || '............'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">ماوە:</span>
                        <span className="font-bold text-red-600" dir="ltr">${formatCurrency(showContractPreview.remainingAmount) || '............'}</span>
                      </div>
                      {showContractPreview.paymentDeadline && (
                        <div className="flex items-center gap-2">
                          <span className="font-medium">دوماهی:</span>
                          <span className="font-bold text-purple-600">{formatDate(showContractPreview.paymentDeadline)}</span>
                        </div>
                      )}
                    </div>

                    {/* Additional Notes - User's Custom Notes */}
                    {showContractPreview.notes && (
                      <div className="text-[10px] mb-3 p-2 bg-blue-50 border border-blue-200 rounded">
                        <span className="font-bold text-blue-700">تیبینی :</span>
                        <span className="text-gray-700"> {showContractPreview.notes}</span>
                      </div>
                    )}

                    {/* Signatures Section */}
                    <div className="grid grid-cols-2 gap-8 mt-6 text-center text-[11px]">
                      {/* Right - Seller */}
                      <div className="text-right">
                        <p className="font-bold mb-2">ناڤ ونیمزا فروشیاری</p>
                        <p className="border-b border-dotted border-gray-500 pb-1 mb-4 min-h-[20px] text-blue-600 font-medium">{showContractPreview.sellerSignatureName || '................................'}</p>
                        <div className="border-b border-gray-400 mb-2"></div>
                        <p className="text-[10px] text-gray-500">دیدەڤان</p>
                      </div>
                      
                      {/* Left - Buyer */}
                      <div className="text-left">
                        <p className="font-bold mb-2">ناڤ ونیمزا بکری</p>
                        <p className="border-b border-dotted border-gray-500 pb-1 mb-4 min-h-[20px] text-blue-600 font-medium">{showContractPreview.buyerSignatureName || '................................'}</p>
                        <div className="border-b border-gray-400 mb-2"></div>
                        <p className="text-[10px] text-gray-500">دیدەڤان</p>
                      </div>
                    </div>

                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
            <h3 className="text-lg font-bold text-center text-gray-900 mb-2">Delete Contract?</h3>
            <p className="text-sm text-gray-500 text-center mb-6">
              This action cannot be undone. The contract will be permanently removed from the archive.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(showDeleteConfirm)}
                className="flex-1 px-4 py-2.5 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors font-medium"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Print Styles for Contract Preview - A4 Format
const contractPrintStyles = `
  @page { 
    size: A4; 
    margin: 0;
  }
  
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    color-adjust: exact !important;
  }
  
  html, body {
    margin: 0;
    padding: 0;
    width: 210mm;
    height: 297mm;
    overflow: hidden;
  }
  
  body { 
    font-family: 'Segoe UI', Tahoma, Arial, sans-serif; 
    direction: rtl;
    font-size: 9pt;
    line-height: 1.2;
  }
  
  .contract-preview {
    background: white;
    width: 210mm;
    height: 297mm;
    max-height: 297mm;
    overflow: hidden;
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    page-break-after: avoid;
    page-break-inside: avoid;
  }
  
  table { 
    width: 100%; 
    border-collapse: collapse; 
    page-break-inside: avoid;
  }
  
  th, td { 
    padding: 3px 4px; 
    text-align: center; 
    border: 1px solid #374151; 
    font-size: 8pt;
  }
  
  thead { background-color: #fffbeb !important; }
  
  .bg-gradient-to-l { background: linear-gradient(to left, #0d9488, #0f766e, #065f46) !important; }
  .bg-gradient-to-r { background: linear-gradient(to right, #facc15, #fbbf24, #facc15) !important; }
  .bg-emerald-50 { background-color: #ecfdf5 !important; }
  .bg-amber-50 { background-color: #fffbeb !important; }
  .bg-gray-50 { background-color: #f9fafb !important; }
  .bg-blue-50 { background-color: #eff6ff !important; }
  .bg-teal-800\\/40 { background-color: rgba(17, 94, 89, 0.4) !important; }
  
  .text-white { color: white !important; }
  .text-emerald-700 { color: #047857 !important; }
  .text-emerald-600 { color: #059669 !important; }
  .text-blue-700 { color: #1d4ed8 !important; }
  .text-blue-600 { color: #2563eb !important; }
  .text-purple-600 { color: #9333ea !important; }
  .text-gray-700 { color: #374151 !important; }
  .text-gray-600 { color: #4b5563 !important; }
  .text-gray-500 { color: #6b7280 !important; }
  .text-red-600 { color: #dc2626 !important; }
  .text-yellow-300 { color: #fde047 !important; }
  .text-yellow-400 { color: #facc15 !important; }
  .text-teal-100 { color: #ccfbf1 !important; }
  .text-teal-200 { color: #99f6e4 !important; }
  .text-teal-300 { color: #5eead4 !important; }
  
  .border { border: 1px solid #e5e7eb !important; }
  .border-emerald-200 { border-color: #a7f3d0 !important; }
  .border-emerald-300 { border-color: #6ee7b7 !important; }
  .border-blue-200 { border-color: #bfdbfe !important; }
  .border-gray-300 { border-color: #d1d5db !important; }
  .border-gray-400 { border-color: #9ca3af !important; }
  .border-red-500 { border-color: #ef4444 !important; }
  .border-yellow-400\\/70 { border-color: rgba(250, 204, 21, 0.7) !important; }
  
  .rounded { border-radius: 4px; }
  .rounded-full { border-radius: 9999px; }
  .font-bold { font-weight: bold !important; }
  .font-medium { font-weight: 500 !important; }
  
  img { max-width: 100%; height: auto; }
  
  .signatures-section { 
    margin-top: 30px;
    page-break-inside: avoid;
  }
`

