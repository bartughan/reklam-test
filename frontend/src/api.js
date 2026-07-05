// Backend base URL. Override with VITE_API_URL in prod (Coolify); defaults to local backend.
const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

async function handle(r) {
  if (r.ok) return r.json()
  let msg = r.statusText
  try {
    const d = await r.json()
    msg = d.detail || JSON.stringify(d)
  } catch { /* keep statusText */ }
  throw new Error(msg)
}

const json = (method) => (path, body) =>
  fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then(handle)

export const get = (path) => fetch(API + path).then(handle)
export const post = json('POST')
export const put = json('PUT')
export const del = (path) => fetch(API + path, { method: 'DELETE' }).then(handle)

// tr-TR display for the API's naive-UTC timestamps
export const fmtDate = (s) => {
  if (!s) return '—'
  const iso = s.endsWith('Z') || s.includes('+') ? s : s + 'Z'
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso))
}

export const PLACEHOLDERS = ['name', 'city', 'address', 'phone', 'website', 'email']
export const fill = (text, biz) =>
  PLACEHOLDERS.reduce((t, k) => t.replaceAll(`[${k}]`, biz?.[k] || ''), text || '')
