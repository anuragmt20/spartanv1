import React, { useState, useEffect, useRef } from 'react'

const DEFAULT_ASSETS = [
  'BTC', 'ETH', 'SOL', 'ARB', 'OP', 'AVAX', 'BNB', 'MATIC',
  'DOGE', 'LINK', 'UNI', 'AAVE', 'APT', 'SUI', 'INJ'
]

const STORAGE_KEY = 'spartans_assets'

const loadAssets = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {}
  return DEFAULT_ASSETS
}

const saveAssets = (list) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)) } catch {}
}

export default function AssetSelector({ value, onChange }) {
  const [assets, setAssets] = useState(loadAssets)
  const [managing, setManaging] = useState(false)
  const [newTicker, setNewTicker] = useState('')
  const [addError, setAddError] = useState('')
  const inputRef = useRef(null)

  // Sync selected value if removed from list
  useEffect(() => {
    if (!assets.includes(value) && assets.length > 0) {
      onChange(assets[0])
    }
  }, [assets, value, onChange])

  useEffect(() => {
    if (managing && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 80)
    }
  }, [managing])

  const updateAssets = (next) => {
    setAssets(next)
    saveAssets(next)
  }

  const addTicker = () => {
    const ticker = newTicker.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (!ticker) { setAddError('Enter a ticker'); return }
    if (ticker.length > 10) { setAddError('Max 10 characters'); return }
    if (assets.includes(ticker)) { setAddError(`${ticker} already in list`); return }
    const next = [...assets, ticker]
    updateAssets(next)
    onChange(ticker)
    setNewTicker('')
    setAddError('')
  }

  const removeTicker = (ticker) => {
    if (assets.length <= 1) return
    const next = assets.filter(a => a !== ticker)
    updateAssets(next)
    if (value === ticker) onChange(next[0])
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addTicker() }
    if (e.key === 'Escape') { setManaging(false); setNewTicker(''); setAddError('') }
  }

  const resetToDefault = () => {
    updateAssets(DEFAULT_ASSETS)
    onChange(DEFAULT_ASSETS[0])
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>

      {/* Main select */}
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{
          background: 'var(--surface2)', border: '1px solid var(--border)',
          borderBottom: managing ? '1px solid var(--border)' : '1px solid var(--border)',
          color: 'var(--text)', fontFamily: 'var(--font-mono)', fontSize: 12,
          padding: '8px 28px 8px 10px', outline: 'none',
          width: '100%', WebkitAppearance: 'none', appearance: 'none',
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%235c5b58'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
          cursor: 'pointer'
        }}
      >
        {assets.map(a => <option key={a} value={a}>{a}</option>)}
      </select>

      {/* Manage button */}
      <button
        type="button"
        onClick={() => { setManaging(m => !m); setNewTicker(''); setAddError('') }}
        style={{
          background: managing ? 'var(--surface3)' : 'none',
          border: '1px solid var(--border)',
          borderTop: 'none',
          color: managing ? 'var(--bronze)' : 'var(--text-3)',
          fontFamily: 'var(--font-mono)', fontSize: 8,
          letterSpacing: '0.12em', textTransform: 'uppercase',
          padding: '5px 10px', cursor: 'pointer',
          width: '100%', textAlign: 'left',
          display: 'flex', alignItems: 'center', gap: 6,
          transition: 'all 0.15s'
        }}
      >
        <span style={{ fontSize: 10 }}>{managing ? '−' : '+'}</span>
        {managing ? 'Done' : `Manage assets · ${assets.length} tickers`}
      </button>

      {/* Manage panel */}
      {managing && (
        <div style={{
          border: '1px solid var(--border)', borderTop: 'none',
          background: 'var(--surface2)',
          animation: 'fadeUp 0.15s ease'
        }}>
          {/* Add new */}
          <div style={{ padding: '10px 10px 8px', borderBottom: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                ref={inputRef}
                value={newTicker}
                onChange={e => { setNewTicker(e.target.value.toUpperCase()); setAddError('') }}
                onKeyDown={handleKeyDown}
                placeholder="e.g. HYPE"
                maxLength={10}
                style={{
                  flex: 1, background: 'var(--surface3)',
                  border: `1px solid ${addError ? 'var(--red)' : 'var(--border2)'}`,
                  color: 'var(--text)', fontFamily: 'var(--font-mono)',
                  fontSize: 11, padding: '6px 8px', outline: 'none',
                  textTransform: 'uppercase', letterSpacing: '0.04em'
                }}
              />
              <button
                type="button"
                onClick={addTicker}
                style={{
                  background: 'var(--bronze)', color: '#0d0d0e', border: 'none',
                  fontFamily: 'var(--font-mono)', fontSize: 9,
                  letterSpacing: '0.12em', textTransform: 'uppercase',
                  padding: '6px 12px', cursor: 'pointer', flexShrink: 0
                }}
              >
                Add
              </button>
            </div>
            {addError && (
              <div style={{ fontSize: 9, color: 'var(--red)', marginTop: 4, letterSpacing: '0.04em' }}>
                {addError}
              </div>
            )}
            <div style={{ fontSize: 8, color: 'var(--text-3)', marginTop: 5, letterSpacing: '0.06em' }}>
              Press Enter to add · Esc to close
            </div>
          </div>

          {/* Asset list */}
          <div style={{ maxHeight: 160, overflowY: 'auto', padding: '6px 0' }}>
            {assets.map(a => (
              <div key={a} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '5px 10px',
                background: a === value ? 'var(--bronze-faint)' : 'transparent',
                transition: 'background 0.1s'
              }}
                onMouseEnter={e => { if (a !== value) e.currentTarget.style.background = 'var(--surface3)' }}
                onMouseLeave={e => { e.currentTarget.style.background = a === value ? 'var(--bronze-faint)' : 'transparent' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {a === value && (
                    <span style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--bronze)', display: 'inline-block', flexShrink: 0 }} />
                  )}
                  {a !== value && <span style={{ width: 4, flexShrink: 0 }} />}
                  <span
                    onClick={() => { onChange(a); setManaging(false) }}
                    style={{
                      fontSize: 11, color: a === value ? 'var(--bronze)' : 'var(--text-2)',
                      cursor: 'pointer', letterSpacing: '0.04em', fontWeight: a === value ? 500 : 400
                    }}
                  >
                    {a}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeTicker(a)}
                  disabled={assets.length <= 1}
                  title={`Remove ${a}`}
                  style={{
                    background: 'none', border: 'none',
                    color: 'var(--text-3)', cursor: assets.length <= 1 ? 'default' : 'pointer',
                    fontSize: 12, padding: '0 2px', lineHeight: 1,
                    opacity: assets.length <= 1 ? 0.2 : 1,
                    transition: 'color 0.15s'
                  }}
                  onMouseEnter={e => { if (assets.length > 1) e.currentTarget.style.color = 'var(--red)' }}
                  onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-3)' }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div style={{
            borderTop: '1px solid var(--border)', padding: '7px 10px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between'
          }}>
            <span style={{ fontSize: 8, color: 'var(--text-3)', letterSpacing: '0.06em' }}>
              {assets.length} asset{assets.length !== 1 ? 's' : ''} · saved locally
            </span>
            <button
              type="button"
              onClick={resetToDefault}
              style={{
                background: 'none', border: 'none', color: 'var(--text-3)',
                fontFamily: 'var(--font-mono)', fontSize: 8,
                letterSpacing: '0.1em', textTransform: 'uppercase',
                cursor: 'pointer', padding: '2px 0',
                textDecoration: 'underline', textDecorationColor: 'var(--border2)'
              }}
            >
              Reset to defaults
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
