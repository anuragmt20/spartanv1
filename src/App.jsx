import React, { useState } from 'react'
import './index.css'
import { useAuth } from './hooks/useAuth'
import { useTrades } from './hooks/useTrades'
import { signOut } from './lib/supabase'
import LoginPage from './components/LoginPage'
import LogPanel from './components/LogPanel'
import HistoryPanel from './components/HistoryPanel'
import AnalyticsPanel from './components/AnalyticsPanel'
import { Toast, showToast } from './components/UI'

const TABS = ['Log Trade', 'History', 'Analytics']

export default function App() {
  const { user, loading: authLoading } = useAuth()
  const { trades, setTrades, loading: tradesLoading } = useTrades(user)
  const [activeTab, setActiveTab] = useState('Log Trade')

  if (authLoading) return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 800, letterSpacing: '0.18em', color: 'var(--bronze)' }}>SPARTANS</div>
        <div style={{ width: 120, height: 1, background: 'var(--border2)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: '-40%', width: '40%', height: '100%', background: 'var(--bronze)', animation: 'loadSlide 1.2s ease-in-out infinite' }} />
        </div>
      </div>
    </div>
  )

  if (!user) return <LoginPage />

  const openTrades = trades.filter(t => t.status === 'open')
  const closedTrades = trades.filter(t => t.status === 'closed')
  const totalPnl = closedTrades.reduce((s, t) => s + (parseFloat(t.pnl) || 0), 0)

  const handleTradeOpened = (trade) => {
    setTrades(prev => [trade, ...prev])
  }

  const handleTradeClosed = (updated) => {
    setTrades(prev => prev.map(t => t.id === updated.id ? updated : t))
  }

  const handleDeleted = (id) => {
    setTrades(prev => prev.filter(t => t.id !== id))
  }

  return (
    <>
      <Toast />

      {/* HEADER */}
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 24px', height: 48, borderBottom: '1px solid var(--border)',
        flexShrink: 0, background: 'var(--surface)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 800, letterSpacing: '0.18em', color: 'var(--bronze)', textTransform: 'uppercase' }}>
            SPARTANS
          </div>
          <span style={{ color: 'var(--text-3)', fontSize: 10, letterSpacing: '0.1em' }}>/ Trade Journal</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 10, color: 'var(--text-3)', letterSpacing: '0.08em' }}>
          <span>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--green)', display: 'inline-block', marginRight: 6, animation: 'pulse 2s ease-in-out infinite' }} />
            Hyperliquid
          </span>
          <span style={{ color: totalPnl >= 0 ? 'var(--green)' : 'var(--red)', fontSize: 12, fontWeight: 500 }}>
            {totalPnl >= 0 ? '+' : ''}${Math.abs(totalPnl).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Realized
          </span>
          {openTrades.length > 0 && (
            <span style={{
              background: 'var(--amber-dim)', color: 'var(--amber)',
              border: '1px solid rgba(224,168,74,0.3)', fontSize: 9,
              letterSpacing: '0.1em', padding: '3px 8px', textTransform: 'uppercase'
            }}>
              {openTrades.length} Open
            </span>
          )}
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-3)' }}>
            <img src={user.user_metadata?.avatar_url} alt="" style={{ width: 20, height: 20, borderRadius: '50%', border: '1px solid var(--border2)' }} onError={e => e.target.style.display = 'none'} />
            <span style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user.user_metadata?.name || user.email}
            </span>
          </span>
          <button onClick={() => { signOut(); showToast('Signed out', '') }} style={{
            background: 'none', border: '1px solid var(--border)', color: 'var(--text-3)',
            fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.1em',
            textTransform: 'uppercase', padding: '4px 8px', cursor: 'pointer'
          }}>Sign Out</button>
        </div>
      </header>

      {/* NAV */}
      <nav style={{ display: 'flex', padding: '0 24px', borderBottom: '1px solid var(--border)', flexShrink: 0, background: 'var(--surface)' }}>
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            background: 'none', border: 'none', color: activeTab === tab ? 'var(--bronze)' : 'var(--text-3)',
            fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.12em',
            textTransform: 'uppercase', padding: '10px 16px', cursor: 'pointer',
            position: 'relative', transition: 'color 0.15s'
          }}>
            {tab}
            {activeTab === tab && (
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 1, background: 'var(--bronze)' }} />
            )}
          </button>
        ))}
      </nav>

      {/* WORKSPACE */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {tradesLoading ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-3)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', gap: 10 }}>
            <span style={{ width: 10, height: 10, border: '1px solid var(--border2)', borderTopColor: 'var(--bronze)', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
            Loading trades...
          </div>
        ) : (
          <>
            {activeTab === 'Log Trade' && (
              <LogPanel user={user} trades={trades} onTradeOpened={handleTradeOpened} onTradeClosed={handleTradeClosed} />
            )}
            {activeTab === 'History' && (
              <HistoryPanel trades={trades} onDeleted={handleDeleted} />
            )}
            {activeTab === 'Analytics' && (
              <AnalyticsPanel trades={trades} />
            )}
          </>
        )}
      </div>
    </>
  )
}
