import { useCallback, useRef, type Ref } from 'react'

/** Combines several refs (object or callback) into one stable callback ref. */
export function useMergedRef<T>(...refs: (Ref<T> | undefined)[]): (el: T | null) => void {
  // Read the refs at call time so the returned callback can stay stable.
  const latest = useRef(refs)
  latest.current = refs
  return useCallback((el: T | null) => {
    for (const ref of latest.current) {
      if (typeof ref === 'function') ref(el)
      else if (ref) (ref as { current: T | null }).current = el
    }
  }, [])
}
