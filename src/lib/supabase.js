import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Check your .env file.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// ── AUTH HELPERS
export const signInWithGoogle = () =>
  supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin }
  })

export const signOut = () => supabase.auth.signOut()

// ── TRADE HELPERS
export const formatDuration = (openedAt, closedAt) => {
  if (!openedAt || !closedAt) return '—'
  const mins = Math.floor((new Date(closedAt) - new Date(openedAt)) / 60000)
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60), rm = mins % 60
  if (h < 24) return `${h}h${rm ? ` ${rm}m` : ''}`
  const d = Math.floor(h / 24), rh = h % 24
  return `${d}d${rh ? ` ${rh}h` : ''}`
}

export const getElapsed = (openedAt) => {
  if (!openedAt) return '—'
  const mins = Math.floor((Date.now() - new Date(openedAt)) / 60000)
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60), rm = mins % 60
  if (h < 24) return `${h}h${rm ? ` ${rm}m` : ''}`
  const d = Math.floor(h / 24), rh = h % 24
  return `${d}d${rh ? ` ${rh}h` : ''}`
}

export const fmtDate = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleDateString('en-CA') + ' ' +
    d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

export const genTradeRef = (count) => {
  const year = new Date().getFullYear()
  return `TRD-${year}-${String(count).padStart(3, '0')}`
}

// ── UPLOAD SCREENSHOT
export const uploadScreenshot = async (file, userId, type) => {
  const ext = file.name.split('.').pop()
  const path = `${userId}/${type}_${Date.now()}.${ext}`
  const { error } = await supabase.storage
    .from('screenshots')
    .upload(path, file, { cacheControl: '3600', upsert: false })
  if (error) throw error
  const { data } = supabase.storage.from('screenshots').getPublicUrl(path)
  // For private buckets we use signed URLs
  const { data: signed } = await supabase.storage
    .from('screenshots')
    .createSignedUrl(path, 60 * 60 * 24 * 365) // 1 year
  return { url: signed?.signedUrl || data.publicUrl, path }
}

// ── TRADES API
export const tradesApi = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('trades')
      .select('*')
      .order('opened_at', { ascending: false })
    if (error) throw error
    return data
  },

  openTrade: async (payload) => {
    const { data, error } = await supabase
      .from('trades')
      .insert([payload])
      .select()
      .single()
    if (error) throw error
    return data
  },

  closeTrade: async (id, payload) => {
    const { data, error } = await supabase
      .from('trades')
      .update({ ...payload, status: 'closed', updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  },

  deleteTrade: async (id) => {
    const { error } = await supabase.from('trades').delete().eq('id', id)
    if (error) throw error
  },

  getAnalytics: (trades, period) => {
    const now = new Date()
    let cutoff = null
    if (period === '1D') cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    else if (period === '7D') cutoff = new Date(now - 7 * 86400000)
    else if (period === 'MTD') cutoff = new Date(now.getFullYear(), now.getMonth(), 1)
    else if (period === '3M') cutoff = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate())

    const closed = trades.filter(t => {
      if (t.status !== 'closed') return false
      if (cutoff) return new Date(t.opened_at) >= cutoff
      return true
    })

    if (!closed.length) return {
      stats: { totalPnl: 0, winRate: 0, avgWin: 0, avgLoss: 0, totalTrades: 0, wins: 0, losses: 0, profitFactor: 0, expectancy: 0, avgDuration: '—' },
      equityCurve: [], dailyPnl: []
    }

    const wins = closed.filter(t => t.result === 'win')
    const losses = closed.filter(t => t.result === 'loss')
    const tp = closed.reduce((s, t) => s + (parseFloat(t.pnl) || 0), 0)
    const tw = wins.reduce((s, t) => s + (parseFloat(t.pnl) || 0), 0)
    const tl = Math.abs(losses.reduce((s, t) => s + (parseFloat(t.pnl) || 0), 0))

    // Equity curve
    const sorted = [...closed].sort((a, b) => new Date(a.opened_at) - new Date(b.opened_at))
    let cum = 0
    const equityCurve = sorted.map(t => {
      cum += parseFloat(t.pnl) || 0
      return { date: t.opened_at?.substring(0, 10), value: Math.round(cum * 100) / 100 }
    })

    // Daily PnL
    const dm = {}
    closed.forEach(t => {
      const d = t.opened_at?.substring(0, 10)
      dm[d] = (dm[d] || 0) + (parseFloat(t.pnl) || 0)
    })
    const dailyPnl = Object.keys(dm).sort().map(d => ({ date: d, pnl: Math.round(dm[d] * 100) / 100 }))

    // Avg duration
    const durMins = closed
      .filter(t => t.duration_mins)
      .map(t => t.duration_mins)
    const avgMins = durMins.length ? Math.round(durMins.reduce((s, x) => s + x, 0) / durMins.length) : 0
    const avgDuration = avgMins < 60 ? `${avgMins}m` :
      `${Math.floor(avgMins / 60)}h${avgMins % 60 ? ` ${avgMins % 60}m` : ''}`

    return {
      stats: {
        totalPnl: Math.round(tp * 100) / 100,
        winRate: wins.length / closed.length * 100,
        avgWin: wins.length ? tw / wins.length : 0,
        avgLoss: losses.length ? tl / losses.length : 0,
        totalTrades: closed.length,
        wins: wins.length, losses: losses.length,
        profitFactor: tl ? Math.round(tw / tl * 100) / 100 : 0,
        expectancy: Math.round(tp / closed.length * 100) / 100,
        avgDuration
      },
      equityCurve,
      dailyPnl
    }
  }
}
