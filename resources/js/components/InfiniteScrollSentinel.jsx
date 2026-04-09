import { Loader2 } from 'lucide-react'
import { useLanguageStore } from '../lib/data'

/**
 * Sentinel element placed at the bottom of an infinite-scroll list.
 * When it scrolls into view, the parent's IntersectionObserver fires fetchMore().
 *
 * Props:
 *   sentinelRef – ref from useInfiniteScroll
 *   isLoading   – show spinner while fetching
 *   hasMore     – still more pages to load
 *   total       – total items count (optional, for "showing X of Y")
 *   loadedCount – items currently loaded (optional)
 */
export default function InfiniteScrollSentinel({ sentinelRef, isLoading, hasMore, total, loadedCount }) {
  const { t } = useLanguageStore()

  return (
    <div ref={sentinelRef} className="w-full flex flex-col items-center justify-center py-6 gap-2">
      {isLoading && (
        <div className="flex items-center gap-2 text-gray-400">
          <Loader2 size={20} className="animate-spin" />
          <span className="text-sm">{t('pagination.loading') || 'Loading...'}</span>
        </div>
      )}
      {!hasMore && !isLoading && loadedCount > 0 && (
        <p className="text-xs text-gray-400">
          {total
            ? `${t('actions.showing') || 'Showing'} ${loadedCount} ${t('pagination.of') || 'of'} ${total}`
            : (t('pagination.noMore') || 'All items loaded')}
        </p>
      )}
    </div>
  )
}
