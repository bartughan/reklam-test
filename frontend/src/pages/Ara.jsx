import { useState } from 'react'
import { post } from '../api'

export default function Ara({ onDone, onError }) {
  const [cities, setCities] = useState('')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(20)
  const [scrape, setScrape] = useState(true)
  const [busy, setBusy] = useState(false)
  const [added, setAdded] = useState(null)

  const doSearch = async () => {
    setBusy(true); setAdded(null)
    try {
      const cityList = cities.split(',').map(c => c.trim()).filter(Boolean)
      const rows = await post('/search', {
        query: query.trim(), cities: cityList, limit: Number(limit) || 20, scrape_email: scrape,
      })
      setAdded(rows)
      await onDone()
    } catch (e) { onError(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="page page-narrow">
      <header className="page-head">
        <h1>İşletme Ara</h1>
        <p className="page-sub">Google Haritalar üzerinden işletmeleri bulur ve kayıtlara ekler.</p>
      </header>

      <div className="card form-card">
        <label className="field">Şehirler
          <input value={cities} onChange={e => setCities(e.target.value)} placeholder="Trabzon, Rize" />
          <span className="hint">Birden fazla şehri virgülle ayırın</span>
        </label>
        <label className="field">Ne arıyorsunuz?
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="kafe, diş kliniği, emlak ofisi…" />
        </label>
        <label className="field">Şehir başına sonuç
          <input type="number" min="1" max="60" value={limit} onChange={e => setLimit(e.target.value)} />
        </label>
        <label className="check">
          <input type="checkbox" checked={scrape} onChange={e => setScrape(e.target.checked)} />
          Web sitelerinden e-posta adresi taransın
        </label>
        <button className="btn-primary" onClick={doSearch} disabled={busy || !query.trim() || !cities.trim()}>
          {busy ? 'Aranıyor…' : 'Ara'}
        </button>
        <p className="hint">E-posta adresleri işletmelerin web sitelerinden derlenir; her işletmede bulunmayabilir.</p>
      </div>

      {added && (
        <div className="card result-card">
          <p className="result-line">
            <strong>{added.length}</strong> yeni işletme eklendi
            {added.length > 0 && <> · <a href="#/isletmeler">Kayıtlı İşletmeler</a></>}
          </p>
          {added.length > 0 && (
            <ul className="added-list">
              {added.map(b => (
                <li key={b.id}>
                  <a href={`#/isletme/${b.id}`}>{b.name}</a>
                  <span className="cell-mono">{b.email || b.phone || '—'}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
