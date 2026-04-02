import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLanguageStore } from '../lib/data'

export default function Pagination({ currentPage, totalItems, itemsPerPage, onPageChange }) {
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const { t } = useLanguageStore()

  if (totalItems === 0 || totalPages <= 1) return null

  // Build page numbers with ellipsis
  const getPageNumbers = () => {
    const pages = []
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i)
    } else {
      pages.push(1)
      if (currentPage > 3) pages.push('...')
      const start = Math.max(2, currentPage - 1)
      const end = Math.min(totalPages - 1, currentPage + 1)
      for (let i = start; i <= end; i++) pages.push(i)
      if (currentPage < totalPages - 2) pages.push('...')
      pages.push(totalPages)
    }
    return pages
  }

  const pageNumbers = getPageNumbers()
  const from = Math.min((currentPage - 1) * itemsPerPage + 1, totalItems)
  const to = Math.min(currentPage * itemsPerPage, totalItems)

  return (
    <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-2 py-3 select-none">
      {/* Results count */}
      <p className="text-xs text-gray-400 order-2 sm:order-1">
        {t('actions.showing')}{' '}
        <span className="font-semibold text-gray-600">{from}–{to}</span>{' '}
        {t('pagination.of')} <span className="font-semibold text-gray-600">{totalItems}</span>
      </p>

      {/* Navigation */}
      <div className="flex items-center gap-1 order-1 sm:order-2">
        {/* Previous */}
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className={`h-8 w-8 flex items-center justify-center rounded-lg transition-all duration-150 ${
            currentPage === 1
              ? 'text-gray-300 cursor-not-allowed'
              : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer'
          }`}
        >
          <ChevronLeft size={16} />
        </button>

        {/* Page numbers */}
        {pageNumbers.map((page, idx) =>
          page === '...' ? (
            <span key={`dots-${idx}`} className="h-8 w-8 flex items-center justify-center text-gray-400 text-xs">
              •••
            </span>
          ) : (
            <button
              key={page}
              onClick={() => onPageChange(page)}
              className={`h-8 min-w-[2rem] px-2 flex items-center justify-center rounded-lg text-xs font-bold transition-all duration-150 ${
                page === currentPage
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 cursor-pointer'
              }`}
            >
              {page}
            </button>
          )
        )}

        {/* Next */}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className={`h-8 w-8 flex items-center justify-center rounded-lg transition-all duration-150 ${
            currentPage === totalPages
              ? 'text-gray-300 cursor-not-allowed'
              : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer'
          }`}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}
