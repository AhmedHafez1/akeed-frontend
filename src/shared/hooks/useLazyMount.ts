import { useEffect, useState } from 'react'

/**
 * True from the first time `active` is true. A dialog or panel loaded on
 * demand mounts when it first opens and then stays mounted, so it keeps its
 * closing transition and opens at once the next time.
 */
export function useLazyMount(active: boolean): boolean {
  const [mounted, setMounted] = useState(active)
  if (active && !mounted) setMounted(true)
  return mounted || active
}

type IdleWindow = Window & {
  requestIdleCallback?: (callback: () => void) => number
  cancelIdleCallback?: (handle: number) => void
}

/**
 * Runs `load` once the browser is idle after the component mounts: used to
 * fetch the code of parts the page shows later (another tab, a dialog), so
 * opening them does not wait for the network.
 */
export function useIdlePreload(load: () => unknown, enabled = true) {
  useEffect(() => {
    if (!enabled) return
    const win = window as IdleWindow
    const run = () => {
      void Promise.resolve()
        .then(load)
        .catch(() => undefined)
    }
    if (win.requestIdleCallback) {
      const handle = win.requestIdleCallback(run)
      return () => win.cancelIdleCallback?.(handle)
    }
    const timer = window.setTimeout(run, 1500)
    return () => window.clearTimeout(timer)
  }, [load, enabled])
}
