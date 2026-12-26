import React, { useState, useCallback } from 'react'
import {
  Field, Input, Select, Textarea, BtnPrimary, BtnSecondary,
  SectionLabel, UploadZone, DirectionToggle, showToast
} from './UI'
import AssetSelector from './AssetSelector'
import { tradesApi, uploadScreenshot, formatDuration, fmtDate, getElapsed, genTradeRef } from '../lib/supabase'

const calcRisk = (margin, riskPct, riskR, rewardR) => {
  const m = parseFloat(margin), rp = parseFloat(riskPct)
  const rr = parseFloat(riskR) || 1, rew = parseFloat(rewardR)
  if (!m || !rp) return { riskUSD: null, rewardUSD: null, rrRatio: null, rrStr: '' }
  const riskUSD = Math.round(m * (rp / 100) * 100) / 100
  const ratio = rew ? rew / rr : null
  const rewardUSD = ratio ? Math.round(riskUSD * ratio * 100) / 100 : null
  return { riskUSD, rewardUSD, rrRatio: ratio, rrStr: ratio ? `1:${ratio.toFixed(2)}` : '' }
}

// ── OPEN TRADE FORM
const OpenForm = ({ user, trades, onTradeOpened }) => {
  const [asset, setAsset] = useState('BTC')
  const [direction, setDirection] = useState('long')
  const [margin, setMargin] = useState('')
  const [riskPct, setRiskPct] = useState('')
  const [riskR, setRiskR] = useState('')
  const [rewardR, setRewardR] = useState('')
  const [rationale, setRationale] = useState('')
  const [setupFile, setSetupFile] = useState(null)
  const [setupUrl, setSetupUrl] = useState('')
  const [setupPath, setSetupPath] = useState('')
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const calc = calcRisk(margin, riskPct, riskR, rewardR)

  const handleSetupFile = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    try {
      const { url, path } = await uploadScreenshot(file, user.id, 'setup')
      setSetupUrl(url); setSetupPath(path); setSetupFile(file)
      showToast('Setup screenshot uploaded', 'success')
    } catch (err) {
      showToast('Upload failed: ' + err.message, 'error')
    } finally { setUploading(false) }
  }

  const handleSubmit = async () => {
    if (!margin || !riskPct) { showToast('Margin and Risk% required', 'error'); return }
    if (!setupUrl) { showToast('Setup screenshot required', 'warn'); return }
    setSubmitting(true)
    try {
      const tradeRef = genTradeRef((trades?.length || 0) + 1)
      const payload = {
        user_id: user.id,
        trade_ref: tradeRef,
        asset, direction,
        margin: parseFloat(margin),
        risk_pct: parseFloat(riskPct),
        risk_usd: calc.riskUSD || 0,
        reward_usd: calc.rewardUSD || 0,
        rr_ratio: calc.rrStr,
        rationale,
        setup_url: setupUrl,
        setup_path: setupPath,
        opened_at: new Date().toISOString(),
        result: 'open',
        status: 'open'
      }
      const trade = await tradesApi.openTrade(payload)
      showToast(`${tradeRef} opened`, 'success')
      onTradeOpened(trade)
      // reset
      setMargin(''); setRiskPct(''); setRiskR(''); setRewardR('')
      setRationale(''); setSetupUrl(''); setSetupPath(''); setSetupFile(null)
      setDirection('long')
    } catch (err) {
      showToast('Error: ' + err.message, 'error')
    } finally { setSubmitting(false) }
  }

  const fmt = (n, prefix = '$') => n != null ? `${prefix}${Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <SectionLabel>Instrument</SectionLabel>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Field label="Asset">
            <AssetSelector value={asset} onChange={setAsset} />
          </Field>
          <Field label="Direction">
            <DirectionToggle value={direction} onChange={setDirection} />
          </Field>
        </div>
      </div>

      <div>
        <SectionLabel>Risk Parameters</SectionLabel>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Field label="Margin Used (USD)" required>
            <Input type="number" value={margin} onChange={e => setMargin(e.target.value)} placeholder="0.00" step="any" />
          </Field>
          <Field label="Risk % of Margin" required>
            <div style={{ position: 'relative' }}>
              <Input type="number" value={riskPct} onChange={e => setRiskPct(e.target.value)} placeholder="2" step="any" style={{ paddingRight: 26 }} />
              <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', fontSize: 11, pointerEvents: 'none' }}>%</span>
            </div>
          </Field>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
          <Field label="Risk : Reward">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 14px 1fr', alignItems: 'center', gap: 4 }}>
              <Input type="number" value={riskR} onChange={e => setRiskR(e.target.value)} placeholder="1" step="any" style={{ textAlign: 'center' }} />
              <span style={{ color: 'var(--text-3)', textAlign: 'center' }}>:</span>
              <Input type="number" value={rewardR} onChange={e => setRewardR(e.target.value)} placeholder="2" step="any" style={{ textAlign: 'center' }} />
            </div>
          </Field>
          <Field label="Rationale">
            <Input value={rationale} onChange={e => setRationale(e.target.value)} placeholder="Setup thesis..." />
          </Field>
        </div>
      </div>

      {/* Calc bar */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 1, background: 'var(--border)' }}>
        {[
          { label: 'Max Risk', value: calc.riskUSD != null ? `-${fmt(calc.riskUSD)}` : '—', color: 'var(--red)' },
          { label: 'Max Reward', value: calc.rewardUSD != null ? `+${fmt(calc.rewardUSD)}` : '—', color: 'var(--green)' },
          { label: 'R:R Ratio', value: calc.rrStr || '—', color: 'var(--bronze)' }
        ].map(c => (
          <div key={c.label} style={{ background: 'var(--surface2)', padding: '9px 10px' }}>
            <div style={{ fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-3)', marginBottom: 3 }}>{c.label}</div>
            <div style={{ fontSize: 13, fontWeight: 500, color: c.color }}>{c.value}</div>
          </div>
        ))}
      </div>

      <div>
        <SectionLabel extra="required">Setup Screenshot</SectionLabel>
        <UploadZone
          uploaded={!!setupUrl} uploading={uploading}
          label={setupUrl ? 'Setup Linked ✓' : 'Upload setup chart'}
          onChange={handleSetupFile}
        />
        <div style={{ marginTop: 5, fontSize: 9, color: 'var(--text-3)', letterSpacing: '0.05em' }}>
          Stored in Supabase Storage · Instant CDN URL
        </div>
      </div>

      <BtnPrimary onClick={handleSubmit} loading={submitting} disabled={submitting || uploading}>
        Open Trade →
      </BtnPrimary>
      <BtnSecondary onClick={() => {
        setMargin(''); setRiskPct(''); setRiskR(''); setRewardR('')
        setRationale(''); setSetupUrl(''); setSetupPath(''); setSetupFile(null); setDirection('long')
      }}>Clear Form</BtnSecondary>
    </div>
  )
}

// ── CLOSE TRADE MODAL
const CloseModal = ({ trade, user, onClose, onClosed }) => {
  const [pnl, setPnl] = useState('')
  const [review, setReview] = useState('')
  const [resultUrl, setResultUrl] = useState('')
  const [resultPath, setResultPath] = useState('')
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const pnlVal = parseFloat(pnl)
  const pnlLabel = isNaN(pnlVal) ? '—' : pnlVal > 0 ? 'WIN' : pnlVal < 0 ? 'LOSS' : 'B/E'
  const pnlColor = isNaN(pnlVal) ? 'var(--text-3)' : pnlVal > 0 ? 'var(--green)' : pnlVal < 0 ? 'var(--red)' : 'var(--text-3)'

  const handleResultFile = async (e) => {
    const file = e.target.files[0]; if (!file) return
    setUploading(true)
    try {
      const { url, path } = await uploadScreenshot(file, user.id, 'result')
      setResultUrl(url); setResultPath(path)
      showToast('Result screenshot uploaded', 'success')
    } catch (err) { showToast('Upload failed: ' + err.message, 'error') }
    finally { setUploading(false) }
  }

  const handleSubmit = async () => {
    if (isNaN(pnlVal)) { showToast('Enter actual P&L', 'error'); return }
    setSubmitting(true)
    try {
      const closedAt = new Date().toISOString()
      const dur = formatDuration(trade.opened_at, closedAt)
      const durMins = Math.floor((new Date(closedAt) - new Date(trade.opened_at)) / 60000)
      const payload = {
        pnl: pnlVal,
        result: pnlVal > 0 ? 'win' : pnlVal < 0 ? 'loss' : 'breakeven',
        result_url: resultUrl,
        result_path: resultPath,
        review, closed_at: closedAt,
        duration_mins: durMins,
        duration_label: dur,
        status: 'closed'
      }
      const updated = await tradesApi.closeTrade(trade.id, payload)
      showToast(`${trade.trade_ref} closed · ${pnlVal >= 0 ? '+' : ''}$${Math.abs(pnlVal).toLocaleString()} · ${dur}`, 'success')
      onClosed(updated)
      onClose()
    } catch (err) { showToast('Error: ' + err.message, 'error') }
    finally { setSubmitting(false) }
  }

  return (
    <div style={modalStyles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={modalStyles.box}>
        <div style={modalStyles.header}>
          <span style={modalStyles.title}>Close · {trade.asset} {trade.direction.toUpperCase()} · {trade.trade_ref}</span>
          <button onClick={onClose} style={modalStyles.closeBtn}>✕</button>
        </div>
        <div style={modalStyles.body}>
          {/* Trade summary */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 1, background: 'var(--border)' }}>
            {[
              { label: 'Margin', value: `$${(trade.margin || 0).toLocaleString()}` },
              { label: 'Max Risk', value: `-$${(trade.risk_usd || 0).toLocaleString()}`, color: 'var(--red)' },
              { label: 'Reward Target', value: trade.reward_usd ? `+$${trade.reward_usd.toLocaleString()}` : '—', color: 'var(--green)' }
            ].map(c => (
              <div key={c.label} style={{ background: 'var(--surface2)', padding: '8px 10px' }}>
                <div style={{ fontSize: 8, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-3)', marginBottom: 2 }}>{c.label}</div>
                <div style={{ fontSize: 12, fontWeight: 500, color: c.color || 'var(--text)' }}>{c.value}</div>
              </div>
            ))}
          </div>

          <div style={{ fontSize: 10, color: 'var(--text-3)', padding: '8px 10px', background: 'var(--surface2)', border: '1px solid var(--border)', letterSpacing: '0.06em' }}>
            ⏱ Open since {fmtDate(trade.opened_at)} · {getElapsed(trade.opened_at)} elapsed
          </div>

          <Field label="Actual P&L (USD — negative for loss)" required>
            <div style={{ position: 'relative' }}>
              <Input type="number" value={pnl} onChange={e => setPnl(e.target.value)} placeholder="e.g. 340 or -120" step="any" style={{ paddingRight: 50 }} />
              <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 10, fontWeight: 500, color: pnlColor, pointerEvents: 'none', letterSpacing: '0.08em' }}>
                {pnlLabel}
              </span>
            </div>
          </Field>

          <Field label="Result Screenshot">
            <UploadZone
              uploaded={!!resultUrl} uploading={uploading}
              label={resultUrl ? 'Result Linked ✓' : 'Upload result screenshot'}
              onChange={handleResultFile}
            />
          </Field>

          <Field label="Post-Trade Review (optional)">
            <Textarea value={review} onChange={e => setReview(e.target.value)} placeholder="What worked, what didn't, lessons learned..." />
          </Field>
        </div>
        <div style={modalStyles.footer}>
          <BtnSecondary onClick={onClose} style={{ width: 'auto', padding: '0 16px' }}>Cancel</BtnSecondary>
          <BtnPrimary onClick={handleSubmit} loading={submitting} disabled={submitting || uploading} style={{ flex: 1 }}>
            Mark Closed →
          </BtnPrimary>
        </div>
      </div>
    </div>
  )
}

const modalStyles = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(13,13,14,0.88)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  box: { background: 'var(--surface)', border: '1px solid var(--border2)', width: 440, maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', animation: 'fadeUp 0.2s ease' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid var(--border)' },
  title: { fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 600, color: 'var(--text)' },
  closeBtn: { background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: 16, padding: 2 },
  body: { padding: 20, display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto' },
  footer: { padding: '14px 20px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8 }
}

// ── OPEN TRADE CARD
const OpenTradeCard = ({ trade, onClose, elapsed }) => (
  <div style={{
    background: 'var(--surface2)', border: '1px solid var(--border)',
    borderLeft: '2px solid var(--amber)', padding: 14,
    display: 'flex', flexDirection: 'column', gap: 10
  }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{trade.asset}</span>
      <span style={{ fontSize: 10, color: 'var(--amber)', letterSpacing: '0.06em' }}>⏱ {elapsed}</span>
    </div>
    <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 10, color: 'var(--text-3)' }}>
      <span style={{
        fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '3px 7px', fontWeight: 500,
        background: trade.direction === 'long' ? 'var(--green-dim)' : 'var(--red-dim)',
        color: trade.direction === 'long' ? 'var(--green)' : 'var(--red)'
      }}>{trade.direction}</span>
      <span>Opened {fmtDate(trade.opened_at)}</span>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 1, background: 'var(--border)' }}>
      {[
        { label: 'Margin', value: `$${(trade.margin || 0).toLocaleString()}` },
        { label: 'Risk%', value: `${trade.risk_pct || '—'}%` },
        { label: 'Max Risk', value: `-$${(trade.risk_usd || 0).toLocaleString()}`, color: 'var(--red)' },
        { label: 'R:R', value: trade.rr_ratio || '—', color: 'var(--bronze)' }
      ].map(c => (
        <div key={c.label} style={{ background: 'var(--surface3)', padding: '7px 8px' }}>
          <div style={{ fontSize: 8, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-3)', marginBottom: 2 }}>{c.label}</div>
          <div style={{ fontSize: 11, color: c.color || 'var(--text-2)' }}>{c.value}</div>
        </div>
      ))}
    </div>
    <div style={{ display: 'flex', gap: 8 }}>
      <button onClick={() => onClose(trade)} style={{
        flex: 1, background: 'var(--bronze)', color: '#0d0d0e', border: 'none',
        fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.12em',
        textTransform: 'uppercase', padding: '7px 12px', cursor: 'pointer'
      }}>Close Trade →</button>
      {trade.setup_url && (
        <button onClick={() => window.open(trade.setup_url, '_blank')} style={{
          background: 'none', border: '1px solid var(--border2)', color: 'var(--text-3)',
          fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.1em',
          textTransform: 'uppercase', padding: '7px 10px', cursor: 'pointer'
        }}>View Setup</button>
      )}
    </div>
  </div>
)

// ── MAIN LOG PANEL
export default function LogPanel({ user, trades, onTradeOpened, onTradeClosed }) {
  const [phase, setPhase] = useState('open')
  const [closingTrade, setClosingTrade] = useState(null)
  const [elapsedMap, setElapsedMap] = useState({})

  // Update timers
  React.useEffect(() => {
    const tick = () => {
      const map = {}
      trades.filter(t => t.status === 'open').forEach(t => { map[t.id] = getElapsed(t.opened_at) })
      setElapsedMap(map)
    }
    tick()
    const id = setInterval(tick, 30000)
    return () => clearInterval(id)
  }, [trades])

  const openTrades = trades.filter(t => t.status === 'open')
  const closedTrades = trades.filter(t => t.status === 'closed').slice(0, 5)

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', flex: 1, overflow: 'hidden' }}>
      {/* LEFT */}
      <div style={{ borderRight: '1px solid var(--border)', overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Phase tabs */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: '1px solid var(--border)' }}>
          {[
            { key: 'open', label: '⊕  Open Trade', activeStyle: { background: 'var(--amber-dim)', color: 'var(--amber)' } },
            { key: 'close', label: '⊘  Close Trade', activeStyle: { background: 'var(--bronze-faint)', color: 'var(--bronze)' } }
          ].map(tab => (
            <button key={tab.key} onClick={() => setPhase(tab.key)} style={{
              background: 'none', border: 'none', fontFamily: 'var(--font-mono)',
              fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase',
              padding: 10, cursor: 'pointer', transition: 'all 0.15s',
              color: phase === tab.key ? undefined : 'var(--text-3)',
              ...(phase === tab.key ? tab.activeStyle : {})
            }}>{tab.label}</button>
          ))}
        </div>

        {phase === 'open' ? (
          <OpenForm user={user} trades={trades} onTradeOpened={onTradeOpened} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 10, color: 'var(--text-3)', padding: 10, background: 'var(--surface2)', border: '1px solid var(--border)', lineHeight: 1.7, letterSpacing: '0.05em' }}>
              Click <span style={{ color: 'var(--bronze)' }}>Close Trade →</span> on any open trade card to complete the log.
            </div>
            {openTrades.length === 0 && (
              <div style={{ color: 'var(--text-3)', fontSize: 10, letterSpacing: '0.06em' }}>No open trades.</div>
            )}
            {openTrades.map(t => (
              <div key={t.id} onClick={() => setClosingTrade(t)} style={{
                padding: '10px 12px', background: 'var(--surface2)', border: '1px solid var(--border)',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between'
              }}>
                <div>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600 }}>{t.asset}</span>
                  <span style={{ marginLeft: 8, fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '2px 6px', background: t.direction === 'long' ? 'var(--green-dim)' : 'var(--red-dim)', color: t.direction === 'long' ? 'var(--green)' : 'var(--red)' }}>{t.direction}</span>
                </div>
                <div style={{ display: 'flex', gap: 12, fontSize: 10, color: 'var(--text-3)' }}>
                  <span>{elapsedMap[t.id] || '—'} elapsed</span>
                  <span style={{ color: 'var(--bronze)' }}>Close →</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RIGHT */}
      <div style={{ overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Open trades */}
        <div>
          <SectionLabel extra={openTrades.length ? `${openTrades.length} active` : ''}>Open Trades</SectionLabel>
          {openTrades.length === 0 ? (
            <div style={{ color: 'var(--text-3)', fontSize: 10, padding: 12, border: '1px solid var(--border)', letterSpacing: '0.06em' }}>
              No open trades. Use Open Trade to start one.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {openTrades.map(t => (
                <OpenTradeCard key={t.id} trade={t} elapsed={elapsedMap[t.id] || '—'} onClose={setClosingTrade} />
              ))}
            </div>
          )}
        </div>

        {/* Recent closed */}
        <div>
          <SectionLabel>Recently Closed</SectionLabel>
          {closedTrades.length === 0 ? (
            <div style={{ color: 'var(--text-3)', fontSize: 10, padding: 12, border: '1px solid var(--border)', letterSpacing: '0.06em' }}>No closed trades yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1, background: 'var(--border)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '50px 1fr 55px 80px 60px', padding: '6px 12px', background: 'var(--surface)', fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-3)' }}>
                <span>Asset</span><span>Closed</span><span>Dir</span><span>P&L</span><span>Dur</span>
              </div>
              {closedTrades.map(t => {
                const pnl = parseFloat(t.pnl) || 0
                return (
                  <div key={t.id} style={{ display: 'grid', gridTemplateColumns: '50px 1fr 55px 80px 60px', padding: '8px 12px', background: 'var(--surface2)', fontSize: 11 }}>
                    <span style={{ color: 'var(--text)', fontWeight: 500 }}>{t.asset}</span>
                    <span style={{ color: 'var(--text-3)', fontSize: 10 }}>{fmtDate(t.closed_at)}</span>
                    <span style={{ color: t.direction === 'long' ? 'var(--green)' : 'var(--red)', textTransform: 'uppercase', fontSize: 9 }}>{t.direction}</span>
                    <span style={{ color: pnl >= 0 ? 'var(--green)' : 'var(--red)' }}>{pnl >= 0 ? '+' : '-'}${Math.abs(pnl).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                    <span style={{ color: 'var(--text-3)', fontSize: 10 }}>{t.duration_label || '—'}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Status */}
        <div>
          <SectionLabel>Storage</SectionLabel>
          <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', padding: 12, fontSize: 10, color: 'var(--text-3)', letterSpacing: '0.06em', lineHeight: 1.8 }}>
            <div>✓ <span style={{ color: 'var(--green)' }}>Supabase DB</span> — trades stored with RLS</div>
            <div>✓ <span style={{ color: 'var(--green)' }}>Supabase Storage</span> — screenshots on CDN</div>
            <div>📊 {trades.filter(t => t.status === 'closed').length} closed · {openTrades.length} open · {user?.email}</div>
          </div>
        </div>
      </div>

      {/* Close modal */}
      {closingTrade && (
        <CloseModal
          trade={closingTrade}
          user={user}
          onClose={() => setClosingTrade(null)}
          onClosed={onTradeClosed}
        />
      )}
    </div>
  )
}
