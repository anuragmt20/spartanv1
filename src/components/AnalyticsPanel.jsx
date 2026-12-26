import React, { useState, useMemo } from 'react'
import { tradesApi } from '../lib/supabase'

const PERIODS = ['1D', '7D', 'MTD', '3M', 'All']

const drawEquity = (data, svgId) => {
  const svg = document.getElementById(svgId)
  if (!svg || !data.length) return
  const vals = data.map(d => d.value)
  const mn = Math.min(...vals), mx = Math.max(...vals), rng = mx - mn || 1
  const W = 800, H = 110, pad = 10
  const px = i => (i / (data.length - 1)) * W
  const py = v => H - pad - ((v - mn) / rng) * (H - pad * 2)
  const pts = data.map((d, i) => `${px(i)},${py(d.value)}`).join(' L')
  const line = `M${pts}`
  const fill = `M${px(0)},${H} L${pts} L${px(data.length - 1)},${H} Z`
  svg.innerHTML = `
    <defs><linearGradient id="eqG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#b8976a" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#b8976a" stop-opacity="0"/>
    </linearGradient></defs>
    <line x1="0" y1="${py(mn + rng * 0.5)}" x2="${W}" y2="${py(mn + rng * 0.5)}" stroke="#252528" stroke-width="0.5" stroke-dasharray="2 3"/>
    <line x1="0" y1="${py(mn + rng * 0.75)}" x2="${W}" y2="${py(mn + rng * 0.75)}" stroke="#252528" stroke-width="0.5" stroke-dasharray="2 3"/>
    <path d="${fill}" fill="url(#eqG)"/>
    <path d="${line}" fill="none" stroke="#b8976a" stroke-width="1.5"/>
    <text x="0" y="${H}" fill="#5c5b58" font-family="DM Mono" font-size="8">${data[0].date}</text>
    <text x="${W}" y="${H}" text-anchor="end" fill="#5c5b58" font-family="DM Mono" font-size="8">${data[data.length - 1].date}</text>
    <text x="0" y="12" fill="#5c5b58" font-family="DM Mono" font-size="8">+$${mx.toLocaleString(undefined, { maximumFractionDigits: 0 })}</text>
  `
}

const drawDaily = (data, svgId) => {
  const svg = document.getElementById(svgId)
  if (!svg || !data.length) return
  const ma = Math.max(...data.map(d => Math.abs(d.pnl))) || 1
  const W = 400, H = 120, mid = 62, mh = 50
  const bw = Math.max(2, (W / data.length) - 2)
  const bars = data.map((d, i) => {
    const bh = Math.max(2, (Math.abs(d.pnl) / ma) * mh)
    const x = (i / data.length) * W, y = d.pnl >= 0 ? mid - bh : mid
    return `<rect x="${x}" y="${y}" width="${bw - 1}" height="${bh}" fill="${d.pnl >= 0 ? 'var(--green)' : 'var(--red)'}" opacity="0.75"/>`
  }).join('')
  svg.innerHTML = `
    <line x1="0" y1="${mid}" x2="${W}" y2="${mid}" stroke="#2e2e32" stroke-width="1"/>
    ${bars}
    <text x="2" y="${mid - mh - 2}" fill="#5c5b58" font-family="DM Mono" font-size="8">+$${ma.toLocaleString(undefined, { maximumFractionDigits: 0 })}</text>
    <text x="2" y="${mid + mh + 10}" fill="#5c5b58" font-family="DM Mono" font-size="8">-$${ma.toLocaleString(undefined, { maximumFractionDigits: 0 })}</text>
  `
}

