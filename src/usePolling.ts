import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'

// Fetches immediately, then every intervalMs. Skips a tick while a request is in flight, keeps the last data on error.
// `reload` restarts the cycle with an immediate fetch (used after a mutation).
export function usePolling<T>(path: string, intervalMs: number) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState(false)
  const [round, setRound] = useState(0)
  // Drop data from a previous path (not on reload) so a new exam never shows stale rows.
  const shown = useRef(path)
  if (shown.current !== path) {
    shown.current = path
    setData(undefined)
    setError(false)
  }
  useEffect(() => {
    let alive = true
    let busy = false
    const tick = async () => {
      if (busy) return
      busy = true
      try {
        const d = await api.get<T>(path)
        if (alive) {
          setData(d)
          setError(false)
        }
      } catch {
        if (alive) setError(true)
      } finally {
        busy = false
      }
    }
    void tick()
    const id = setInterval(tick, intervalMs)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [path, intervalMs, round])
  const reload = useCallback(() => setRound((n) => n + 1), [])
  return { data, error, reload }
}
