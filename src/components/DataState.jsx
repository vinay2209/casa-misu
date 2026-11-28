const NAVY = '#1B2E70'
const RUST = '#8B3A2A'

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div style={styles.wrap}>
      <p style={styles.loadingText}>{label}</p>
    </div>
  )
}

export function ErrorState({ message = "We couldn't load this right now. Please try again.", onRetry }) {
  return (
    <div style={styles.wrap}>
      <p style={styles.errorText}>{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} style={styles.retryBtn}>
          Try Again
        </button>
      )}
    </div>
  )
}

const styles = {
  wrap: {
    textAlign: 'center',
    padding: '48px 20px',
    fontFamily: 'Georgia, serif',
  },
  loadingText: {
    color: NAVY,
    fontSize: 15,
    margin: 0,
  },
  errorText: {
    color: RUST,
    fontWeight: 600,
    fontSize: 15,
    margin: '0 0 16px',
  },
  retryBtn: {
    background: NAVY,
    color: '#fff',
    border: 'none',
    borderRadius: 999,
    padding: '10px 28px',
    fontFamily: 'Georgia, serif',
    fontSize: 13,
    fontWeight: 600,
    letterSpacing: '0.04em',
    cursor: 'pointer',
  },
}
