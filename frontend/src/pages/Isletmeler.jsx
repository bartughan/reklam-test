import { useMemo, useState } from 'react'
import { fmtDate } from '../api'

const SORTS = {
  name: (a, b) => a.name.localeCompare(b.name, 'tr'),
  city: (a, b) => (a.city || '').localeCompare(b.city || '', 'tr'),
  email: (a, b) => (a.email || '').localeCompare(b.email || ''),
  updated_at: (a, b) => (a.updated_at || '').localeCompare(b.updated_at || ''),
  created_at: (a, b) => (a.created_at || '').localeCompare(b.created_at || ''),
}

const COLS = [
  { key: 'name', label: 'İşletme' },
  { key: 'city', label: 'Şehir' },
  { key: 'email', label: 'İletişim' },
  { key: 'updated_at', label: 'Güncelleme' },
  { key: 'created_at', label: 'Eklenme' },
]

export default function Isletmeler({ businesses, selected, setSelected }) {
  const [text, setText] = useState('')
  const [city, setCity] = useState('all')
  const [term, setTerm] = useState('all')
  const [emailState, setEmailState] = useState('all')   // all | var | yok
  const [webState, setWebState] = useState('all')
  const [sort, setSort] = useState({ key: 'updated_at', dir: -1 })

  const cities = useMemo(() => [...new Set(businesses.map(b => b.city).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr')), [businesses])
  const terms = useMemo(() => [...new Set(businesses.map(b => b.query).filter(Boolean))].sort(), [businesses])

  const rows = useMemo(() => {
    const needle = text.trim().toLocaleLowerCase('tr')
    const filtered = businesses.filter(b =>
      (city === 'all' || b.city === city) &&
      (term === 'all' || b.query === term) &&
      (emailState === 'all' || (emailState === 'var') === !!b.email) &&
      (webState === 'all' || (webState === 'var') === !!b.website) &&
      (!needle || [b.name, b.address, b.email, b.phone].some(v => v && v.toLocaleLowerCase('tr').includes(needle)))
    )
    return filtered.sort((a, b) => SORTS[sort.key](a, b) * sort.dir)
  }, [businesses, text, city, term, emailState, webState, sort])

  const toggle = (id) => setSelected(s => {
    const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n
  })
  const emailableVisible = rows.filter(b => b.email)
  const allVisibleSelected = emailableVisible.length > 0 && emailableVisible.every(b => selected.has(b.id))
  const toggleAll = () => setSelected(s => {
    const n = new Set(s)
    emailableVisible.forEach(b => allVisibleSelected ? n.delete(b.id) : n.add(b.id))
    return n
  })
  const headerClick = (key) =>
    setSort(s => ({ key, dir: s.key === key ? -s.dir : key.endsWith('_at') ? -1 : 1 }))

  return (
    <div className="page">
      <header className="page-head">
        <h1>Kayıtlı İşletmeler</h1>
        <p className="page-sub">{businesses.length} kayıt · {businesses.filter(b => b.email).length} e-postalı</p>
      </header>

      <div className="toolbar">
        <input className="search" type="search" placeholder="İsim, adres, e-posta veya telefon ara"
          value={text} onChange={e => setText(e.target.value)} />
        <select value={city} onChange={e => setCity(e.target.value)}>
          <option value="all">Tüm şehirler</option>
          {cities.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={term} onChange={e => setTerm(e.target.value)}>
          <option value="all">Tüm aramalar</option>
          {terms.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={emailState} onChange={e => setEmailState(e.target.value)}>
          <option value="all">E-posta: tümü</option>
          <option value="var">E-postası var</option>
          <option value="yok">E-postası yok</option>
        </select>
        <select value={webState} onChange={e => setWebState(e.target.value)}>
          <option value="all">Web sitesi: tümü</option>
          <option value="var">Web sitesi var</option>
          <option value="yok">Web sitesi yok</option>
        </select>
        {selected.size > 0 && (
          <button className="btn-quiet" onClick={() => setSelected(new Set())}>
            Seçimi temizle ({selected.size})
          </button>
        )}
      </div>

      <div className="card table-card">
        <table className="table">
          <thead>
            <tr>
              <th className="th-check">
                <input type="checkbox" checked={allVisibleSelected} onChange={toggleAll}
                  disabled={!emailableVisible.length} aria-label="Görünenleri seç" />
              </th>
              {COLS.map(c => (
                <th key={c.key}>
                  <button className="th-sort" onClick={() => headerClick(c.key)}>
                    {c.label}{sort.key === c.key && <span className="sort-dir">{sort.dir > 0 ? '↑' : '↓'}</span>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(b => (
              <tr key={b.id} className={selected.has(b.id) ? 'is-sel' : ''}
                onClick={() => { window.location.hash = `#/isletme/${b.id}` }}>
                <td className="th-check" onClick={e => e.stopPropagation()}>
                  <input type="checkbox" disabled={!b.email} checked={selected.has(b.id)}
                    onChange={() => toggle(b.id)} aria-label={`${b.name} seç`} />
                </td>
                <td>
                  <span className="cell-name">{b.name}</span>
                  {b.address && <span className="cell-addr">{b.address}</span>}
                </td>
                <td>{b.city || '—'}</td>
                <td className="cell-mono">{b.email || b.phone || '—'}</td>
                <td className="cell-date">{fmtDate(b.updated_at)}</td>
                <td className="cell-date">{fmtDate(b.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="empty">
            <p className="empty-title">Sonuç yok</p>
            <p>{businesses.length === 0
              ? <>Henüz kayıt yok — <a href="#/ara">İşletme Ara</a> sayfasından başlayın.</>
              : 'Filtrelerle eşleşen işletme bulunamadı.'}</p>
          </div>
        )}
      </div>
    </div>
  )
}
