import { useEffect, useState } from 'react'
import { post, fill } from './api'

export default function Compose({ chosen, templates, onClose, onError }) {
  const [templateId, setTemplateId] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [previewId, setPreviewId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const pickTemplate = (id) => {
    setTemplateId(id)
    const t = templates.find(t => t.id === Number(id))
    if (t) { setSubject(t.subject); setBody(t.body) }
  }

  const previewBiz = chosen.find(b => b.id === previewId) || chosen[0]
  const canSend = chosen.length > 0 && subject.trim() && body.trim() && !busy

  const doSend = async () => {
    setBusy(true)
    try {
      const r = await post('/send', {
        subject, body, business_ids: chosen.map(b => b.id),
      })
      setResult(r)
    } catch (e) { onError(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label="E-posta gönder" onClick={e => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>E-Posta Gönder</h2>
          <button className="sheet-close" onClick={onClose} aria-label="Kapat">×</button>
        </div>

        {chosen.length === 0 ? (
          <div className="empty">
            <p className="empty-title">Seçili işletme yok</p>
            <p><a href="#/isletmeler" onClick={onClose}>Kayıtlı İşletmeler</a> sayfasından e-postası olan işletmeleri seçin.</p>
          </div>
        ) : result ? (
          <div className="sent-ok">
            <div className="sent-check">✓</div>
            <p className="sent-line">{result.sent} e-posta gönderildi</p>
            <button className="btn-primary" onClick={onClose}>Kapat</button>
          </div>
        ) : (
          <>
            <p className="sheet-sub">{chosen.length} işletmeye gönderilecek</p>

            {templates.length > 0 && (
              <label className="field">Şablon
                <select value={templateId} onChange={e => pickTemplate(e.target.value)}>
                  <option value="">Şablon seçin…</option>
                  {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
            )}

            <label className="field">Konu
              <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Merhaba [name]" />
            </label>
            <label className="field">Metin
              <textarea rows={7} value={body} onChange={e => setBody(e.target.value)}
                placeholder="Merhaba [name],&#10;&#10;…" />
            </label>

            {previewBiz && subject && (
              <div className="preview">
                <div className="preview-head">
                  <span className="preview-label">Önizleme</span>
                  <select value={previewBiz.id} onChange={e => setPreviewId(Number(e.target.value))}>
                    {chosen.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <p className="preview-subject">{fill(subject, previewBiz)}</p>
                <p className="preview-body">{fill(body, previewBiz)}</p>
              </div>
            )}

            <button className="btn-primary btn-block" onClick={doSend} disabled={!canSend}>
              {busy ? 'Gönderiliyor…' : `${chosen.length} işletmeye gönder`}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
