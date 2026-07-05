import { useState } from 'react'
import { post, put, del, fmtDate, PLACEHOLDERS } from '../api'

const EMPTY = { name: '', subject: '', body: '' }

export default function Sablonlar({ templates, refresh, onError }) {
  const [editing, setEditing] = useState(null)  // null | {id?, name, subject, body}
  const [blurb, setBlurb] = useState('')
  const [busy, setBusy] = useState('')

  const run = async (name, fn) => {
    setBusy(name)
    try { await fn() } catch (e) { onError(e.message) } finally { setBusy('') }
  }

  const save = () => run('save', async () => {
    if (editing.id) await put(`/templates/${editing.id}`, editing)
    else await post('/templates', editing)
    await refresh()
    setEditing(null)
  })

  const remove = (t) => {
    if (!window.confirm(`“${t.name}” şablonu silinsin mi?`)) return
    run('del', async () => { await del(`/templates/${t.id}`); await refresh() })
  }

  const draft = () => run('draft', async () => {
    const d = await post('/draft', { blurb: blurb.trim() })
    setEditing(e => ({ ...e, subject: d.subject, body: d.body }))
  })

  return (
    <div className="page page-narrow">
      <header className="page-head">
        <h1>Şablonlarım</h1>
        <p className="page-sub">Gönderimde köşeli parantezli alanlar her işletme için otomatik doldurulur.</p>
      </header>

      {!editing && (
        <>
          <button className="btn-primary" onClick={() => setEditing(EMPTY)}>Yeni Şablon</button>
          <div className="tpl-list">
            {templates.length === 0 && (
              <div className="card empty">
                <p className="empty-title">Henüz şablon yok</p>
                <p>“Yeni Şablon” ile ilkini oluşturun; gönderim ekranında seçime çıkar.</p>
              </div>
            )}
            {templates.map(t => (
              <div className="card tpl-card" key={t.id}>
                <div className="tpl-main">
                  <p className="tpl-name">{t.name}</p>
                  <p className="tpl-subject">{t.subject}</p>
                  <p className="tpl-date">Güncelleme: {fmtDate(t.updated_at)}</p>
                </div>
                <div className="tpl-actions">
                  <button className="btn-quiet" onClick={() => setEditing({ id: t.id, name: t.name, subject: t.subject, body: t.body })}>Düzenle</button>
                  <button className="btn-quiet btn-danger" onClick={() => remove(t)}>Sil</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {editing && (
        <div className="card form-card">
          <label className="field">Şablon adı
            <input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })}
              placeholder="Kahve kampanyası" />
          </label>

          <div className="ai-row">
            <input value={blurb} onChange={e => setBlurb(e.target.value)}
              placeholder="Konuyu yazın, taslak oluşturulsun…" />
            <button className="btn-secondary" onClick={draft} disabled={!!busy || !blurb.trim()}>
              {busy === 'draft' ? 'Oluşturuluyor…' : 'Taslak Oluştur'}
            </button>
          </div>

          <label className="field">Konu
            <input value={editing.subject} onChange={e => setEditing({ ...editing, subject: e.target.value })} />
          </label>
          <label className="field">Metin
            <textarea rows={9} value={editing.body} onChange={e => setEditing({ ...editing, body: e.target.value })} />
          </label>
          <p className="hint">Alanlar: {PLACEHOLDERS.map(p => <code key={p}>[{p}]</code>)}</p>
          <div className="btn-row">
            <button className="btn-primary" onClick={save}
              disabled={!!busy || !editing.name.trim() || !editing.subject.trim() || !editing.body.trim()}>
              {busy === 'save' ? 'Kaydediliyor…' : 'Kaydet'}
            </button>
            <button className="btn-secondary" onClick={() => setEditing(null)}>Vazgeç</button>
          </div>
        </div>
      )}
    </div>
  )
}
