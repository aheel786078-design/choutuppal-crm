'use client'

import { useEffect, useState } from 'react'

/**
 * Debounces a rapidly changing value (e.g. search box input) by `delayMs`
 * to prevent redundant filtering, re-renders, or API requests per keystroke.
 */
export function useDebounce<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState<T>(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
