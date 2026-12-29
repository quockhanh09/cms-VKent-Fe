import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { staffApi, hrApi, auditApi } from '../services/api'

const LANG = {
  vi: {
    title: 'Quản lý nhân sự',
    add: '+ Thêm nhân sự',
    search: 'Tìm kiếm...',
    name: 'Họ và tên',
    role: 'Chức vụ',
    dept: 'Phòng ban',
    email: 'Email',
    phone: 'Số điện thoại',
    status: 'Trạng thái',
    action: 'Thao tác',
    edit: 'Sửa',
    delete: 'Xóa',
    view: 'Xem chi tiết',
    personal: 'Thông tin cá nhân',
    work: 'Thông tin công việc',
    contract: 'Hợp đồng',
    attendance: 'Chấm công',
    leave: 'Nghỉ phép',
    insurance: 'Bảo hiểm / Thuế / Ngân hàng',
    assets: 'Tài sản',
    docs: 'Hồ sơ / Tài liệu',
    reports: 'Báo cáo',
    save: 'Lưu',
    cancel: 'Hủy',
    tenure: 'Thâm niên',
    contractExpiry: 'Hạn hợp đồng',
    leaveBalance: 'Số dư phép',
    total: 'Tổng nhân sự',
    expiring: 'Hạn hợp đồng 30 ngày tới',
    byDept: 'Theo phòng ban',
    byStatus: 'Theo trạng thái',
    addStaff: 'Thêm nhân sự',
    editStaff: 'Sửa nhân sự',
    username: 'Tên đăng nhập',
    password: 'Mật khẩu',
    emailC: 'Email',
    insuranceNo: 'Mã bảo hiểm',
    taxId: 'MST (Thuế)',
    bankAccount: 'Số tài khoản',
    bankName: 'Ngân hàng',
    startDate: 'Ngày bắt đầu',
    endDate: 'Ngày kết thúc',
    leaveType: 'Loại nghỉ',
    leaveDays: 'Số ngày',
    reason: 'Lý do',
    workDate: 'Ngày chấm công',
    checkIn: 'Check-in',
    checkOut: 'Check-out',
    assetName: 'Tên tài sản',
    assetCode: 'Mã tài sản',
    handoverDate: 'Ngày bàn giao',
    returnDate: 'Ngày nhận lại',
    documentName: 'Tên tài liệu',
    docType: 'Loại tài liệu',
    upload: 'Tải lên',
    export: 'Xuất Excel/CSV',
    importExcel: 'Nhập Excel',
    langVi: 'Tiếng Việt',
    langKo: 'Tiếng Hàn',
    noData: 'Không có dữ liệu',
    yes: 'Có',
    no: 'Không',
    employee: 'Nhân sự',
    saveSuccess: 'Lưu thành công',
    saveFail: 'Lưu thất bại',
  },
  ko: {
    title: '인사 관리',
    add: '+ 직원 추가',
    search: '검색...',
    name: '이름',
    role: '직책',
    dept: '부서',
    email: '이메일',
    phone: '전화번호',
    status: '상태',
    action: '작업',
    edit: '수정',
    delete: '삭제',
    view: '상세 보기',
    personal: '개인 정보',
    work: '업무 정보',
    contract: '계약',
    attendance: '출결',
    leave: '휴가',
    insurance: '보험 / 세금 / 은행',
    assets: '자산',
    docs: '문서',
    reports: '보고서',
    save: '저장',
    cancel: '취소',
    tenure: '근속 기간',
    contractExpiry: '계약 만료일',
    leaveBalance: '휴가 잔여일',
    total: '전체 직원',
    expiring: '30일 내 계약 만료',
    byDept: '부서별',
    byStatus: '상태별',
    addStaff: '직원 추가',
    editStaff: '직원 수정',
    username: '아이디',
    password: '비밀번호',
    emailC: '이메일',
    insuranceNo: '보험 번호',
    taxId: '세금 ID',
    bankAccount: '계좌 번호',
    bankName: '은행',
    startDate: '시작일',
    endDate: '종료일',
    leaveType: '휴가 유형',
    leaveDays: '일수',
    reason: '사유',
    workDate: '출결 날짜',
    checkIn: '체크인',
    checkOut: '체크아웃',
    assetName: '자산 이름',
    assetCode: '자산 코드',
    handoverDate: '인수일',
    returnDate: '반납일',
    documentName: '문서 이름',
    docType: '문서 유형',
    upload: '업로드',
    export: '내보내기',
    importExcel: 'Excel 가져오기',
    langVi: '베트남어',
    langKo: '한국어',
    noData: '데이터 없음',
    yes: '예',
    no: '아니오',
    employee: '직원',
    saveSuccess: '저장 성공',
    saveFail: '저장 실패',
  },
}

