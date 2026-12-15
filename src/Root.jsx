import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom'
import '@fontsource/cinzel-decorative/700.css'
import '@fontsource/sriracha/400.css'
import './App.css'
import App from './App.jsx'
import Holiday from './pages/Holiday'
import { setNavigate } from './lib/pageRoll'

// Hands the router's `navigate` to the page change (lib/pageRoll.js), which
// is started from plain animation code as well as from components.
function RollBridge() {
  const navigate = useNavigate()
  useEffect(() => {
    setNavigate(navigate)
    return () => setNavigate(null)
  }, [navigate])
  return null
}

/**
 * The pages: the main one, and one for each holiday.
 *
 * The main page is never taken down. A holiday's page is laid over it, so
 * coming back from one finds the main page exactly where it was left, at the
 * mp3 player, instead of loading and starting again from the top.
 */
export default function Root() {
  return (
    <BrowserRouter>
      <RollBridge />
      <App />
      <Routes>
        <Route path="/somnium" element={<Holiday />} />
        <Route path="/fabula" element={<Holiday />} />
        <Route path="*" element={null} />
      </Routes>
    </BrowserRouter>
  )
}
