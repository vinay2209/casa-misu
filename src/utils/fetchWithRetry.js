// Render's free tier spins the backend down after idle periods; the very
// first request to wake it can fail outright (connection reset/refused)
// instead of just being slow. Without a retry, that one failed request
// permanently stuck the page on whatever hardcoded/empty fallback state it
// started with — looking exactly like "stale data" to a first-time visitor,
// while a manual refresh succeeded because the backend was already awake by
// then. Retrying a couple of times with a short delay absorbs that cold
// start so the real data loads on the first visit too.
export async function fetchJsonWithRetry(url, options = {}, retries = 2, delayMs = 1500) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, options)
      if (!res.ok) throw new Error(`Request failed (${res.status})`)
      return await res.json()
    } catch (err) {
      if (attempt === retries) throw err
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
  }
}
