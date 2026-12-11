import { useSyncExternalStore } from 'react'

const query = '(prefers-reduced-motion: reduce)'

const subscribe = (notify: () => void) => {
  const media = matchMedia(query)
  media.addEventListener('change', notify)
  return () => media.removeEventListener('change', notify)
}

let webgl: boolean | undefined
const hasWebgl = () => {
  if (webgl === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2')
    webgl = gl !== null
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return webgl
}

/** True when animated graphics should stay off: by choice, or because they cannot run. */
export const useCalm = (): boolean =>
  useSyncExternalStore(subscribe, () => matchMedia(query).matches || !hasWebgl())
