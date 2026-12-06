import { useEffect, useRef } from 'react'

/**
 * An invisible marker under a list that calls onVisible when it comes within
 * a screen's height or so of the viewport, so the next page is usually there
 * before the reader reaches the end. Render it only while more can load, and
 * a new one (a new key) for each page: a new one checks straight away, so a
 * screen the last page did not fill loads the next page too.
 */
function LoadMoreTrigger({ onVisible }: { onVisible: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const callback = useRef(onVisible)
  useEffect(() => {
    callback.current = onVisible
  })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) callback.current()
      },
      { rootMargin: '0px 0px 800px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return <div ref={ref} aria-hidden="true" className="h-px" />
}

export default LoadMoreTrigger
