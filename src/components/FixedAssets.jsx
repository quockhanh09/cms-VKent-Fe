import { useCallback, useEffect, useState } from 'react'
import { financeApi, fixedAssetsApi } from '../services/api'
import { moneyFmt, moneyParse } from '../utils/money'

const money = (v) => `${Number(v || 0).toLocaleString('vi-VN')} ₫`

const STATUS = {
  owned: { label: 'Sở hữu', className: 'badge-success' },
  mortgaged: { label: 'Thế chấp', className: 'badge-warning' },
}

const emptyForm = () => ({
  name: '',
  value: '',
  document_type_id: '',
  status: 'owned',
  location: '',
  note: '',
})

export default function FixedAssets() {
  const [assets, setAssets] = useState([])
  const [summary, setSummary] = useState({ total_value: 0, mortgaged_value: 0, count: 0 })
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [res, catRes] = await Promise.all([
        fixedAssetsApi.list(),
        financeApi.categories({ group_code: 'loai_chung_tu' }),
      ])
      setAssets(res.data || [])
      setSummary(res.summary || { total_value: 0, mortgaged_value: 0, count: 0 })
      setCategories((catRes.data || []).filter((c) => c.is_active !== false))
    } catch (e) {
      setError(e.message || 'Không tải được danh sách tài sản')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm())
    setMessage('')
    setFormOpen(true)
  }

  const openEdit = (asset) => {
    setEditing(asset)
    setForm({
      name: asset.name,
      value: String(asset.value),
      document_type_id: asset.document_type_id !== null && asset.document_type_id !== undefined ? String(asset.document_type_id) : '',
      status: asset.status || 'owned',
      location: asset.location || '',
      note: asset.note || '',
    })
    setMessage('')
    setFormOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    const value = Number(form.value)
    if (!form.name.trim() || !Number.isFinite(value) || value < 0) {
      setMessage('Vui lòng nhập tên tài sản và giá trị hợp lệ')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        value,
        document_type_id: form.document_type_id ? Number(form.document_type_id) : null,
        status: form.status,
        location: form.location || null,
        note: form.note || null,
      }
      if (editing) await fixedAssetsApi.update(editing.id, payload)
      else await fixedAssetsApi.create(payload)
      setFormOpen(false)
      setEditing(null)
      setForm(emptyForm())
      load()
    } catch (err) {
      setMessage(err.message || 'Lưu thất bại')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (asset) => {
    if (!confirm(`Xóa tài sản "${asset.name}"?`)) return
    try {
      await fixedAssetsApi.remove(asset.id)
      load()
    } catch (e) { alert(e.message) }
  }

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Tài sản cố định</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '4px 0 0' }}>
              Quản lý tài sản, giá trị, chứng từ/hồ sơ và trạng thái sở hữu.
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={openCreate}>+ Thêm tài sản</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginTop: 12 }}>
          <div className="card" style={{ margin: 0, padding: 12 }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tổng giá trị tài sản</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{money(summary.total_value)}</div>
          </div>
          <div className="card" style={{ margin: 0, padding: 12 }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Giá trị tài sản thế chấp</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{money(summary.mortgaged_value)}</div>
          </div>
          <div className="card" style={{ margin: 0, padding: 12 }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Số lượng tài sản</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{summary.count}</div>
          </div>
        </div>

        {error && <div style={{ color: 'var(--danger-text)', fontSize: 13, marginTop: 8 }}>{error}</div>}

        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Tên tài sản</th>
                <th style={{ textAlign: 'right' }}>Giá trị tài sản</th>
                <th>Trạng thái sở hữu</th>
                <th>Chứng từ / hồ sơ</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((asset) => (
                <tr key={asset.id}>
                  <td><strong>{asset.code}</strong></td>
                  <td>{asset.name}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{money(asset.value)}</td>
                  <td>
                    <span className={`badge ${STATUS[asset.status]?.className || 'badge-success'}`}>
                      {STATUS[asset.status]?.label || asset.status}
                    </span>
                  </td>
                  <td>{asset.document_type_name || '-'}</td>
                  <td>
                    <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => openEdit(asset)}>Sửa</button>
                    <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4, color: 'var(--danger-text)' }} onClick={() => handleDelete(asset)}>Xóa</button>
                  </td>
                </tr>
              ))}
              {assets.length === 0 && (
                <tr><td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 16 }}>Chưa có tài sản cố định nào</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
        <div className="modal-overlay" onClick={() => { if (!saving) setFormOpen(false) }}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640, width: '95%' }}>
            <div className="section-header" style={{ marginBottom: 12 }}>
              <h2 className="section-title" style={{ margin: 0 }}>{editing ? 'Sửa tài sản cố định' : 'Thêm tài sản cố định'}</h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Tên tài sản *</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Giá trị tài sản (₫) *</label>
                  <input required type="text" value={moneyFmt(form.value)} onChange={(e) => setForm({ ...form, value: moneyParse(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label>Trạng thái sở hữu</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="owned">Sở hữu</option>
                    <option value="mortgaged">Thế chấp</option>
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Chứng từ / hồ sơ (loại chứng từ)</label>
                  <select value={form.document_type_id} onChange={(e) => setForm({ ...form, document_type_id: e.target.value })}>
                    <option value="">-- Không chọn --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}{c.code ? ` (${c.code})` : ''}</option>
                    ))}
                  </select>
                  {categories.length === 0 && (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                      Chưa có danh mục. Vui lòng thêm tại Danh mục &gt; Loại chứng từ / Hồ sơ.
                    </div>
                  )}
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Vị trí / nơi lưu trữ</label>
                  <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Ghi chú</label>
                  <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                </div>
              </div>

              {message && <div style={{ marginTop: 10, fontSize: 13, color: 'var(--danger-text)' }}>{message}</div>}

              <div className="form-actions" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setFormOpen(false)} disabled={saving}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}