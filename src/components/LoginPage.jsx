import React, { useState } from 'react'
import { signInWithGoogle } from '../lib/supabase'

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleGoogleLogin = async () => {
    setLoading(true)
    setError(null)
    const { error } = await signInWithGoogle()
    if (error) { setError(error.message); setLoading(false) }
  }

  return (
    <div style={styles.wrap}>
      {/* Background grid */}
      <div style={styles.grid} />

      <div style={styles.card}>
        {/* Logo */}
        <div style={styles.logoWrap}>
          <div style={styles.logoMark}>
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <polygon points="16,2 30,10 30,22 16,30 2,22 2,10" stroke="#b8976a" strokeWidth="1" fill="none" opacity="0.6"/>
              <polygon points="16,7 25,12 25,20 16,25 7,20 7,12" stroke="#b8976a" strokeWidth="0.5" fill="none" opacity="0.3"/>
              <line x1="16" y1="2" x2="16" y2="30" stroke="#b8976a" strokeWidth="0.5" opacity="0.2"/>
              <line x1="2" y1="16" x2="30" y2="16" stroke="#b8976a" strokeWidth="0.5" opacity="0.2"/>
            </svg>
          </div>
          <div>
            <div style={styles.logo}>SPARTANS</div>
            <div style={styles.logoSub}>Trade Journal · Hyperliquid</div>
          </div>
        </div>

        <div style={styles.divider} />

        <div style={styles.tagline}>
          Disciplined self-analysis.<br/>
          <span style={{ color: 'var(--text-3)' }}>Log, review, and compound.</span>
        </div>

        {error && (
          <div style={styles.errorBox}>{error}</div>
        )}

        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          style={{ ...styles.googleBtn, opacity: loading ? 0.6 : 1 }}
        >
          {loading ? (
            <span style={styles.spinner} />
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
          )}
          {loading ? 'Connecting...' : 'Continue with Google'}
        </button>

        <div style={styles.footer}>
          Private · Single-user or team · Your data stays yours
        </div>
      </div>
    </div>
  )
}

const styles = {
  wrap: {
    height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'var(--bg)', position: 'relative', overflow: 'hidden'
  },
  grid: {
    position: 'absolute', inset: 0,
    backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
    backgroundSize: '48px 48px',
    opacity: 0.4, pointerEvents: 'none'
  },
  card: {
    background: 'var(--surface)', border: '1px solid var(--border2)',
    padding: '40px', width: '360px', display: 'flex', flexDirection: 'column',
    gap: '20px', position: 'relative', zIndex: 1,
    animation: 'fadeUp 0.3s ease'
  },
  logoWrap: { display: 'flex', alignItems: 'center', gap: '14px' },
  logoMark: { flexShrink: 0 },
  logo: {
    fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800,
    letterSpacing: '0.18em', color: 'var(--bronze)', textTransform: 'uppercase'
  },
  logoSub: { fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.1em', marginTop: '2px' },
  divider: { height: '1px', background: 'var(--border)' },
  tagline: {
    fontSize: '13px', color: 'var(--text)', lineHeight: 1.6,
    fontFamily: 'var(--font-display)', fontWeight: 500
  },
  errorBox: {
    background: 'var(--red-dim)', border: '1px solid var(--red)',
    color: 'var(--red)', padding: '10px 12px', fontSize: '11px'
  },
  googleBtn: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
    background: 'var(--surface2)', border: '1px solid var(--border2)',
    color: 'var(--text)', padding: '12px 16px', cursor: 'pointer',
    fontSize: '12px', letterSpacing: '0.06em', transition: 'border-color 0.15s',
    width: '100%'
  },
  spinner: {
    display: 'inline-block', width: '14px', height: '14px',
    border: '1px solid var(--border2)', borderTopColor: 'var(--bronze)',
    borderRadius: '50%', animation: 'spin 0.7s linear infinite'
  },
  footer: {
    fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.08em',
    textAlign: 'center', lineHeight: 1.6
  }
}
