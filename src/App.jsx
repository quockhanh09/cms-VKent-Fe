import { useCallback, useEffect, useState } from 'react'
import './App.css'
import { useAuth } from './contexts/AuthContext'
import Login from './components/Login'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import DashboardHome from './components/DashboardHome'
import FinanceDashboard from './components/FinanceDashboard'
import FinanceBudget from './components/FinanceBudget'
import FinanceTransactions from './components/FinanceTransactions'
import FinanceBalance from './components/FinanceBalance'
import FinanceCategories from './components/FinanceCategories'
import FinanceAudit from './components/FinanceAudit'
import HRView from './components/HRView'
import Loans from './components/Loans'
import FixedAssets from './components/FixedAssets'
import Forms from './components/Forms'
import UserManagement from './components/UserManagement'
import RoleManagement from './components/RoleManagement'
import BranchManagement from './components/BranchManagement'
import {
  NotificationsView,
  ProfileView,
  SecurityView,
  AdminPermissionsView,
} from './components/OtherViews'

const TAB_PATHS = {
  home: '/',
  'finance-dashboard': '/finance',
  'finance-budget': '/finance/budget',
  'finance-transactions': '/finance/transactions',
  'finance-balance': '/finance/balance',
  'finance-loans': '/finance/loans',
  'finance-assets': '/finance/fixed-assets',
  'finance-categories': '/finance/categories',
  'finance-audit': '/finance/audit',
  hr: '/hr',
  notifications: '/notifications',
  documents: '/documents',
  profile: '/profile',
  security: '/security',
  admin: '/admin',
  users: '/users',
  roles: '/roles',
  branches: '/branches',
}

const TAB_BY_PATH = Object.fromEntries(
  Object.entries(TAB_PATHS).map(([tab, path]) => [path, tab]),
)

const getTabFromPath = (pathname) => {
  const path = pathname.replace(/\/+$/, '') || '/'
  return TAB_BY_PATH[path] || 'home'
}

function App() {
  const { user, loading, hasPermission, isSystemUser } = useAuth();
  const [activeTab, setActiveTabState] = useState(() => getTabFromPath(window.location.pathname))
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('vkent-theme') || 'orange-purple')

  useEffect(() => {
    const handlePop = () => setActiveTabState(getTabFromPath(window.location.pathname))
    window.addEventListener('popstate', handlePop)
    return () => window.removeEventListener('popstate', handlePop)
  }, [])

  const setActiveTab = useCallback((tab) => {
    setActiveTabState(tab)
    const path = TAB_PATHS[tab]
    if (path && window.location.pathname !== path) {
      window.history.pushState({ tab }, '', path)
    }
  }, [])

  useEffect(() => {
    if (theme === 'neon') {
      document.documentElement.setAttribute('data-theme', 'neon')
    } else {
      document.documentElement.removeAttribute('data-theme')
    }
    localStorage.setItem('vkent-theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'neon' ? 'orange-purple' : 'neon'))
  }

  const canSeeLoans = isSystemUser() || hasPermission('loan.read')
  const canSeeAssets = isSystemUser() || hasPermission('asset.read')
  const canSeeForms = isSystemUser() || hasPermission('forms.read')

  if (loading) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-app)' }}>
        <div>Đang tải...</div>
      </div>
    )
  }

  if (!user) {
    return <Login />
  }

  return (
    <div className="cms-layout">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="main-wrapper">
        <Header
          activeTab={activeTab}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenNotifications={() => setActiveTab('notifications')}
          onOpenProfile={() => setActiveTab('profile')}
        />

        <main className="page-content">
          {activeTab === 'home' && <DashboardHome setActiveTab={setActiveTab} />}
          {activeTab === 'finance-dashboard' && <FinanceDashboard searchQuery={searchQuery} theme={theme} />}
          {activeTab === 'finance-budget' && <FinanceBudget searchQuery={searchQuery} theme={theme} />}
          {activeTab === 'finance-transactions' && <FinanceTransactions searchQuery={searchQuery} theme={theme} />}
          {activeTab === 'finance-balance' && <FinanceBalance searchQuery={searchQuery} theme={theme} />}
          {activeTab === 'finance-categories' && <FinanceCategories searchQuery={searchQuery} theme={theme} />}
          {activeTab === 'finance-audit' && <FinanceAudit searchQuery={searchQuery} theme={theme} />}
          {canSeeLoans && activeTab === 'finance-loans' && (
            <Loans
              onOpenTransaction={(code) => {
                setSearchQuery(code)
                setActiveTab('finance-transactions')
              }}
            />
          )}
          {!canSeeLoans && activeTab === 'finance-loans' && (
            <div className="card">Bạn không có quyền truy cập trang Khoản vay.</div>
          )}
          {canSeeAssets && activeTab === 'finance-assets' && <FixedAssets />}
          {!canSeeAssets && activeTab === 'finance-assets' && (
            <div className="card">Bạn không có quyền truy cập trang Tài sản cố định.</div>
          )}
          {activeTab === 'hr' && <HRView searchQuery={searchQuery} />}
          {activeTab === 'notifications' && <NotificationsView />}
          {canSeeForms && activeTab === 'documents' && <Forms />}
          {!canSeeForms && activeTab === 'documents' && (
            <div className="card">Bạn không có quyền truy cập trang Biểu mẫu.</div>
          )}
          {activeTab === 'profile' && <ProfileView />}
          {activeTab === 'security' && <SecurityView />}
          {activeTab === 'admin' && <AdminPermissionsView />}
          {activeTab === 'users' && <UserManagement />}
          {activeTab === 'roles' && <RoleManagement />}
          {activeTab === 'branches' && <BranchManagement />}
        </main>
      </div>
    </div>
  )
}

export default App
