import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'

export default function Sidebar({ activeTab, setActiveTab, isOpen, onClose }) {
  const { hasPermission, isSystemUser } = useAuth()
  const [openBusiness, setOpenBusiness] = useState(true)
  const [openFinance, setOpenFinance] = useState(false)
  const [openAccount, setOpenAccount] = useState(true)

  const canSeeFinance = isSystemUser() || hasPermission('finance.view') || hasPermission('loan.read') || hasPermission('asset.read')
  const canSeeForms = isSystemUser() || hasPermission('forms.read')

  useEffect(() => {
    if (activeTab.startsWith('finance-') || activeTab === 'roles') setOpenBusiness(true)
    setOpenFinance(activeTab.startsWith('finance-') || activeTab === 'roles')
  }, [activeTab])

  const handleSelect = (tab) => {
    setActiveTab(tab)
    onClose()
  }

  const FINANCE_SUBMENUS = [
    { key: 'finance-dashboard', label: 'Trang chủ', permission: 'finance.view' },
    { key: 'finance-budget', label: 'Dự toán', permission: 'finance.view' },
    { key: 'finance-transactions', label: 'Thu - chi', permission: 'finance.view' },
    { key: 'finance-balance', label: 'Số dư đầu kỳ - cuối kỳ', permission: 'finance.view' },
    { key: 'finance-loans', label: 'Khoản vay', permission: 'loan.read' },
    { key: 'finance-assets', label: 'Tài sản cố định', permission: 'asset.read' },
    { key: 'finance-categories', label: 'Danh mục', permission: 'finance.view' },
    { key: 'finance-audit', label: 'Nhật ký sửa đổi', permission: 'finance.audit.read' },
    { key: 'roles', label: 'Phân quyền' },
  ]

  const visibleFinanceMenus = FINANCE_SUBMENUS.filter(
    (m) => !m.permission || isSystemUser() || hasPermission(m.permission)
  )

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">VK</div>
          <div>
            <div className="brand-name">VK Ent</div>
            <div className="brand-sub">Hệ thống Quản lý Tổng</div>
          </div>
        </div>

        <div className="sidebar-label">Menu</div>

        <nav className="sidebar-nav">
          <button
            type="button"
            className={`nav-item ${activeTab === 'home' ? 'active' : ''}`}
            onClick={() => handleSelect('home')}
          >
            <span className="nav-item-left">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              Trang chủ
            </span>
          </button>

          {/* Hệ thống tài chính - phân quyền: chỉ tài khoản có quyền Tài chính hoặc quản trị hệ thống */}
          {canSeeFinance && (
            <>
              <button
                type="button"
                className="nav-item"
                onClick={() => setOpenBusiness((v) => !v)}
              >
                <span className="nav-item-left">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="7" width="20" height="14" rx="2" />
                    <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
                  </svg>
                  Hệ thống tài chính
                </span>
                <span style={{ fontSize: 11 }}>{openBusiness ? '▾' : '▸'}</span>
              </button>
              {openBusiness && (
                <div className="nav-sub-list">
                  <button
                    type="button"
                    className={`nav-sub-item ${activeTab === 'hr' ? 'active' : ''}`}
                    onClick={() => handleSelect('hr')}
                  >
                    Nhân sự
                  </button>
                  {/* Tài chính - mở ra các nghiệp vụ của Tài chính */}
                  <button
                    type="button"
                    className="nav-sub-item"
                    onClick={() => setOpenFinance((v) => !v)}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                      Tài chính
                      <span style={{ marginLeft: 'auto', fontSize: 11 }}>{openFinance ? '▾' : '▸'}</span>
                    </span>
                  </button>
                  {openFinance && (
                    <div className="nav-sub-list" style={{ paddingLeft: 14 }}>
                      {visibleFinanceMenus.map((m) => (
                        <button
                          key={m.key}
                          type="button"
                          className={`nav-sub-item ${activeTab === m.key ? 'active' : ''}`}
                          onClick={() => handleSelect(m.key)}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          <button
            type="button"
            className={`nav-item ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => handleSelect('notifications')}
          >
            <span className="nav-item-left">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              Thông báo
            </span>
          </button>

          {canSeeForms && (
            <button
              type="button"
              className={`nav-item ${activeTab === 'documents' ? 'active' : ''}`}
              onClick={() => handleSelect('documents')}
            >
              <span className="nav-item-left">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                Biểu mẫu
              </span>
            </button>
          )}

          {/* Tài khoản cá nhân */}
          <button
            type="button"
            className="nav-item"
            onClick={() => setOpenAccount((v) => !v)}
          >
            <span className="nav-item-left">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              Tài khoản cá nhân
            </span>
            <span style={{ fontSize: 11 }}>{openAccount ? '▾' : '▸'}</span>
          </button>
          {openAccount && (
            <div className="nav-sub-list">
              <button
                type="button"
                className={`nav-sub-item ${activeTab === 'profile' ? 'active' : ''}`}
                onClick={() => handleSelect('profile')}
              >
                Thông tin
              </button>
              <button
                type="button"
                className={`nav-sub-item ${activeTab === 'security' ? 'active' : ''}`}
                onClick={() => handleSelect('security')}
              >
                Bảo mật tài khoản
              </button>
            </div>
          )}

          <button
            type="button"
            className={`nav-item ${activeTab === 'admin' ? 'active' : ''}`}
            onClick={() => handleSelect('admin')}
          >
            <span className="nav-item-left">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83-2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.41 1.11H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              Quản trị hệ thống
            </span>
          </button>
          <div className="nav-sub-list">
            <button type="button" className={`nav-sub-item ${activeTab === 'users' ? 'active' : ''}`} onClick={() => handleSelect('users')}>
              Người dùng
            </button>
            <button type="button" className={`nav-sub-item ${activeTab === 'roles' ? 'active' : ''}`} onClick={() => handleSelect('roles')}>
              Vai trò & Phân quyền
            </button>
            <button type="button" className={`nav-sub-item ${activeTab === 'branches' ? 'active' : ''}`} onClick={() => handleSelect('branches')}>
              Phân hệ / Phòng ban
            </button>
            <button type="button" className={`nav-sub-item ${activeTab === 'admin' ? 'active' : ''}`} onClick={() => handleSelect('admin')}>
              Tổng quan
            </button>
          </div>
        </nav>
      </aside>
    </>
  )
}
