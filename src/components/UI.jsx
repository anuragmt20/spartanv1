import React from 'react'

// ── TOAST
let toastTimer = null
export const showToast = (msg, type = '') => {
  const el = document.getElementById('spartans-toast')
  if (!el) return
  el.textContent = msg
  el.className = `s-toast s-toast-visible ${type}`
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('s-toast-visible'), 3500)
}

export const Toast = () => (
  <>
    <style>{`
      .s-toast{position:fixed;bottom:24px;right:24px;background:var(--surface2);border:1px solid var(--border);padding:12px 16px;font-size:11px;color:var(--text-2);z-index:9999;opacity:0;transition:opacity 0.2s;pointer-events:none;max-width:320px;font-family:var(--font-mono);}
      .s-toast-visible{opacity:1;}
      .s-toast.success{border-color:var(--green);color:var(--green);}
      .s-toast.error{border-color:var(--red);color:var(--red);}
      .s-toast.warn{border-color:var(--amber);color:var(--amber);}
    `}</style>
    <div id="spartans-toast" className="s-toast" />
  </>
)

// ── SPINNER
export const Spinner = ({ size = 10, color = 'var(--bronze)' }) => (
  <span style={{
    display: 'inline-block', width: size, height: size,
    border: `1px solid var(--border2)`, borderTopColor: color,
    borderRadius: '50%', animation: 'spin 0.7s linear infinite',
    marginRight: 6, verticalAlign: 'middle', flexShrink: 0
  }} />
)

// ── FIELD
export const Field = ({ label, children, required }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
    <label style={{ fontSize: 9, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-3)' }}>
      {label}{required && <span style={{ color: 'var(--red)', marginLeft: 4 }}>*</span>}
    </label>
    {children}
  </div>
)

// ── INPUT
export const Input = ({ style, ...props }) => (
  <input style={{
    background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)',
    fontFamily: 'var(--font-mono)', fontSize: 12, padding: '8px 10px', outline: 'none',
    width: '100%', transition: 'border-color 0.15s', WebkitAppearance: 'none',
    ...style
  }} {...props}
  onFocus={e => e.target.style.borderColor = 'var(--bronze-dim)'}
  onBlur={e => e.target.style.borderColor = 'var(--border)'}
  />
)

// ── SELECT
export const Select = ({ style, ...props }) => (
  <select style={{
    background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)',
    fontFamily: 'var(--font-mono)', fontSize: 12, padding: '8px 28px 8px 10px', outline: 'none',
    width: '100%', transition: 'border-color 0.15s', WebkitAppearance: 'none', appearance: 'none',
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%235c5b58'/%3E%3C/svg%3E")`,
    backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
    ...style
  }} {...props} />
)

// ── TEXTAREA
export const Textarea = ({ style, ...props }) => (
  <textarea style={{
    background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)',
    fontFamily: 'var(--font-mono)', fontSize: 12, padding: '8px 10px', outline: 'none',
    width: '100%', resize: 'vertical', minHeight: 56, transition: 'border-color 0.15s',
    ...style
  }} {...props}
  onFocus={e => e.target.style.borderColor = 'var(--bronze-dim)'}
  onBlur={e => e.target.style.borderColor = 'var(--border)'}
  />
)

// ── BUTTON PRIMARY
export const BtnPrimary = ({ loading, children, style, ...props }) => (
  <button style={{
    background: 'var(--bronze)', color: '#0d0d0e', border: 'none',
    fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.15em',
    textTransform: 'uppercase', fontWeight: 500, padding: '12px 20px',
    cursor: props.disabled ? 'not-allowed' : 'pointer', width: '100%',
    opacity: props.disabled ? 0.4 : 1, display: 'flex', alignItems: 'center',
    justifyContent: 'center', gap: 6, transition: 'opacity 0.15s', ...style
  }} {...props}>
    {loading && <Spinner size={10} color="#0d0d0e" />}
    {children}
  </button>
)

// ── BUTTON SECONDARY
export const BtnSecondary = ({ children, style, ...props }) => (
  <button style={{
    background: 'none', border: '1px solid var(--border)', color: 'var(--text-3)',
    fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.12em',
    textTransform: 'uppercase', padding: 8, cursor: 'pointer', width: '100%',
    transition: 'all 0.15s', ...style
  }} {...props}>{children}</button>
)

// ── SECTION LABEL
export const SectionLabel = ({ children, extra }) => (
  <div style={{
    fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--text-3)',
    marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8
  }}>
    {children}
    {extra && <span style={{ color: 'var(--amber)', fontSize: 9 }}>{extra}</span>}
    <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
  </div>
)

