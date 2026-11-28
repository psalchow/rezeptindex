import { useCallback, useEffect, useRef } from 'react'

/** Returns a ref callback for a sentinel element; calls onHit when it nears the viewport. */
export function useInfiniteScroll(onHit: () => void, enabled: boolean) {
  const hit = useRef(onHit)
  useEffect(() => { hit.current = onHit })
  const observer = useRef<IntersectionObserver | null>(null)

  return useCallback(
    (node: HTMLElement | null) => {
      observer.current?.disconnect()
      observer.current = null
      if (!node || !enabled) return
      observer.current = new IntersectionObserver(
        (entries) => { if (entries.some((e) => e.isIntersecting)) hit.current() },
        { rootMargin: '400px' },
      )
      observer.current.observe(node)
    },
    [enabled],
  )
}
