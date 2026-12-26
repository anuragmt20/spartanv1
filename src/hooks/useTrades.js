import { useState, useEffect, useCallback } from 'react'
import { tradesApi, supabase } from '../lib/supabase'

export const useTrades = (user) => {
  const [trades, setTrades] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchTrades = useCallback(async () => {
    if (!user) return
    try {
      setLoading(true)
      const data = await tradesApi.getAll()
      setTrades(data || [])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => { fetchTrades() }, [fetchTrades])

  // Real-time subscription
  useEffect(() => {
    if (!user) return
    const channel = supabase
      .channel('trades-changes')
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'trades',
        filter: `user_id=eq.${user.id}`
      }, () => fetchTrades())
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [user, fetchTrades])

  return { trades, setTrades, loading, error, refetch: fetchTrades }
}
