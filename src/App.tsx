import { Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthContext'
import Layout from './components/Layout'
import AccountPage from './pages/AccountPage'
import ExplorePage from './pages/ExplorePage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import PropertyDetailPage from './pages/PropertyDetailPage'
import RegisterPage from './pages/RegisterPage'
import WatchlistPage from './pages/WatchlistPage'
import { LiveUpdatesProvider } from './live/LiveUpdatesContext'
import { WatchlistProvider } from './watchlist/WatchlistContext'

function App() {
  return (
    <AuthProvider>
      <WatchlistProvider>
        <LiveUpdatesProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<ExplorePage />} />
              <Route path="/properties/:id" element={<PropertyDetailPage />} />
              <Route path="/watchlist" element={<WatchlistPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </LiveUpdatesProvider>
      </WatchlistProvider>
    </AuthProvider>
  )
}

export default App
