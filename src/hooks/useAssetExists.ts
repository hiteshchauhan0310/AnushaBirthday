import { useEffect, useState } from 'react'

/** True once a HEAD request shows the file really exists (dev servers answer 200 + HTML for missing files). */
export function useAssetExists(src: string) {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    let alive = true
    fetch(src, { method: 'HEAD' })
      .then(r => {
        const type = r.headers.get('content-type') ?? ''
        if (alive) setOk(r.ok && !type.includes('html'))
      })
      .catch(() => alive && setOk(false))
    return () => { alive = false }
  }, [src])
  return ok
}
