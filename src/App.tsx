import { Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthContext'
import Layout from './components/Layout'
import {
  AccountPage,
  HomePage,
  LoginPage,
  MyListingsPage,
  NotFoundPage,
  PropertiesPage,
  PropertyDetailPage,
  RegisterPage,
  SellPage,
  WatchlistPage,
} from './pages'
import { LiveUpdatesProvider } from './live/LiveUpdatesContext'
import { WatchlistProvider } from './watchlist/WatchlistContext'

function App() {
  return (
    <AuthProvider>
      <WatchlistProvider>
        <LiveUpdatesProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/properties" element={<PropertiesPage />} />
              <Route path="/properties/:id" element={<PropertyDetailPage />} />
              <Route path="/watchlist" element={<WatchlistPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/sell" element={<SellPage />} />
              <Route path="/my-listings" element={<MyListingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </LiveUpdatesProvider>
      </WatchlistProvider>
    </AuthProvider>
  )
}

export default App
