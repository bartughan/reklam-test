import { useEffect, useState } from 'react'
import { get, fmtDate } from '../api'

const hostname = (url) => {
  try { return new URL(url).hostname.replace('www.', '') } catch { return url }
}

export default function IsletmeDetay({ id, onError }) {
  const [biz, setBiz] = useState(null)

  useEffect(() => {
    setBiz(null)
    get(`/businesses/${id}`).then(setBiz).catch(e => onError(e.message))
  }, [id])

  if (!biz) return <div className="page"><p className="page-sub">Yükleniyor…</p></div>

  const rows = [
    ['Adres', biz.address],
    ['Telefon', biz.phone && <a href={`tel:${biz.phone}`}>{biz.phone}</a>],
    ['E-posta', biz.email && <a href={`mailto:${biz.email}`}>{biz.email}</a>],
    ['Web sitesi', biz.website && <a href={biz.website} target="_blank" rel="noreferrer">{hostname(biz.website)}</a>],
    ['Şehir', biz.city],
    ['Arama terimi', biz.query],
    ['Eklenme', fmtDate(biz.created_at)],
    ['Son güncelleme', fmtDate(biz.updated_at)],
  ]

  return (
    <div className="page">
      <a className="back" href="#/isletmeler">‹ Kayıtlı İşletmeler</a>
      <header className="page-head">
        <h1>{biz.name}</h1>
        <div className="linkrow">
          <a className="pill-link" target="_blank" rel="noreferrer"
            href={`https://www.google.com/maps/place/?q=place_id:${biz.place_id}`}>Google Haritalar</a>
          {biz.website && <a className="pill-link" target="_blank" rel="noreferrer" href={biz.website}>Web sitesi</a>}
          {biz.email && <a className="pill-link" href={`mailto:${biz.email}`}>E-posta yaz</a>}
        </div>
      </header>

      <div className="card">
        <dl className="info-grid">
          {rows.map(([label, value]) => (
            <div className="info-row" key={label}>
              <dt>{label}</dt>
              <dd>{value || '—'}</dd>
            </div>
          ))}
        </dl>
      </div>

      <h2 className="section-title">Gönderilen E-Postalar</h2>
      <div className="card">
        {biz.emails.length === 0 ? (
          <div className="empty">
            <p className="empty-title">Henüz e-posta gönderilmemiş</p>
            <p>Bu işletmeyi listeden seçip “E-Posta Gönder” ile ilk kampanyanızı yollayın.</p>
          </div>
        ) : (
          <ul className="mail-log">
            {biz.emails.map(m => (
              <li key={m.id}>
                <details>
                  <summary>
                    <span className="mail-subject">{m.subject}</span>
                    {m.dry_run && <span className="badge">Deneme</span>}
                    <span className="mail-date">{fmtDate(m.sent_at)}</span>
                  </summary>
                  <p className="mail-meta">Alıcı: {m.to_addr}</p>
                  <pre className="mail-body">{m.body}</pre>
                </details>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
