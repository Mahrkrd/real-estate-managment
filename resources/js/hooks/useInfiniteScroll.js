import { useEffect, useRef, useCallback, useState } from 'react'

/**
 * Instagram-style infinite scroll hook.
 *
 * @param {Object}   options
 * @param {Function} options.fetchMore  – async fn called with (nextPage). Must return { data: [], hasMore: boolean }
 * @param {boolean}  options.hasMore    – whether more pages exist
 * @param {boolean}  options.isLoading  – whether a fetch is currently running
 * @param {number}   [options.threshold=300] – px from bottom to trigger
 * @param {any}      [options.scrollContainer] – ref to a scrollable container (defaults to window)
 *
 * @returns {{ sentinelRef: React.RefObject }}
 */
export default function useInfiniteScroll({
  fetchMore,
  hasMore,
  isLoading,
  threshold = 300,
  enabled = true,
}) {
  const sentinelRef = useRef(null)

  useEffect(() => {
    if (!enabled || !hasMore || isLoading) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoading) {
          fetchMore()
        }
      },
      { rootMargin: `${threshold}px` }
    )

    const el = sentinelRef.current
    if (el) observer.observe(el)

    return () => {
      if (el) observer.unobserve(el)
    }
  }, [fetchMore, hasMore, isLoading, threshold, enabled])

  return { sentinelRef }
}

/**
 * Full infinite-scroll state manager for pages that load data from a paginated API.
 *
 * @param {Function} fetchFn  – async (params) => { data: [], total, lastPage, currentPage }
 * @param {Object}   baseParams – base query params (filters, search, etc.)
 * @param {number}   [perPage=12]
 */
export function useInfiniteList({ fetchFn, baseParams = {}, perPage = 12, enabled = true }) {
  const [items, setItems] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [initialLoading, setInitialLoading] = useState(true)

  // Track the serialized params to detect changes
  const paramsKey = JSON.stringify(baseParams)
  const prevParamsKey = useRef(paramsKey)
  const isMounted = useRef(true)

  useEffect(() => {
    isMounted.current = true
    return () => { isMounted.current = false }
  }, [])

  // Reset when params change (search, filters, etc.)
  useEffect(() => {
    if (prevParamsKey.current !== paramsKey) {
      prevParamsKey.current = paramsKey
      setItems([])
      setPage(1)
      setHasMore(true)
      setTotal(0)
      setInitialLoading(true)
    }
  }, [paramsKey])

  const loadPage = useCallback(async (pageNum) => {
    if (isLoading) return
    setIsLoading(true)
    try {
      const params = { ...baseParams, page: pageNum, per_page: perPage }
      const result = await fetchFn(params)
      if (!isMounted.current) return

      const newData = result.data || []
      const totalCount = result.total || 0
      const lastPage = result.lastPage || result.last_page || Math.ceil(totalCount / perPage)

      setItems(prev => pageNum === 1 ? newData : [...prev, ...newData])
      setTotal(totalCount)
      setHasMore(pageNum < lastPage && newData.length > 0)
      setPage(pageNum)
      setInitialLoading(false)
    } catch (err) {
      console.error('Infinite scroll fetch error:', err)
      if (isMounted.current) setInitialLoading(false)
    } finally {
      if (isMounted.current) setIsLoading(false)
    }
  }, [fetchFn, baseParams, perPage, isLoading])

  // Load first page on mount or param change
  useEffect(() => {
    if (!enabled) return
    loadPage(1)
  }, [paramsKey, enabled]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchMore = useCallback(() => {
    if (!isLoading && hasMore) {
      loadPage(page + 1)
    }
  }, [isLoading, hasMore, page, loadPage])

  const { sentinelRef } = useInfiniteScroll({
    fetchMore,
    hasMore,
    isLoading,
    enabled,
  })

  // Allow manual refresh (e.g., after add/delete)
  const refresh = useCallback(() => {
    setItems([])
    setPage(1)
    setHasMore(true)
    setTotal(0)
    setInitialLoading(true)
    // loadPage(1) will be called by the paramsKey effect if params differ,
    // or we need to trigger manually
    setTimeout(() => loadPage(1), 0)
  }, [loadPage])

  return {
    items,
    setItems,
    isLoading,
    initialLoading,
    hasMore,
    total,
    sentinelRef,
    refresh,
    fetchMore,
    page,
  }
}
