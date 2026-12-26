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
//   POS_BASE_URL         } optional, for card orders: the POS app's address
//   WEEKEND_LINK_SECRET  } (e.g. https://pos-invoice-manager.vercel.app) and
//                          the secret shared with it. With both set, a card
//                          order is also made into a priced POS order and the
//                          customer gets their own invoice + pay-by-card link.
//                          The POS sets the prices; until it has them (or if
//                          it can't be reached) the order is still saved and
//                          the page says the link will be sent.
//
// The tab's row 1 must have exactly these headers:
//   Fecha | Pedido | Enviado | Dia | Servicio | Pago | Platillos | Direccion (area — address) | Nombre | Notas | Idioma | Estado | Telefono
// (Telefono: the customer's phone, asked on every order.)
//
// The page posts JSON as text/plain (no CORS preflight) with keepalive, so it
// still arrives while WhatsApp or the messages app opens. Nothing from the
// browser is written as-is: dishes and sizes are rebuilt from fixed lists
// here, and free text is trimmed and kept from running as a formula.
// A row means the customer pressed send, not that the message went out.

const crypto = require('node:crypto');

const ALLOWED_ORIGINS = [
  'https://buffetluciasfiestamexicana.com',
  'https://www.buffetluciasfiestamexicana.com',
  'http://localhost:8123',
];

const DISHES = { chivo: 'Barbacoa de Chivo', carnitas: 'Carnitas', consome: 'Consomé', refresco: 'Refresco medio litro' };
const UNITS = {
  lb: (n) => `${n} lb`,
  media: (n) => (n === 1 ? '1 media charola' : `${n} medias charolas`),
  entera: (n) => (n === 1 ? '1 charola entera' : `${n} charolas enteras`),
  taco: (n) => (n === 1 ? '1 taco' : `${n} tacos`),
  coca: (n) => `${n} Coca-Cola`,
  pepsi: (n) => `${n} Pepsi`,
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

// A US phone as 347-555-0100, or '' if it isn't one. No leading +
// (Sheets would read it as a formula).
function usPhone(value) {
  var digits = String(value ?? '').replace(/\D/g, '');
  if (digits.length === 11 && digits[0] === '1') digits = digits.slice(1);
  if (digits.length !== 10) return '';
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

// Card orders: ask the POS (server to server, signed with the shared
// secret) to make this weekend order a priced order and send back the
// customer's pay link. Never throws; null when there's no link yet.
async function posPayLink(pedido, fecha) {
  const base = String(process.env.POS_BASE_URL || '').trim().replace(/\/+$/, '');
  const secret = process.env.WEEKEND_LINK_SECRET;
  if (!base || !secret || !pedido) return null;
  const ts = Math.floor(Date.now() / 1000);
  const payload = JSON.stringify({ pedido, fecha });
  const sig = crypto.createHmac('sha256', secret).update(`${ts}.${payload}`).digest('hex');
  try {
    const r = await fetch(`${base}/api/sheets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'weekendCheckout', ts, payload, sig }),
      signal: AbortSignal.timeout(9000),
    });
    const body = await r.json().catch(() => null);
    if (!r.ok) {
      // 409 no_prices just means the owner hasn't set prices yet.
      if (body?.code !== 'no_prices') console.error('weekend-order: POS returned', r.status, body?.code || body?.error || '');
      return null;
    }
    const ok = (u) => typeof u === 'string' && u.startsWith(`${base}/`);
    return ok(body?.payUrl) && ok(body?.invoiceUrl) ? { payUrl: body.payUrl, invoiceUrl: body.invoiceUrl } : null;
  } catch (err) {
    console.error('weekend-order: POS request failed', err?.name || err);
    return null;
  }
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
  const card = data.pay === 'card';
  const phone = usPhone(data.phone);
  if (card && !phone) return res.status(400).json({ ok: false, error: 'Phone needed' });
  const row = {
    Fecha: nowNewYork(),
    Pedido: /^[A-Z0-9]{4,8}$/.test(data.order_id) ? data.order_id : '',
    Enviado: data.channel === 'sms' ? 'Texto' : data.channel === 'web' ? 'Web' : 'WhatsApp',
    Dia: DAYS[data.day] || DAYS.sat,
    Servicio: delivery ? 'Entrega a domicilio' : 'Para llevar',
    Pago: ['cash', 'zelle', 'card'].includes(data.pay) ? { cash: 'Efectivo', zelle: 'Zelle', card: 'Tarjeta' }[data.pay] : '',
    Platillos: items.join('\n'),
    // Delivery area first ("Queens — 123 Main St"), so the sheet needs no new column
    Direccion: delivery ? [cell(data.zone, 60), cell(data.address, 200)].filter(Boolean).join(' — ').slice(0, 260) : '',
    Nombre: cell(data.name, 80),
    Notas: cell(data.notes, 400),
    Idioma: data.lang === 'en' ? 'EN' : 'ES',
    Estado: 'Nuevo',
  };
  // Every order asks for a phone (we call on delivery); card orders need it.
  row.Telefono = phone;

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

  const pay = card ? await posPayLink(row.Pedido, row.Fecha) : null;
  return res.status(200).json({ ok: true, order: row.Pedido, pay });
}
