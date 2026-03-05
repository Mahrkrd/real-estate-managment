import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLanguageStore } from '../lib/data'

export default function Pagination({ currentPage, totalItems, itemsPerPage, onPageChange }) {
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const { t } = useLanguageStore()

  if (totalItems === 0) return null

  const maxVisible = 7
  let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2))
  let endPage = Math.min(totalPages, startPage + maxVisible - 1)

  if (endPage - startPage < maxVisible - 1) {
    startPage = Math.max(1, endPage - maxVisible + 1)
  }

  const pages = []
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i)
  }

  const btn = (child, onClick, disabled = false, active = false, key) => (
    <button
      key={key}
      onClick={onClick}
      disabled={disabled}
      className={`
        min-w-[36px] h-9 px-3 flex items-center justify-center rounded-full text-sm font-medium
        transition-all duration-150 select-none
        ${active
          ? 'bg-primary text-white shadow-md shadow-primary/30 scale-105'
          : disabled
            ? 'text-gray-300 cursor-not-allowed'
            : 'text-gray-600 hover:bg-gray-100 hover:text-primary cursor-pointer'
        }
      `}
    >
      {child}
    </button>
  )

  return (
    <div className="flex flex-col items-center gap-1 py-4 w-full select-none">
      {/* Results label - ALWAYS show if there are items */}
      <p className="text-xs text-gray-400 mb-1">
        {t('actions.showing')}{' '}
        <span className="font-semibold text-gray-600">
          {Math.min((currentPage - 1) * itemsPerPage + 1, totalItems)}–{Math.min(currentPage * itemsPerPage, totalItems)}
        </span>{' '}
        {t('pagination.of')} {totalItems}
      </p>

      {/* Page buttons row - ONLY show if multiple pages */}
      {totalPages > 1 && (
        <div className="flex items-center gap-0.5 flex-wrap justify-center">

          {/* Previous */}
          {btn(
            <ChevronLeft size={16} />,
            () => onPageChange(currentPage - 1),
            currentPage === 1,
            false,
            'prev'
          )}

          {/* First page + ellipsis */}
          {startPage > 1 && (
            <>
              {btn('1', () => onPageChange(1), false, false, 'first')}
              {startPage > 2 && (
                <span key="dots-start" className="w-8 text-center text-gray-400 text-sm">…</span>
              )}
            </>
          )}

          {/* Middle pages */}
          {pages.map(page =>
            btn(
              String(page),
              () => onPageChange(page),
              false,
              page === currentPage,
              page
            )
          )}

          {/* Last page + ellipsis */}
          {endPage < totalPages && (
            <>
              {endPage < totalPages - 1 && (
                <span key="dots-end" className="w-8 text-center text-gray-400 text-sm">…</span>
              )}
              {btn(String(totalPages), () => onPageChange(totalPages), false, false, 'last')}
            </>
          )}

          {/* Next */}
          {btn(
            <ChevronRight size={16} />,
            () => onPageChange(currentPage + 1),
            currentPage === totalPages,
            false,
            'next'
          )}
        </div>
      )}
    </div>
  )
}
