import React, { useState, useMemo } from 'react'
import { PhaseBadge, MetaGrid, ScreenshotFrame, SectionLabel, showToast } from './UI'
import { tradesApi, fmtDate, getElapsed } from '../lib/supabase'

export default function HistoryPanel({ trades, onDeleted }) {
  const [sortCol, setSortCol] = useState('opened_at')
  const [sortAsc, setSortAsc] = useState(false)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    let list = trades.filter(t => {
      if (filter === 'open' && t.status !== 'open') return false
      if (filter === 'closed' && t.status !== 'closed') return false
      if (search) {
        const q = search.toLowerCase()
        return t.asset?.toLowerCase().includes(q) ||
          t.trade_ref?.toLowerCase().includes(q) ||
          (t.opened_at || '').includes(q)
      }
      return true
    })
    list.sort((a, b) => {
      let va = a[sortCol], vb = b[sortCol]
      if (sortCol === 'opened_at') { va = new Date(a.opened_at || 0); vb = new Date(b.opened_at || 0) }
      if (['margin', 'risk_pct', 'pnl'].includes(sortCol)) { va = parseFloat(va) || 0; vb = parseFloat(vb) || 0 }
      return sortAsc ? (va < vb ? -1 : va > vb ? 1 : 0) : (va > vb ? -1 : va < vb ? 1 : 0)
    })
    return list
  }, [trades, filter, search, sortCol, sortAsc])

  const selected = trades.find(t => t.id === selectedId)
  const closed = trades.filter(t => t.status === 'closed')
  const wins = closed.filter(t => t.result === 'win').length
  const totalPnl = closed.reduce((s, t) => s + (parseFloat(t.pnl) || 0), 0)
  const openCount = trades.filter(t => t.status === 'open').length

  const handleSort = (col) => {
    if (sortCol === col) setSortAsc(!sortAsc)
    else { setSortCol(col); setSortAsc(false) }
  }

  const openDrawer = (id) => { setSelectedId(id); setDrawerOpen(true) }
  const closeDrawer = () => { setDrawerOpen(false); setSelectedId(null) }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this trade? Cannot be undone.')) return
    setDeleting(true)
    try {
      await tradesApi.deleteTrade(id)
      closeDrawer()
      onDeleted(id)
      showToast('Trade deleted', 'success')
    } catch (e) { showToast('Delete failed', 'error') }
    finally { setDeleting(false) }
  }

  const Th = ({ col, children }) => (
    <th onClick={() => handleSort(col)} style={{
      padding: '9px 14px', textAlign: 'left', fontSize: 9, letterSpacing: '0.15em',
      textTransform: 'uppercase', color: sortCol === col ? 'var(--bronze)' : 'var(--text-3)',
      borderBottom: '1px solid var(--border)', fontWeight: 400, cursor: 'pointer',
      background: 'var(--surface)', position: 'sticky', top: 0, userSelect: 'none', whiteSpace: 'nowrap'
    }}>{children}</th>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      {/* Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 24px', borderBottom: '1px solid var(--border)', flexShrink: 0, gap: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 20 }}>
          {[
            { label: 'Total', value: trades.length, cls: 'b' },
            { label: 'Open', value: openCount, color: 'var(--amber)' },
            { label: 'Win Rate', value: closed.length ? `${(wins / closed.length * 100).toFixed(1)}%` : '—', color: 'var(--green)' },
            { label: 'Total PnL', value: (totalPnl >= 0 ? '+' : '') + '$' + Math.abs(totalPnl).toLocaleString(undefined, { maximumFractionDigits: 0 }), color: totalPnl >= 0 ? 'var(--green)' : 'var(--red)' },
          ].map(s => (
            <div key={s.label}>
              <div style={{ fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-3)' }}>{s.label}</div>
              <div style={{ fontSize: 13, fontWeight: 500, color: s.color || 'var(--text)' }}>{s.value}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ display: 'flex', border: '1px solid var(--border)' }}>
            {['all', 'open', 'closed'].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{
                background: filter === f ? 'var(--surface3)' : 'none', border: 'none',
                fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.1em',
                textTransform: 'capitalize', color: filter === f ? 'var(--text-2)' : 'var(--text-3)',
                padding: '6px 10px', cursor: 'pointer', borderRight: '1px solid var(--border)'
              }}>{f}</button>
            ))}
          </div>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Ticker, date..."
            style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', fontFamily: 'var(--font-mono)', fontSize: 11, padding: '6px 10px', outline: 'none', width: 150 }} />
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Table */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <Th col="trade_ref">ID</Th>
                <Th col="opened_at">Opened ↓</Th>
                <Th col="asset">Asset</Th>
                <Th col="direction">Dir</Th>
                <Th col="margin">Margin</Th>
                <Th col="risk_pct">Risk%</Th>
                <Th col="rr_ratio">R:R</Th>
                <Th col="pnl">P&amp;L</Th>
                <Th col="duration_label">Duration</Th>
                <Th col="status">Status</Th>
                <th style={{ padding: '9px 14px', fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-3)', borderBottom: '1px solid var(--border)', background: 'var(--surface)', position: 'sticky', top: 0 }}>Screenshots</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={11} style={{ padding: 60, textAlign: 'center', color: 'var(--text-3)', fontSize: 11, letterSpacing: '0.1em' }}>No trades found.</td></tr>
              )}
              {filtered.map(t => {
                const pnl = parseFloat(t.pnl)
                const isOpen = t.status === 'open'
                return (
                  <tr key={t.id} onClick={() => openDrawer(t.id)}
                    style={{
                      borderBottom: '1px solid var(--border)', cursor: 'pointer',
                      borderLeft: isOpen ? '2px solid var(--amber)' : undefined,
                      background: selectedId === t.id ? 'var(--bronze-faint)' : undefined
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = selectedId === t.id ? 'var(--bronze-faint)' : 'var(--surface2)'}
                    onMouseLeave={e => e.currentTarget.style.background = selectedId === t.id ? 'var(--bronze-faint)' : ''}
                  >
                    <td style={{ padding: '9px 14px', fontSize: 10, color: 'var(--text-3)' }}>{t.trade_ref}</td>
                    <td style={{ padding: '9px 14px', fontSize: 11, color: 'var(--text-2)' }}>{fmtDate(t.opened_at)}</td>
                    <td style={{ padding: '9px 14px', fontSize: 12, color: 'var(--text)', fontWeight: 500 }}>{t.asset}</td>
                    <td style={{ padding: '9px 14px' }}>
                      <span style={{ fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '3px 7px', fontWeight: 500, background: t.direction === 'long' ? 'var(--green-dim)' : 'var(--red-dim)', color: t.direction === 'long' ? 'var(--green)' : 'var(--red)' }}>
                        {t.direction}
                      </span>
                    </td>
                    <td style={{ padding: '9px 14px', fontSize: 11, color: 'var(--text-2)' }}>${(t.margin || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                    <td style={{ padding: '9px 14px', fontSize: 11, color: 'var(--text-2)' }}>{t.risk_pct || '—'}%</td>
                    <td style={{ padding: '9px 14px', fontSize: 11, color: 'var(--bronze)' }}>{t.rr_ratio || '—'}</td>
                    <td style={{ padding: '9px 14px', fontSize: 11, color: isOpen ? 'var(--amber)' : pnl >= 0 ? 'var(--green)' : 'var(--red)' }}>
                      {isOpen ? '● LIVE' : (pnl >= 0 ? '+' : '-') + '$' + Math.abs(pnl).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td style={{ padding: '9px 14px', fontSize: 10, color: 'var(--text-3)' }}>
                      {isOpen ? <span style={{ color: 'var(--amber)' }}>{getElapsed(t.opened_at)}</span> : t.duration_label || '—'}
                    </td>
                    <td style={{ padding: '9px 14px' }}><PhaseBadge status={t.status} result={t.result} /></td>
                    <td style={{ padding: '9px 14px' }}>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {[
                          { url: t.setup_url, label: 'Setup' },
                          { url: t.result_url, label: 'Result', pending: isOpen }
                        ].map(s => (
                          <button key={s.label} onClick={e => { e.stopPropagation(); s.url ? window.open(s.url, '_blank') : showToast(s.pending ? 'Close trade to add result' : 'No screenshot', 'warn') }}
                            style={{
                              background: 'var(--surface3)', border: `1px solid ${s.url ? 'var(--bronze-dim)' : 'var(--border)'}`,
                              color: s.url ? 'var(--bronze)' : s.pending ? 'var(--amber)' : 'var(--text-3)',
                              fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: '0.08em',
                              textTransform: 'uppercase', padding: '3px 7px', cursor: s.url ? 'pointer' : 'default',
                              opacity: !s.url && !s.pending ? 0.4 : 1
                            }}>
                            {s.label}{s.url ? ' ↗' : ''}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Detail Drawer */}
        <div style={{
          width: drawerOpen ? 420 : 0, overflow: 'hidden', borderLeft: drawerOpen ? '1px solid var(--border)' : 'none',
          transition: 'width 0.2s ease', display: 'flex', flexDirection: 'column', flexShrink: 0
        }}>
          {selected && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700 }}>{selected.asset} · {selected.trade_ref}</span>
                  <PhaseBadge status={selected.status} result={selected.result} />
                </div>
                <button onClick={closeDrawer} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: 16 }}>✕</button>
              </div>
              <div style={{ overflowY: 'auto', flex: 1, padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <MetaGrid cells={[
                  { label: 'Opened', value: fmtDate(selected.opened_at) },
                  { label: 'Closed', value: selected.closed_at ? fmtDate(selected.closed_at) : 'Still Open', color: !selected.closed_at ? 'var(--amber)' : undefined },
                  { label: 'Duration', value: selected.duration_label || (selected.status === 'open' ? `⏱ ${getElapsed(selected.opened_at)}` : '—'), color: 'var(--bronze)' },
                  { label: 'Direction', value: selected.direction },
                ]} />
                <MetaGrid cells={[
                  { label: 'Margin', value: `$${(selected.margin || 0).toLocaleString()}` },
                  { label: 'Risk %', value: `${selected.risk_pct || '—'}%` },
                  { label: 'Max Risk', value: `-$${(selected.risk_usd || 0).toLocaleString()}`, color: 'var(--red)' },
                  { label: 'Reward Target', value: selected.reward_usd ? `+$${selected.reward_usd.toLocaleString()}` : '—', color: 'var(--green)' },
                  { label: 'R:R', value: selected.rr_ratio || '—', color: 'var(--bronze)' },
                  { label: 'Actual P&L', value: selected.status === 'open' ? 'LIVE' : selected.pnl != null ? `${parseFloat(selected.pnl) >= 0 ? '+' : ''}$${parseFloat(selected.pnl).toLocaleString(undefined, { minimumFractionDigits: 2 })}` : '—', color: selected.status === 'open' ? 'var(--amber)' : parseFloat(selected.pnl) >= 0 ? 'var(--green)' : 'var(--red)' }
                ]} />
                {selected.rationale && (
                  <div>
                    <SectionLabel>Rationale</SectionLabel>
                    <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', padding: 12, fontSize: 11, color: 'var(--text-2)', lineHeight: 1.7 }}>{selected.rationale}</div>
                  </div>
                )}
                {selected.review && (
                  <div>
                    <SectionLabel>Review</SectionLabel>
                    <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', padding: 12, fontSize: 11, color: 'var(--text-2)', lineHeight: 1.7 }}>{selected.review}</div>
                  </div>
                )}
                <div>
                  <SectionLabel>Screenshots</SectionLabel>
                  <ScreenshotFrame url={selected.setup_url} label="Setup" />
                  <div style={{ marginTop: 10 }}>
                    <ScreenshotFrame url={selected.result_url} label="Result" pending={selected.status === 'open'} />
                  </div>
                </div>
                <button onClick={() => handleDelete(selected.id)} disabled={deleting}
                  style={{ background: 'none', border: '1px solid var(--border2)', color: 'var(--text-3)', fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.12em', textTransform: 'uppercase', padding: '7px 12px', cursor: 'pointer', width: '100%', opacity: deleting ? 0.5 : 1 }}>
                  {deleting ? 'Deleting...' : 'Delete Trade'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
