import { useEffect, useRef, useState } from 'react'

const STEP = 40

/**
 * Keeps long lists quick: draws the first items, and more as the end of them is scrolled near.
 * Show `limit` items with `end` after them. The list starts from the top again when `key` changes.
 */
export function useGrowingList(total: number, key = '') {
  const [limit, setLimit] = useState(STEP)
  const [shownKey, setShownKey] = useState(key)
  if (key !== shownKey) {
    setShownKey(key)
    setLimit(STEP)
  }
  const end = limit < total && (
    // A new end each time, so that it's noticed again if it's still near.
    <ListEnd key={`${key} ${limit}`} onNear={() => setLimit(limit * 2)} />
  )
  return { limit, end }
}

function ListEnd({ onNear }: { onNear: () => void }) {
  const element = useRef<HTMLDivElement>(null)
  const latest = useRef(onNear)
  useEffect(() => {
    latest.current = onNear
  })
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) latest.current()
      },
      // However far above the view the end is, as when a short column ends beside a long one.
      { rootMargin: '1000000px 0px 1200px' },
    )
    observer.observe(element.current!)
    return () => observer.disconnect()
  }, [])
  return <div ref={element} aria-hidden />
}
