import { useEffect, useState } from 'react'
import { get } from './api'
import Isletmeler from './pages/Isletmeler.jsx'
import IsletmeDetay from './pages/IsletmeDetay.jsx'
import Ara from './pages/Ara.jsx'
import Sablonlar from './pages/Sablonlar.jsx'
import Compose from './Compose.jsx'

// ---- minimal hash router ----
function useRoute() {
  const [hash, setHash] = useState(window.location.hash || '#/isletmeler')
  useEffect(() => {
    const onChange = () => setHash(window.location.hash || '#/isletmeler')
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return hash
}

// ---- icons (SF-symbol-vari, inline) ----
const I = {
  liste: <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 21V8l8-5 8 5v13" /><path d="M9 21v-6h6v6" /><path d="M4 21h16" /></svg>,
  sablon: <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M9 8h6M9 12h6M9 16h4" /></svg>,
  ara: <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>,
  gonder: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4z" /></svg>,
}

const NAV = [
  { href: '#/isletmeler', label: 'Kayıtlı İşletmeler', icon: I.liste },
  { href: '#/sablonlar', label: 'Şablonlarım', icon: I.sablon },
  { href: '#/ara', label: 'İşletme Ara', icon: I.ara },
]

export default function App() {
  const route = useRoute()
  const [businesses, setBusinesses] = useState([])
  const [templates, setTemplates] = useState([])
  const [selected, setSelected] = useState(() => new Set())
  const [composeOpen, setComposeOpen] = useState(false)
  const [toast, setToast] = useState('')

  const refreshBusinesses = () => get('/businesses').then(setBusinesses)
  const refreshTemplates = () => get('/templates').then(setTemplates)
  useEffect(() => {
    Promise.all([refreshBusinesses(), refreshTemplates()]).catch(e => setToast(e.message))
  }, [])

  const chosen = businesses.filter(b => selected.has(b.id))
  const active = NAV.find(n => route.startsWith(n.href))?.href || '#/isletmeler'

  let page
  const detay = route.match(/^#\/isletme\/(\d+)/)
  if (detay) {
    page = <IsletmeDetay id={Number(detay[1])} onError={setToast} />
  } else if (route.startsWith('#/sablonlar')) {
    page = <Sablonlar templates={templates} refresh={refreshTemplates} onError={setToast} />
  } else if (route.startsWith('#/ara')) {
    page = <Ara onDone={refreshBusinesses} onError={setToast} />
  } else {
    page = <Isletmeler businesses={businesses} selected={selected} setSelected={setSelected} />
  }

  return (
    <div className="shell">
      <aside className="rail">
        <a className="brand" href="#/isletmeler">Rehber</a>
        <nav className="nav">
          {NAV.map(n => (
            <a key={n.href} href={n.href} className={`nav-item${active === n.href ? ' is-active' : ''}`}>
              {n.icon}<span>{n.label}</span>
            </a>
          ))}
        </nav>
        <button className="compose-btn" onClick={() => setComposeOpen(true)}>
          {I.gonder}<span>E-Posta Gönder</span>
        </button>
      </aside>

      <main className="content">{page}</main>

      {composeOpen && (
        <Compose
          chosen={chosen}
          templates={templates}
          onClose={() => setComposeOpen(false)}
          onError={setToast}
        />
      )}

      {toast && (
        <div className="toast" role="alert" onClick={() => setToast('')}>
          {toast} <span className="toast-x">×</span>
        </div>
      )}
    </div>
  )
}
