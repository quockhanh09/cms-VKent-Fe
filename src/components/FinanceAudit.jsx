import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { financeApi } from '../services/api'

const CURRENCY = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })

export default function FinanceAudit({ searchQuery, theme }) {
  const { hasPermission } = useAuth()
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await financeApi.audit({ limit: 200 })
      setEntries(res.data || [])
    } catch (e) { console.error(e) } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [searchQuery])

  const fmt = (v) => CURRENCY.format(Number(v || 0))
  const fmtDate = (v) => v ? new Date(v).toLocaleString('vi-VN') : '-'

  const summarize = (e) => {
    try {
      const before = e.before_data ? JSON.parse(e.before_data) : null
      const after = e.after_data ? JSON.parse(e.after_data) : null
      const changes = []
      const keys = new Set([...(before ? Object.keys(before) : []), ...(after ? Object.keys(after) : [])])
      for (const k of keys) {
        if (before && after && before[k] !== after[k]) changes.push(`${k}: ${before[k]} → ${after[k]}`)
      }
      return changes.length ? changes.join('; ') : (e.action || 'thay đổi')
    } catch (err) { return e.action || 'thay đổi' }
  }

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div className="card">
      <div className="section-header">
        <h2 className="section-title">Nhật ký sửa đổi</h2>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
          Ghi nhận mọi chỉnh sửa từ Dự toán, Thu - chi, Số dư đầu kỳ - cuối kỳ (mã phiếu, người thực hiện, thời gian, mục, trước/sau, lý do).
        </p>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Mã phiếu / Nguồn</th><th>Mục</th><th>Hành động</th><th>Người thực hiện</th><th>Thời gian</th><th>Nội dung thay đổi (Trước → Sau)</th><th>Lý do</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={`${e.resource}:${e.resource_id}:${e.changed_at}`}>
                <td><strong>{e.resource_id || '-'}</strong> <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{e.resource}</span></td>
                <td>{e.resource === 'budget' ? 'Dự toán' : e.resource === 'transaction' ? 'Thu - chi' : e.resource === 'period' ? 'Chốt kỳ' : 'Số dư đầu kỳ'}</td>
                <td><span className="badge badge-secondary">{e.action}</span></td>
                <td>{e.changed_by_name || '-'}</td>
                <td>{fmtDate(e.changed_at)}</td>
                <td>{summarize(e)}</td>
                <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{e.reason || '(chưa có)'}</td>
              </tr>
            ))}
            {entries.length === 0 && <tr><td colSpan="7" style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 16 }}>Chưa có bản ghi sửa đổi</td></tr>}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
        Lý do sửa đổi là bắt buộc nhập thủ công khi sửa; mọi PATCH/PUT phiếu hoặc số dư đều lưu snapshot before / after.
      </p>
    </div>
  )
}