export default function HRView({ searchQuery }) {
  const { hasPermission } = useAuth()
  const [lang, setLang] = useState('vi')
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ full_name: '', role: '', dept: '', email: '', phone: '', status: 'Thử việc' })
  const [saving, setSaving] = useState(false)
  const [detail, setDetail] = useState(null)
  const [tab, setTab] = useState('personal')
  const [contractForm, setContractForm] = useState({ staff_id: '', contract_type: 'full_time', start_date: '', end_date: '' })
  const [attendanceForm, setAttendanceForm] = useState({ staff_id: '', work_date: '', check_in: '', check_out: '' })
  const [leaveForm, setLeaveForm] = useState({ staff_id: '', leave_type: 'annual', start_date: '', end_date: '', reason: '' })
  const [assetForm, setAssetForm] = useState({ staff_id: '', asset_name: '', asset_code: '', handover_date: '' })
  const [report, setReport] = useState(null)
  const [history, setHistory] = useState([])
  const t = LANG[lang]

  const load = async () => {
    try {
      const data = await staffApi.list()
      setStaff(data.data || [])
      const h = await auditApi.list({ resource: 'hr', limit: 5 })
      setHistory(h.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const loadReport = async () => {
    try {
      const data = await hrApi.report()
      setReport(data.data || null)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = staff.filter(
    (s) =>
      !searchQuery ||
      s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.dept || '').toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!form.full_name.trim()) return
    setSaving(true)
    try {
      await staffApi.create({
        full_name: form.full_name,
        role: form.role,
        dept: form.dept,
        email: form.email,
        phone: form.phone,
        status: form.status,
      })
      setForm({ full_name: '', role: '', dept: '', email: '', phone: '', status: 'Thử việc' })
      setShowModal(false)
      alert('Thêm nhân sự thành công')
      load()
    } catch (err) {
      alert(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleView = async (id) => {
    try {
      const data = await hrApi.detail(id)
      setDetail(data.data)
      setTab('personal')
    } catch (err) {
      alert(err.message)
    }
  }

  const handleSaveContract = async (e) => {
    e.preventDefault()
    try {
      await hrApi.createContract(contractForm)
      setContractForm({ staff_id: '', contract_type: 'full_time', start_date: '', end_date: '' })
      loadReport()
    } catch (err) {
      alert(err.message)
    }
  }

  const handleSaveLeave = async (e) => {
    e.preventDefault()
    try {
      await hrApi.createLeave(leaveForm)
      setLeaveForm({ staff_id: '', leave_type: 'annual', start_date: '', end_date: '', reason: '' })
    } catch (err) {
      alert(err.message)
    }
  }

  const handleSaveAsset = async (e) => {
    e.preventDefault()
    if (!detail) return
    try {
      await hrApi.createAsset({ staff_id: detail.id, ...assetForm })
      setAssetForm({ staff_id: '', asset_name: '', asset_code: '', handover_date: '' })
    } catch (err) {
      alert(err.message)
    }
  }

  const handleSaveAttendance = async (e) => {
    e.preventDefault()
    if (!detail) return
    try {
      await hrApi.createAttendance({ staff_id: detail.id, ...attendanceForm })
      setAttendanceForm({ staff_id: '', work_date: '', check_in: '', check_out: '' })
      loadReport()
    } catch (err) {
      alert(err.message)
    }
  }

  const handleExport = () => {
    window.open(hrApi.export())
  }

  const handleUploadDoc = async (e) => {
    const file = e.target.files[0]
    if (!file || !detail) return
    const formData = new FormData()
    formData.append('file', file)
    formData.append('staff_id', detail.id)
    formData.append('document_name', file.name)
    try {
      await hrApi.uploadDocument(formData)
      load()
    } catch (err) {
      alert(err.message)
    }
  }

  if (loading) return <div className="card">Đang tải...</div>

  const staffById = (id) => staff.find((s) => s.id === id)

  return (
    <div className="card">
      <div className="section-header" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h2 className="section-title">{t.title} ({staff.length})</h2>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => setLang(lang === 'vi' ? 'ko' : 'vi')}
          >
            {lang === 'vi' ? '한국어' : 'Tiếng Việt'}
          </button>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn-secondary" onClick={handleExport}>
            {t.export}
          </button>
          {hasPermission('users.create') && (
            <button type="button" className="btn-primary" onClick={() => setShowModal(true)}>
              {t.add}
            </button>
          )}
        </div>
      </div>

      <input
        type="text"
        placeholder={t.search}
        value={searchQuery || ''}
        style={{ width: '100%', padding: '8px 12px', marginBottom: 12, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
        onChange={(e) => {}}
      />

      <div style={{ display: 'flex', gap: 4, marginBottom: 12, flexWrap: 'wrap' }}>
        {[
          ['personal', t.personal],
          ['work', t.work],
          ['contract', t.contract],
          ['attendance', t.attendance],
          ['leave', t.leave],
          ['insurance', t.insurance],
          ['assets', t.assets],
          ['docs', t.docs],
          ['reports', t.reports],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={tab === key ? 'btn-primary' : 'btn-secondary'}
            style={{ padding: '6px 12px', fontSize: 12 }}
            onClick={() => {
              setTab(key)
              if (key === 'reports') loadReport()
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'personal' || tab === 'work' || tab === 'contract' || tab === 'attendance' || tab === 'leave' || tab === 'insurance' || tab === 'assets' || tab === 'docs' ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t.name}</th>
                <th>{t.role}</th>
                <th>{t.dept}</th>
                <th>{t.email}</th>
                <th>{t.phone}</th>
                <th>{t.status}</th>
                <th>{t.action}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.full_name}</strong></td>
                  <td>{s.role || '-'}</td>
                  <td>{s.dept || '-'}</td>
                  <td>{s.email || '-'}</td>
                  <td>{s.phone || '-'}</td>
                  <td>
                    <span className={`badge ${s.status === 'Đang làm việc' ? 'badge-success' : 'badge-warning'}`}>
                      {s.status}
                    </span>
                  </td>
                  <td>
                    <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => handleView(s.id)}>
                      {t.view}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {tab === 'reports' && report && (
        <div>
          <div className="grid-2" style={{ marginBottom: 12 }}>
            <div className="card">
              <div className="stat-value">{report.total_staff}</div>
              <div className="stat-meta">{t.total}</div>
            </div>
            <div className="card">
              <div className="stat-value">{report.expiring_contracts?.length || 0}</div>
              <div className="stat-meta">{t.expiring}</div>
            </div>
          </div>
          <div className="card" style={{ marginBottom: 12 }}>
            <h3 style={{ margin: '0 0 8px' }}>{t.byDept}</h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>{t.dept}</th><th>{t.total}</th></tr></thead>
                <tbody>
                  {report.by_dept?.map((d) => (
                    <tr key={d.dept}>
                      <td>{d.dept || '-'}</td>
                      <td>{d.cnt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="card">
            <h3 style={{ margin: '0 0 8px' }}>{t.expiring}</h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>{t.name}</th><th>{t.contractExpiry}</th></tr></thead>
                <tbody>
                  {report.expiring_contracts?.map((c) => (
                    <tr key={c.id}>
                      <td>{c.full_name}</td>
                      <td>{c.end_date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div style={{ position: 'fixed', bottom: 16, left: 16, zIndex: 9999, maxWidth: 320, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {history.slice(0, 3).map((h) => (
          <div key={h.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: 10, fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,.15)' }}>
            <strong>{h.action}</strong> {h.resource} {h.resource_id}
          </div>
        ))}
      </div>

      {detail && (
        <div className="modal-overlay" onClick={() => setDetail(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 720, maxHeight: '85vh', overflow: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>{detail.full_name}</h3>
              <button type="button" className="btn-secondary" onClick={() => setDetail(null)}>✕</button>
            </div>

            <div style={{ display: 'flex', gap: 4, marginBottom: 12, flexWrap: 'wrap' }}>
              {[
                ['personal', t.personal],
                ['contract', t.contract],
                ['attendance', t.attendance],
                ['leave', t.leave],
                ['assets', t.assets],
                ['docs', t.docs],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={tab === key ? 'btn-primary' : 'btn-secondary'}
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => setTab(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'personal' && (
              <div>
                <div className="form-group">
                  <label>{t.name}</label>
                  <input value={detail.full_name || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>{t.role}</label>
                  <input value={detail.role || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>{t.dept}</label>
                  <input value={detail.dept || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>{t.emailC}</label>
                  <input value={detail.email || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>{t.phone}</label>
                  <input value={detail.phone || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>{t.insuranceNo}</label>
                  <input value={detail.insurance_no || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>{t.taxId}</label>
                  <input value={detail.tax_id || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>{t.bankAccount}</label>
                  <input value={detail.bank_account || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>{t.bankName}</label>
                  <input value={detail.bank_name || ''} readOnly />
                </div>
              </div>
            )}

            {tab === 'contract' && (
              <div>
                <form onSubmit={handleSaveContract} style={{ marginBottom: 12 }}>
                  <div className="form-group">
                    <label>{t.startDate}</label>
                    <input type="date" value={contractForm.start_date} onChange={(e) => setContractForm({ ...contractForm, start_date: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>{t.endDate}</label>
                    <input type="date" value={contractForm.end_date} onChange={(e) => setContractForm({ ...contractForm, end_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>{t.contractType}</label>
                    <select value={contractForm.contract_type} onChange={(e) => setContractForm({ ...contractForm, contract_type: e.target.value })}>
                      <option value="full_time">Full-time</option>
                      <option value="part_time">Part-time</option>
                      <option value="contract">Contract</option>
                      <option value="intern">Intern</option>
                    </select>
                  </div>
                  {hasPermission('users.create') && <button type="submit" className="btn-primary">{t.save}</button>}
                </form>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>{t.startDate}</th><th>{t.endDate}</th><th>{t.contractType}</th></tr></thead>
                    <tbody>
                      {detail.contracts?.map((c) => (
                        <tr key={c.id}>
                          <td>{c.start_date}</td>
                          <td>{c.end_date || '-'}</td>
                          <td>{c.contract_type}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'attendance' && (
              <div>
                <form onSubmit={handleSaveAttendance} style={{ marginBottom: 12 }}>
                  <div className="form-group">
                    <label>{t.workDate}</label>
                    <input type="date" value={attendanceForm.work_date} onChange={(e) => setAttendanceForm({ ...attendanceForm, work_date: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>{t.checkIn}</label>
                    <input type="time" value={attendanceForm.check_in} onChange={(e) => setAttendanceForm({ ...attendanceForm, check_in: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>{t.checkOut}</label>
                    <input type="time" value={attendanceForm.check_out} onChange={(e) => setAttendanceForm({ ...attendanceForm, check_out: e.target.value })} />
                  </div>
                  {hasPermission('users.create') && <button type="submit" className="btn-primary">{t.save}</button>}
                </form>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>{t.workDate}</th><th>{t.checkIn}</th><th>{t.checkOut}</th></tr></thead>
                    <tbody>
                      {detail.attendance?.map((a) => (
                        <tr key={a.id}>
                          <td>{a.work_date}</td>
                          <td>{a.check_in || '-'}</td>
                          <td>{a.check_out || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'leave' && (
              <div>
                <form onSubmit={handleSaveLeave} style={{ marginBottom: 12 }}>
                  <div className="form-group">
                    <label>{t.leaveType}</label>
                    <select value={leaveForm.leave_type} onChange={(e) => setLeaveForm({ ...leaveForm, leave_type: e.target.value })}>
                      <option value="annual">Annual</option>
                      <option value="sick">Sick</option>
                      <option value="unpaid">Unpaid</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>{t.startDate}</label>
                    <input type="date" value={leaveForm.start_date} onChange={(e) => setLeaveForm({ ...leaveForm, start_date: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>{t.endDate}</label>
                    <input type="date" value={leaveForm.end_date} onChange={(e) => setLeaveForm({ ...leaveForm, end_date: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>{t.reason}</label>
                    <input value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} />
                  </div>
                  {hasPermission('users.create') && <button type="submit" className="btn-primary">{t.save}</button>}
                </form>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>{t.leaveType}</th><th>{t.startDate}</th><th>{t.endDate}</th><th>{t.leaveDays}</th><th>{t.status}</th></tr></thead>
                    <tbody>
                      {detail.leaves?.map((l) => (
                        <tr key={l.id}>
                          <td>{l.leave_type}</td>
                          <td>{l.start_date}</td>
                          <td>{l.end_date}</td>
                          <td>{l.days}</td>
                          <td>{l.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'assets' && (
              <div>
                <form onSubmit={handleSaveAsset} style={{ marginBottom: 12 }}>
                  <div className="form-group">
                    <label>{t.assetName}</label>
                    <input value={assetForm.asset_name} onChange={(e) => setAssetForm({ ...assetForm, asset_name: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>{t.assetCode}</label>
                    <input value={assetForm.asset_code} onChange={(e) => setAssetForm({ ...assetForm, asset_code: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>{t.handoverDate}</label>
                    <input type="date" value={assetForm.handover_date} onChange={(e) => setAssetForm({ ...assetForm, handover_date: e.target.value })} />
                  </div>
                  {hasPermission('users.create') && <button type="submit" className="btn-primary">{t.save}</button>}
                </form>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>{t.assetName}</th><th>{t.assetCode}</th><th>{t.handoverDate}</th><th>{t.returnDate}</th></tr></thead>
                    <tbody>
                      {detail.assets?.map((a) => (
                        <tr key={a.id}>
                          <td>{a.asset_name}</td>
                          <td>{a.asset_code || '-'}</td>
                          <td>{a.handover_date || '-'}</td>
                          <td>{a.return_date || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'docs' && (
              <div>
                <form onSubmit={(e) => { e.preventDefault(); handleUploadDoc(e) }} style={{ marginBottom: 12 }}>
                  <div className="form-group">
                    <label>{t.documentName}</label>
                    <input type="file" required onChange={(e) => setForm({ ...form, document_name: e.target.files?.[0]?.name || '' })} />
                  </div>
                  <div className="form-group">
                    <label>{t.docType}</label>
                    <input value={form.doc_type || ''} onChange={(e) => setForm({ ...form, doc_type: e.target.value })} />
                  </div>
                  {hasPermission('users.create') && <button type="submit" className="btn-primary">{t.upload}</button>}
                </form>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>{t.documentName}</th><th>{t.docType}</th></tr></thead>
                    <tbody>
                      {detail.documents?.map((d) => (
                        <tr key={d.id}>
                          <td>{d.document_name}</td>
                          <td>{d.doc_type || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>{editing ? t.editStaff : t.addStaff}</h3>
            <form onSubmit={handleAdd}>
              <div className="form-group">
                <label>{t.name}</label>
                <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>{t.role}</label>
                <input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
              </div>
              <div className="form-group">
                <label>{t.dept}</label>
                <input value={form.dept} onChange={(e) => setForm({ ...form, dept: e.target.value })} />
              </div>
              <div className="form-group">
                <label>{t.emailC}</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label>{t.phone}</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label>{t.status}</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="Đang làm việc">Đang làm việc</option>
                  <option value="Thử việc">Thử việc</option>
                  <option value="Nghỉ việc">Nghỉ việc</option>
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>{t.cancel}</button>
                <button type="submit" className="btn-primary" disabled={saving || !hasPermission('users.create')}>{saving ? '...' : t.save}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
