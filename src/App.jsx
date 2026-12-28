import { useEffect, useState } from 'react'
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
import UserManagement from './components/UserManagement'
import RoleManagement from './components/RoleManagement'
import BranchManagement from './components/BranchManagement'
import {
  NotificationsView,
  DocumentsView,
  ProfileView,
  SecurityView,
  AdminPermissionsView,
} from './components/OtherViews'

function App() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('home')
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('vkent-theme') || 'orange-purple')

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
          {activeTab === 'hr' && <HRView searchQuery={searchQuery} />}
          {activeTab === 'notifications' && <NotificationsView />}
          {activeTab === 'documents' && <DocumentsView />}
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
