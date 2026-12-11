import { useSyncExternalStore } from 'react'

const query = '(prefers-reduced-motion: reduce)'

const subscribe = (notify: () => void) => {
  const media = matchMedia(query)
  media.addEventListener('change', notify)
  return () => media.removeEventListener('change', notify)
}

/** True when the visitor has asked for less motion. */
export const useCalm = (): boolean =>
  useSyncExternalStore(subscribe, () => matchMedia(query).matches)
