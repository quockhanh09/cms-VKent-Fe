import { useEffect, useState } from 'react'
import { auditApi } from '../services/api'

export default function ChangeHistoryToast() {
  const [items, setItems] = useState([])
  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const res = await auditApi.list({ limit: 5 })
        if (mounted) setItems(res.data || [])
      } catch {}
    }
    load()
    const id = setInterval(load, 15000)
    return () => { mounted = false; clearInterval(id) }
  }, [])
  if (!items.length) return null
  return (
    <div style={{ position: 'fixed', bottom: 16, left: 16, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 320 }}>
      {items.slice(0, 3).map((l) => (
        <div key={l.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: 10, fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,.15)' }}>
          <strong>{l.action}</strong> {l.resource} {l.resource_id && `#${l.resource_id}`}
        </div>
      ))}
    </div>
  )
}
