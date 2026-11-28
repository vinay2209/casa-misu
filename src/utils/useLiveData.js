import { useCallback, useEffect, useState } from 'react'
import { fetchJsonWithRetry } from './fetchWithRetry'

// Drives the loading / error+retry / success lifecycle for a fetch that
// backs real storefront data (menu, product, settings). Used instead of a
// bare fetch-and-forget so a failed request is never mistaken for "there's
// no data" and quietly replaced with something fake.
export function useLiveData(url, options) {
  const [state, setState] = useState({ status: 'loading', data: null })

  const load = useCallback(() => {
    setState({ status: 'loading', data: null })
    fetchJsonWithRetry(url, options)
      .then((data) => setState({ status: 'success', data }))
      .catch((err) => {
        console.error(err)
        setState({ status: 'error', data: null })
      })
    // `options` is always a stable literal at each call site (e.g. { cache: 'no-store' }),
    // so keying only on `url` avoids re-fetching every render without losing correctness.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url])

  useEffect(() => {
    load()
  }, [load])

  return { status: state.status, data: state.data, retry: load }
}
