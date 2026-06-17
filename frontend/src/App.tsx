import React, { useEffect } from 'react'
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { MainLayout } from './components'
import useAuthStore from './store/authStore'
import HomePage from './pages/HomePage'
import MarketPage from './pages/MarketPage'
import WatchlistPage from './pages/WatchlistPage'
import PortfolioPage from './pages/PortfolioPage'
import AlertsPage from './pages/AlertsPage'
import AssetDetailPage from './pages/AssetDetailPage'
import NotificationsPage from './pages/NotificationsPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ProfilePage from './pages/ProfilePage'

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } })
    }
  }, [isAuthenticated, isLoading, navigate, location.pathname])

  if (isLoading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>加载中...</div>
  }

  return isAuthenticated ? <>{children}</> : null
}

const App: React.FC = () => {
  const { isAuthenticated, getCurrentUser, token } = useAuthStore()

  useEffect(() => {
    if (token && !isAuthenticated) {
      getCurrentUser().catch(() => {})
    }
  }, [token, isAuthenticated, getCurrentUser])

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      
      <Route path="/" element={
        <MainLayout>
          <HomePage />
        </MainLayout>
      } />
      
      <Route path="/market" element={
        <MainLayout>
          <MarketPage />
        </MainLayout>
      } />
      
      <Route path="/asset/:id" element={
        <MainLayout>
          <AssetDetailPage />
        </MainLayout>
      } />
      
      <Route path="/watchlist" element={
        <ProtectedRoute>
          <MainLayout>
            <WatchlistPage />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/portfolio" element={
        <ProtectedRoute>
          <MainLayout>
            <PortfolioPage />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/alerts" element={
        <ProtectedRoute>
          <MainLayout>
            <AlertsPage />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/notifications" element={
        <ProtectedRoute>
          <MainLayout>
            <NotificationsPage />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/profile" element={
        <ProtectedRoute>
          <MainLayout>
            <ProfilePage />
          </MainLayout>
        </ProtectedRoute>
      } />
    </Routes>
  )
}

export default App
