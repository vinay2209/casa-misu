// Render's free tier spins the backend down after idle periods; the very
// first request to wake it can fail outright (connection reset/refused)
// instead of just being slow. Without a retry, that one failed request
// permanently stuck the page on whatever hardcoded/empty fallback state it
// started with — looking exactly like "stale data" to a first-time visitor,
// while a manual refresh succeeded because the backend was already awake by
// then. Retrying with backoff absorbs that cold start so the real data
// loads on the first visit too.
//
// Only network failures and 5xx responses are retried (those are the
// transient ones a cold start or a blip actually produces). A 4xx means the
// request itself is wrong — retrying it would just get the same answer
// every time, so it's thrown immediately instead.
export async function fetchJsonWithRetry(url, options = {}, retries = 3, baseDelayMs = 1000) {
  for (let attempt = 0; ; attempt++) {
    let res
    try {
      res = await fetch(url, options)
    } catch (networkErr) {
      if (attempt >= retries) throw networkErr
      await wait(baseDelayMs * 2 ** attempt)
      continue
    }

    if (res.ok) return await res.json()

    if (res.status < 500 || attempt >= retries) {
      const err = new Error(`Request failed (${res.status})`)
      err.status = res.status
      throw err
    }
    await wait(baseDelayMs * 2 ** attempt)
  }
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