export default function AnalyticsPanel({ trades }) {
  const [period, setPeriod] = useState('MTD')
  const svgDrawn = React.useRef(false)

  const { stats, equityCurve, dailyPnl } = useMemo(
    () => tradesApi.getAnalytics(trades, period),
    [trades, period]
  )

  React.useEffect(() => {
    setTimeout(() => {
      if (equityCurve.length > 1) drawEquity(equityCurve, 'eq-svg')
      if (dailyPnl.length > 0) drawDaily(dailyPnl, 'daily-svg')
    }, 50)
  }, [equityCurve, dailyPnl])

  const s = stats
  const pnlColor = s.totalPnl >= 0 ? 'var(--green)' : 'var(--red)'
  const winArc = s.totalTrades > 0 ? (s.wins / s.totalTrades) * 251.3 : 0
  const lossArc = 251.3 - winArc

  const MetricCard = ({ label, value, color, sub }) => (
    <div style={{ padding: '18px 20px', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 5 }}>
      <div style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-3)' }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: color || 'var(--text)', lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 9, color: 'var(--text-3)' }}>{sub}</div>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <div style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-3)' }}>
          Performance Analytics · Closed Trades Only
        </div>
        <div style={{ display: 'flex', border: '1px solid var(--border)' }}>
          {PERIODS.map(p => (
            <button key={p} onClick={() => setPeriod(p)} style={{
              background: period === p ? 'var(--bronze-faint)' : 'none', border: 'none',
              fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.12em',
              textTransform: 'uppercase', color: period === p ? 'var(--bronze)' : 'var(--text-3)',
              padding: '6px 12px', cursor: 'pointer', borderRight: '1px solid var(--border)'
            }}>{p}</button>
          ))}
        </div>
      </div>

      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <MetricCard label="Total PnL" value={`${s.totalPnl >= 0 ? '+' : ''}$${Math.abs(s.totalPnl).toLocaleString(undefined, { maximumFractionDigits: 0 })}`} color={pnlColor} sub="USD · Realized" />
        <MetricCard label="Win Rate" value={`${s.winRate.toFixed(1)}%`} color="var(--bronze)" sub={`${s.wins} wins / ${s.losses} losses`} />
        <MetricCard label="Avg Win" value={`+$${Math.abs(s.avgWin).toLocaleString(undefined, { maximumFractionDigits: 0 })}`} color="var(--green)" sub="Per winning trade" />
        <MetricCard label="Avg Loss" value={`-$${Math.abs(s.avgLoss).toLocaleString(undefined, { maximumFractionDigits: 0 })}`} color="var(--red)" sub="Per losing trade" />
        <MetricCard label="Avg Duration" value={s.avgDuration} color="var(--bronze)" sub={`Profit factor: ${s.profitFactor.toFixed(2)}×`} />
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
        {/* Equity curve - full width */}
        <div style={{ gridColumn: '1/-1', borderBottom: '1px solid var(--border)', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-3)' }}>Equity Curve</div>
          <div style={{ height: 130, position: 'relative' }}>
            <svg id="eq-svg" style={{ width: '100%', height: '100%', overflow: 'visible' }} viewBox="0 0 800 130" preserveAspectRatio="none">
              {equityCurve.length <= 1 && (
                <text x="400" y="70" textAnchor="middle" fill="#5c5b58" fontFamily="DM Mono" fontSize="11">
                  {s.totalTrades === 0 ? 'No closed trades yet' : 'Need 2+ trades for curve'}
                </text>
              )}
            </svg>
          </div>
        </div>

        {/* Daily PnL */}
        <div style={{ borderRight: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 10, minHeight: 190 }}>
          <div style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-3)' }}>Daily PnL</div>
          <div style={{ flex: 1, minHeight: 110, position: 'relative' }}>
            <svg id="daily-svg" style={{ width: '100%', height: '100%', overflow: 'visible' }} viewBox="0 0 400 130" preserveAspectRatio="none">
              {dailyPnl.length === 0 && (
                <text x="200" y="70" textAnchor="middle" fill="#5c5b58" fontFamily="DM Mono" fontSize="11">No data</text>
              )}
            </svg>
          </div>
        </div>

        {/* Donut */}
        <div style={{ borderBottom: '1px solid var(--border)', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 10, minHeight: 190 }}>
          <div style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-3)' }}>Win / Loss Distribution</div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
            {s.totalTrades === 0 ? (
              <div style={{ color: 'var(--text-3)', fontSize: 10, letterSpacing: '0.08em', textAlign: 'center', width: '100%' }}>No data</div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, width: '100%' }}>
                <svg width="100" height="100" viewBox="0 0 110 110" style={{ flexShrink: 0 }}>
                  <circle cx="55" cy="55" r="40" fill="none" stroke="#2e2e32" strokeWidth="14"/>
                  <circle cx="55" cy="55" r="40" fill="none" stroke="var(--green)" strokeWidth="14"
                    strokeDasharray={`${winArc} ${lossArc}`} strokeDashoffset="62.8"
                    transform="rotate(-90 55 55)" opacity="0.75"/>
                  <circle cx="55" cy="55" r="40" fill="none" stroke="var(--red)" strokeWidth="14"
                    strokeDasharray={`${lossArc} ${winArc}`} strokeDashoffset={-(62.8 + winArc)}
                    transform="rotate(-90 55 55)" opacity="0.75"/>
                  <text x="55" y="51" textAnchor="middle" fill="var(--text)" fontFamily="Syne" fontSize="14" fontWeight="700">
                    {s.winRate.toFixed(0)}%
                  </text>
                  <text x="55" y="63" textAnchor="middle" fill="#5c5b58" fontFamily="DM Mono" fontSize="7" letterSpacing="0.1em">
                    WIN RATE
                  </text>
                </svg>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {[
                    { color: 'var(--green)', label: 'Wins', value: `${s.wins} · ${s.winRate.toFixed(1)}%` },
                    { color: 'var(--red)', label: 'Losses', value: `${s.losses} · ${(100 - s.winRate).toFixed(1)}%` },
                  ].map(l => (
                    <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 10, color: 'var(--text-2)' }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: l.color, opacity: 0.75 }} />
                      <span>{l.label}</span>
                      <span style={{ marginLeft: 'auto', color: l.color }}>{l.value}</span>
                    </div>
                  ))}
                  <div style={{ height: 1, background: 'var(--border)' }} />
                  <div style={{ fontSize: 9, color: 'var(--text-3)', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Profit Factor</span><span style={{ color: 'var(--bronze)' }}>{s.profitFactor.toFixed(2)}×</span>
                  </div>
                  <div style={{ fontSize: 9, color: 'var(--text-3)', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Expectancy</span><span style={{ color: 'var(--text-2)' }}>${Math.abs(s.expectancy).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
