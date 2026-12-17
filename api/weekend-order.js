// Vercel serverless function: POST /api/weekend-order
//
// Saves a Saturday/Sunday order from fin-de-semana.html as a row in the
// Google Sheet, through SheetDB. The SheetDB API ID lives only in Vercel's
// environment variables, so the public website never sees it.
//
// Environment variables (Vercel → Project → Settings → Environment Variables):
//   SHEETDB_ID      required  the SheetDB API ID (sheetdb.io/api/v1/<ID>)
//   SHEETDB_TAB     optional  sheet tab name, default "Pedidos"
//   SHEETDB_USER    optional  SheetDB Basic Auth user, if the API uses it
//   SHEETDB_PASS    optional  SheetDB Basic Auth password
//
// The tab's row 1 must have exactly these headers:
//   Fecha | Pedido | Enviado | Dia | Servicio | Pago | Platillos | Direccion | Nombre | Notas | Idioma | Estado
//
// The page posts JSON as text/plain (no CORS preflight) with keepalive, so it
// still arrives while WhatsApp or the messages app opens. Nothing from the
// browser is written as-is: dishes and sizes are rebuilt from fixed lists
// here, and free text is trimmed and kept from running as a formula.
// A row means the customer pressed send, not that the message went out.

const ALLOWED_ORIGINS = [
  'https://buffetluciasfiestamexicana.com',
  'https://www.buffetluciasfiestamexicana.com',
  'http://localhost:8123',
];

const DISHES = { chivo: 'Barbacoa de Chivo', carnitas: 'Carnitas', consome: 'Consomé' };
const UNITS = {
  lb: (n) => `${n} lb`,
  media: (n) => (n === 1 ? '1 media charola' : `${n} medias charolas`),
  entera: (n) => (n === 1 ? '1 charola entera' : `${n} charolas enteras`),
  unit: (n) => `${n}`,
};
const DAYS = { sat: 'Sábado (1980 Unionport Rd)', sun: 'Domingo (1208 Morrison Ave)' };

// Light per-instance limit; enough to stop a script hammering the sheet.
const RATE_MAX = 20;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const hits = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > RATE_MAX;
}

// Plain text only; a leading = + - @ would run as a formula in Sheets.
function cell(value, max) {
  const s = String(value ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);
  return /^[=+\-@]/.test(s) ? `'${s}` : s;
}

function nowNewYork() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date()).replace(',', '');
}

module.exports = async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  if (!ALLOWED_ORIGINS.includes(origin)) return res.status(403).json({ ok: false, error: 'Forbidden' });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (rateLimited(ip)) return res.status(429).json({ ok: false, error: 'Too many requests' });

  let data = req.body;
  try {
    if (typeof data === 'string') data = JSON.parse(data);
  } catch {
    return res.status(400).json({ ok: false, error: 'Invalid body' });
  }
  if (!data || typeof data !== 'object') return res.status(400).json({ ok: false, error: 'Invalid body' });

  const lines = Array.isArray(data.lines) ? data.lines.slice(0, 20) : [];
  const items = lines
    .filter((l) => DISHES[l?.id] && UNITS[l?.unit] && Number.isInteger(l?.qty) && l.qty > 0 && l.qty < 1000)
    .map((l) => `${DISHES[l.id]}: ${UNITS[l.unit](l.qty)}`);
  if (items.length === 0) return res.status(400).json({ ok: false, error: 'Empty order' });

  const { SHEETDB_TAB = 'Pedidos', SHEETDB_USER, SHEETDB_PASS } = process.env;
  // Accept the bare ID or the whole "https://sheetdb.io/api/v1/<ID>" URL.
  const SHEETDB_ID = String(process.env.SHEETDB_ID || '')
    .trim()
    .replace(/^.*sheetdb\.io\/api\/v1\//i, '')
    .replace(/[/?#].*$/, '');
  if (!SHEETDB_ID) return res.status(503).json({ ok: false, error: 'Sheet not configured' });

  const delivery = data.service === 'delivery';
  const row = {
    Fecha: nowNewYork(),
    Pedido: /^[A-Z0-9]{4,8}$/.test(data.order_id) ? data.order_id : '',
    Enviado: data.channel === 'sms' ? 'Texto' : 'WhatsApp',
    Dia: DAYS[data.day] || DAYS.sat,
    Servicio: delivery ? 'Entrega a domicilio' : 'Para llevar',
    Pago: ['cash', 'zelle', 'card'].includes(data.pay) ? { cash: 'Efectivo', zelle: 'Zelle', card: 'Tarjeta' }[data.pay] : '',
    Platillos: items.join('\n'),
    Direccion: delivery ? cell(data.address, 200) : '',
    Nombre: cell(data.name, 80),
    Notas: cell(data.notes, 400),
    Idioma: data.lang === 'en' ? 'EN' : 'ES',
    Estado: 'Nuevo',
  };

  const headers = { 'Content-Type': 'application/json' };
  if (SHEETDB_USER && SHEETDB_PASS) {
    headers.Authorization = `Basic ${Buffer.from(`${SHEETDB_USER}:${SHEETDB_PASS}`).toString('base64')}`;
  }

  try {
    const r = await fetch(
      `https://sheetdb.io/api/v1/${encodeURIComponent(SHEETDB_ID)}?sheet=${encodeURIComponent(SHEETDB_TAB.trim())}`,
      { method: 'POST', headers, body: JSON.stringify({ data: [row] }) }
    );
    if (!r.ok) {
      // SheetDB's own error text (e.g. a missing tab or permission), never the ID
      const detail = (await r.text().catch(() => '')).slice(0, 300);
      console.error('weekend-order: SheetDB returned', r.status, detail);
      return res.status(502).json({ ok: false, error: 'Could not save' });
    }
  } catch (err) {
    console.error('weekend-order: SheetDB request failed', err);
    return res.status(502).json({ ok: false, error: 'Could not save' });
  }

  return res.status(200).json({ ok: true, order: row.Pedido });
}
