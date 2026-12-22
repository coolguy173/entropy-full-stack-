import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Sidebar from './components/Sidebar'
import Feed from './pages/Feed'
import Discover from './pages/Discover'
import Communities from './pages/Communities'
import Messages from './pages/Messages'
import Arena from './pages/Arena'
import Arcade from './pages/Arcade'
import RabbitHole from './pages/RabbitHole'
import Profile from './pages/Profile'
import Auth from './pages/Auth'
import Onboarding from './pages/Onboarding'
import { useStore } from './store'
import { supabaseConfigured } from './lib/supabase'

function Splash({ label = 'Opening entropy…' }) {
  return (
    <div className="splash">
      <span className="wordmark__mark" aria-hidden="true">
        <span />
      </span>
      <p className="mono dim">{label}</p>
    </div>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const { loading, session, me } = useStore()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  if (!supabaseConfigured) {
    return (
      <div className="splash">
        <p className="mono">Supabase configuration is required.</p>
        <p className="dim">Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart the app.</p>
      </div>
    )
  }

  if (loading) return <Splash />
  if (!session) return <Auth />
  if (!me) return <Splash label="Setting up your profile…" />
  if (!me.onboarded) return <Onboarding />

  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <Routes>
          <Route path="/" element={<Feed />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/communities" element={<Communities />} />
          <Route path="/communities/:id" element={<Communities />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/messages/:id" element={<Messages />} />
          <Route path="/arena" element={<Arena />} />
          <Route path="/arena/:id" element={<Arena />} />
          <Route path="/arcade" element={<Arcade />} />
          <Route path="/rabbit-hole" element={<RabbitHole />} />
          <Route path="/me" element={<Profile />} />
          <Route path="/u/:id" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}