// ── UPLOAD ZONE
export const UploadZone = ({ uploaded, label, icon = '⬆', onChange, uploading }) => (
  <div style={{
    border: `1px ${uploaded ? 'solid' : 'dashed'} ${uploaded ? 'var(--green)' : 'var(--border2)'}`,
    padding: 14, textAlign: 'center', cursor: 'pointer',
    background: uploaded ? 'var(--green-dim)' : 'transparent',
    color: uploaded ? 'var(--green)' : uploading ? 'var(--amber)' : 'var(--text-3)',
    fontSize: 10, letterSpacing: '0.08em', position: 'relative', overflow: 'hidden',
    transition: 'all 0.15s'
  }}>
    <input type="file" accept="image/*" onChange={onChange}
      style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }} />
    <div style={{ fontSize: 16, marginBottom: 4 }}>
      {uploading ? <Spinner size={14} /> : uploaded ? '✓' : icon}
    </div>
    {uploading ? 'Uploading to Supabase...' : label}
  </div>
)

// ── DIRECTION TOGGLE
export const DirectionToggle = ({ value, onChange }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: '1px solid var(--border)' }}>
    {['long', 'short'].map(d => (
      <button key={d} onClick={() => onChange(d)} style={{
        background: value === d ? (d === 'long' ? 'var(--green-dim)' : 'var(--red-dim)') : 'none',
        border: 'none', color: value === d ? (d === 'long' ? 'var(--green)' : 'var(--red)') : 'var(--text-3)',
        fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase',
        padding: 9, cursor: 'pointer', transition: 'all 0.15s'
      }}>{d}</button>
    ))}
  </div>
)

// ── PHASE BADGE
export const PhaseBadge = ({ status, result }) => {
  const cfg = status === 'open'
    ? { bg: 'var(--amber-dim)', color: 'var(--amber)', label: 'Open' }
    : result === 'win' ? { bg: 'var(--green-dim)', color: 'var(--green)', label: 'Win' }
    : result === 'loss' ? { bg: 'var(--red-dim)', color: 'var(--red)', label: 'Loss' }
    : { bg: 'var(--surface3)', color: 'var(--text-3)', label: 'Closed' }
  return (
    <span style={{
      fontSize: 9, letterSpacing: '0.12em', textTransform: 'uppercase',
      padding: '3px 8px', fontWeight: 500, background: cfg.bg, color: cfg.color
    }}>{cfg.label}</span>
  )
}

// ── META GRID
export const MetaGrid = ({ cells }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, background: 'var(--border)' }}>
    {cells.map((c, i) => (
      <div key={i} style={{ background: 'var(--surface2)', padding: '10px 12px' }}>
        <div style={{ fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-3)', marginBottom: 3 }}>{c.label}</div>
        <div style={{ fontSize: 12, fontWeight: 500, color: c.color || 'var(--text)' }}>{c.value}</div>
      </div>
    ))}
  </div>
)

// ── SCREENSHOT FRAME
export const ScreenshotFrame = ({ url, label, pending }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      fontSize: 9, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-3)'
    }}>
      <span>{label}</span>
      {url && <a href={url} target="_blank" rel="noreferrer"
        style={{ color: 'var(--bronze-dim)', textDecoration: 'none', fontSize: 9, letterSpacing: '0.06em' }}>
        Open ↗
      </a>}
    </div>
    <div onClick={() => url && window.open(url, '_blank')} style={{
      background: 'var(--surface3)',
      border: `1px ${pending && !url ? 'dashed' : 'solid'} ${url ? 'var(--border)' : pending ? 'rgba(224,168,74,0.3)' : 'var(--border)'}`,
      aspectRatio: '16/9', display: 'flex', alignItems: 'center', justifyContent: 'center',
      overflow: 'hidden', position: 'relative', cursor: url ? 'pointer' : 'default',
      transition: 'border-color 0.15s'
    }}>
      {url ? (
        <div style={{
          width: '100%', height: '100%',
          background: 'repeating-linear-gradient(45deg,var(--surface2),var(--surface2) 3px,var(--surface3) 3px,var(--surface3) 14px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <span style={{ color: 'var(--bronze)', fontSize: 10, background: 'rgba(13,13,14,0.75)', padding: '4px 10px', letterSpacing: '0.08em' }}>
            Click to view ↗
          </span>
        </div>
      ) : (
        <span style={{ color: pending ? 'var(--amber)' : 'var(--text-3)', fontSize: 10, letterSpacing: '0.08em' }}>
          {pending ? '⏳ Awaiting close' : 'No screenshot'}
        </span>
      )}
    </div>
  </div>
)

// ── ASSETS LIST
export const ASSETS = [
  'BTC','ETH','SOL','ARB','OP','AVAX','BNB','MATIC','DOGE','LINK',
  'UNI','AAVE','APT','SUI','INJ','TIA','SEI','JUP','WIF','PEPE',
  'BONK','TON','XRP','LTC','NEAR','FTM','DOT','ADA','ATOM','MKR',
  'SNX','CRV','GMX','DYDX','PYTH','EIGEN','ENA','ETHFI','W'
]
