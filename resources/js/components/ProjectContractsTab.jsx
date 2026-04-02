import { useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Pagination from './Pagination'
import {
  Search,
  FileText,
  Calendar,
  Phone,
  User,
  Building2,
  DollarSign,
  Eye,
  Plus,
  X,
  ChevronDown,
  ChevronUp,
  Clock,
  List,
  Grid3X3,
  Trash2,
  Loader2,
  ScrollText,
  Copy,
} from 'lucide-react'

const CONTRACT_TYPE_COLOR = {
  sale: 'bg-green-100 text-green-700',
  rent: 'bg-blue-100 text-blue-700',
  land: 'bg-amber-100 text-amber-700',
  finance: 'bg-purple-100 text-purple-700',
}

export default function ProjectContractsTab({
  contracts,
  contractsLoading,
  user,
  t,
  can,
  onOpenFinanceModal,
  onViewContract,
}) {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [viewMode, setViewMode] = useState('cards')
  const [sortBy, setSortBy] = useState('date')
  const [sortOrder, setSortOrder] = useState('desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedContract, setSelectedContract] = useState(null)
  const itemsPerPage = 12

  // Filter + sort contracts client-side (project contracts are already loaded)
  const filteredContracts = useMemo(() => {
    let filtered = contracts || []

    // Type filter
    if (typeFilter !== 'all') {
      filtered = filtered.filter(c => {
        if (typeFilter === 'sold') return c.type !== 'rent' && c.contract_type !== 'rent'
        if (typeFilter === 'rent') return c.type === 'rent' || c.contract_type === 'rent'
        return true
      })
    }

    // Date filter
    if (dateFilter) {
      filtered = filtered.filter(c => {
        const d = c.contractDate || c.contract_date || ''
        return d.startsWith(dateFilter)
      })
    }

    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      filtered = filtered.filter(c =>
        (c.contractNumber || c.contract_number || '').toLowerCase().includes(q) ||
        (c.sellerName || c.seller_name || '').toLowerCase().includes(q) ||
        (c.buyerName || c.buyer_name || '').toLowerCase().includes(q) ||
        (c.sellerPhone || '').includes(q) ||
        (c.propertyTitle || '').toLowerCase().includes(q)
      )
    }

    // Sort
    filtered = [...filtered].sort((a, b) => {
      let cmp = 0
      if (sortBy === 'date') {
        cmp = new Date(a.contractDate || a.contract_date || 0) - new Date(b.contractDate || b.contract_date || 0)
      } else if (sortBy === 'seller') {
        cmp = (a.sellerName || '').localeCompare(b.sellerName || '')
      } else if (sortBy === 'price') {
        cmp = (Number(a.salePrice || a.sale_price || 0)) - (Number(b.salePrice || b.sale_price || 0))
      }
      return sortOrder === 'desc' ? -cmp : cmp
    })

    return filtered
  }, [contracts, typeFilter, dateFilter, searchQuery, sortBy, sortOrder])

  useEffect(() => { setCurrentPage(1) }, [searchQuery, dateFilter, typeFilter, sortBy, sortOrder])

  const formatDate = (dateString) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }

  // Pagination
  const indexOfLast = currentPage * itemsPerPage
  const indexOfFirst = indexOfLast - itemsPerPage
  const paginatedContracts = filteredContracts.slice(indexOfFirst, indexOfLast)

  if (contractsLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="animate-spin text-primary" />
      </div>
    )
  }

  return (
    <>
      {/* Filter Bar */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-2 mb-4">
        <div className="flex flex-col lg:flex-row items-center gap-2">
          {/* View Toggle */}
          <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden shrink-0">
            <button onClick={() => setViewMode('table')}
              className={`p-2 transition-colors ${viewMode === 'table' ? 'bg-blue-600 text-white' : 'hover:bg-gray-50 text-gray-500'}`}>
              <List className="w-4 h-4" />
            </button>
            <button onClick={() => setViewMode('cards')}
              className={`p-2 transition-colors ${viewMode === 'cards' ? 'bg-blue-600 text-white' : 'hover:bg-gray-50 text-gray-500'}`}>
              <Grid3X3 className="w-4 h-4" />
            </button>
          </div>

          <div className="h-6 w-px bg-gray-200 hidden lg:block mx-1"></div>

          {/* Sort */}
          <div className="flex items-center gap-1 shrink-0">
            <select value={sortBy} onChange={e => setSortBy(e.target.value)}
              className="ps-3 pe-8 py-1.5 border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-[11px] font-bold bg-white text-gray-700">
              <option value="date">{t('clients.sortBy.date') || 'Date'}</option>
              <option value="seller">{t('clients.sortBy.seller') || 'Seller'}</option>
              <option value="price">{t('contracts.salePrice') || 'Price'}</option>
            </select>
            <button onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
              className="p-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500 transition-colors">
              {sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          <div className="h-6 w-px bg-gray-200 hidden lg:block mx-1"></div>

          {/* Type Filter */}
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

          <div className="h-6 w-px bg-gray-200 hidden lg:block mx-1"></div>

          {/* Date Filter */}
          <div className="relative shrink-0">
            <Calendar className="absolute start-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)}
              className="ps-8 pe-3 py-1.5 border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-[11px] font-bold w-36 bg-white text-gray-700" />
          </div>

          {/* Search */}
          <div className="flex-1 relative w-full lg:w-auto">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder={t('archive.searchPlaceholder') || 'Search contracts...'}
              className="w-full ps-9 pe-8 py-1.5 border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-[11px] font-bold text-gray-800"
              dir="auto" />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')}
                className="absolute end-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Active Filters Bar */}
        {(searchQuery || dateFilter || typeFilter !== 'all') && (
          <div className="flex items-center flex-wrap gap-1.5 mt-2 pt-2 border-t border-gray-100">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{t('actions.filter') || 'Filters'}:</span>
            {searchQuery && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md text-[10px] font-medium border border-blue-100">
                "{searchQuery}"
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
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border ${
                typeFilter === 'rent' ? 'bg-blue-50 text-blue-700 border-blue-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'
              }`}>
                {typeFilter === 'rent' ? `🏠 ${t('archive.filterRent')}` : `🏷️ ${t('archive.filterSold')}`}
                <button onClick={() => setTypeFilter('all')} className="hover:opacity-70"><X className="w-3 h-3" /></button>
              </span>
            )}
            <button onClick={() => { setSearchQuery(''); setDateFilter(''); setTypeFilter('all') }}
              className="text-[10px] text-red-500 hover:text-red-700 font-bold uppercase ps-2">
              {t('actions.clear') || 'Clear'}
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      {contracts.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl">
            <ScrollText size={28} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{t('contracts.noContracts') || 'No Contracts Yet'}</h3>
          <p className="text-sm text-gray-500">{t('projects.contractsHint') || 'Contracts appear here after creating them from a listing.'}</p>
        </div>
      ) : filteredContracts.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl">
            <Search size={28} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{t('actions.noResults') || 'No Results'}</h3>
        </div>
      ) : (
        <>
          {/* Table View */}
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
                        <div className="flex items-center gap-1"><User className="w-3 h-3" /> {t('contracts.buyer') || 'Buyer'}</div>
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        <div className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {t('contracts.date') || 'Date'}</div>
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        <div className="flex items-center gap-1"><DollarSign className="w-3 h-3" /> {t('contracts.salePrice') || 'Price'}</div>
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('contracts.steps') || 'Status'}</th>
                      <th className="px-4 py-3 text-end text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('actions.view') || 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {paginatedContracts.map((contract, index) => {
                      const isRent = contract.type === 'rent' || contract.contract_type === 'rent'
                      const hasFinance = !!(contract.financeContract || contract.finance_contract)
                      const isCompleted = hasFinance || contract.status === 'finished'

                      return (
                        <tr key={contract.id} className={`transition-colors ${index % 2 === 0 ? 'bg-white hover:bg-blue-50/50' : 'bg-gray-50/30 hover:bg-blue-50/50'}`}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-sm font-medium bg-blue-100 text-blue-700">
                                #{contract.contractNumber || contract.contract_number || contract.id}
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
                            <span className="text-sm text-gray-700">{contract.buyerName || contract.buyer_name || '-'}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-gray-400" />
                              <span className="text-sm text-gray-600">{formatDate(contract.contractDate || contract.contract_date)}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-sm font-bold text-primary">${Number(contract.salePrice || contract.sale_price || 0).toLocaleString()}</span>
                          </td>
                          <td className="px-4 py-3 text-center">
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
                              {onViewContract && (
                                <button onClick={() => onViewContract(contract)}
                                  className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors">
                                  <Eye className="w-4 h-4" />
                                </button>
                              )}
                              {!isRent && !isCompleted && !!user && onOpenFinanceModal && (
                                <button onClick={() => onOpenFinanceModal(contract)}
                                  className="p-2 text-amber-600 hover:bg-amber-100 rounded-lg transition-colors">
                                  <Plus className="w-4 h-4" />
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
                {t('actions.showing') || 'Showing'} {paginatedContracts.length} / {filteredContracts.length}
              </div>
            </div>
          )}

          {/* Cards View */}
          {viewMode === 'cards' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedContracts.map(contract => {
                const isRent = contract.type === 'rent' || contract.contract_type === 'rent'
                const hasFinance = !!(contract.financeContract || contract.finance_contract)
                const isCompleted = hasFinance || contract.status === 'finished'
                const buyerName = contract.buyerName || contract.buyer_name || ''
                const sellerName = contract.sellerName || contract.seller_name || ''
                const price = contract.salePrice || contract.sale_price || 0

                return (
                  <div key={contract.id} className="rounded-2xl shadow-sm border bg-white border-gray-200 hover:shadow-lg overflow-hidden transition-all">
                    {/* Card Header */}
                    <div className={`px-4 py-3 text-white flex items-center justify-between bg-gradient-to-r ${
                      isRent ? 'from-blue-500 to-blue-700' : 'from-emerald-500 to-teal-600'
                    }`}>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">#{contract.contractNumber || contract.contract_number || contract.id}</span>
                        {isRent
                          ? <span className="text-[10px] bg-white/25 px-2 py-0.5 rounded-full font-bold uppercase">🏠 {t('clients.rentLabel') || 'Rent'}</span>
                          : <span className="text-[10px] bg-white/25 px-2 py-0.5 rounded-full font-bold uppercase">🏷️ {t('clients.soldLabel') || 'Sale'}</span>
                        }
                      </div>
                      <span className="text-xs bg-white/20 px-2 py-1 rounded-full">{formatDate(contract.contractDate || contract.contract_date)}</span>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 space-y-3">
                      {/* Seller */}
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                          {(sellerName || 'U')[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">{t('contracts.seller') || 'Seller'}</div>
                          <div className="font-semibold text-gray-900">{sellerName || '-'}</div>
                        </div>
                      </div>

                      {/* Buyer */}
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

                      {/* Price */}
                      {Number(price) > 0 && (
                        <div className="bg-gray-50 rounded-lg px-3 py-2 flex items-center justify-between">
                          <span className="text-xs text-gray-500">{t('contracts.salePrice') || 'Price'}</span>
                          <span className="font-black text-primary">${Number(price).toLocaleString()}</span>
                        </div>
                      )}

                      {/* Step Status */}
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

                    {/* Card Actions */}
                    <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
                      {onViewContract && (
                        <button onClick={() => onViewContract(contract)}
                          className="px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1">
                          <Eye className="w-4 h-4" /> {t('actions.view') || 'View'}
                        </button>
                      )}
                      {!isRent && !isCompleted && !!user && onOpenFinanceModal && (
                        <button onClick={() => onOpenFinanceModal(contract)}
                          className="px-3 py-1.5 text-sm text-amber-600 hover:bg-amber-100 rounded-lg transition-colors flex items-center gap-1">
                          <Plus className="w-4 h-4" /> {t('contracts.finish') || 'Step 2'}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Pagination */}
          {filteredContracts.length > itemsPerPage && (
            <div className="mt-4">
              <Pagination
                currentPage={currentPage}
                totalItems={filteredContracts.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </>
      )}

      {/* Contract Details Modal */}
      {selectedContract && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100001] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-4 text-white flex items-center justify-between sticky top-0">
              <div>
                <h3 className="text-lg font-bold">{t('contracts.details') || 'Contract Details'}</h3>
                <p className="text-sm text-blue-100">#{selectedContract.contractNumber || selectedContract.contract_number || selectedContract.id}</p>
              </div>
              <button onClick={() => setSelectedContract(null)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              {/* Parties */}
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
                  <p className="font-medium">{selectedContract.buyerName || selectedContract.buyer_name || '-'}</p>
                  <p className="font-medium font-mono text-sm text-gray-600 mt-1">{selectedContract.buyerPhone || selectedContract.buyer_phone || '-'}</p>
                </div>
              </div>
              {/* Info */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                  <Calendar className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                  <span className="text-xs text-gray-500 block">{t('contracts.date') || 'Date'}</span>
                  <p className="font-semibold text-gray-900 text-sm">{formatDate(selectedContract.contractDate || selectedContract.contract_date)}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                  <DollarSign className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
                  <span className="text-xs text-gray-500 block">{t('contracts.salePrice') || 'Price'}</span>
                  <p className="font-semibold text-primary text-sm">${Number(selectedContract.salePrice || selectedContract.sale_price || 0).toLocaleString()}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-center">
                  <Building2 className="w-5 h-5 text-blue-500 mx-auto mb-1" />
                  <span className="text-xs text-gray-500 block">{t('property.type') || 'Type'}</span>
                  <p className="font-semibold text-gray-900 text-sm">{selectedContract.propertyType || selectedContract.type || '-'}</p>
                </div>
              </div>
              {selectedContract.notes && (
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">{t('contracts.notes') || 'Notes'}</h4>
                  <p className="text-gray-600 text-sm whitespace-pre-wrap">{selectedContract.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
