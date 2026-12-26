// node --test test/  (no packages needed)
// api/weekend-order.js: card orders need a phone, save it, and ask the POS
// for the customer's pay link with a signed request. Throwaway values only.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const handler = require('../api/weekend-order.js');

const SECRET = 'test-link-secret';
const POS = 'https://pos.example.com';

function mockRes() {
  const res = { statusCode: 200, headers: {}, body: undefined };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  res.end = () => res;
  return res;
}

let calls;
function useFetch(posAnswer) {
  calls = [];
  global.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    if (String(url).startsWith('https://sheetdb.io/')) return { ok: true, status: 201, json: async () => ({ created: 1 }), text: async () => '' };
    if (String(url).startsWith(POS)) return { ok: posAnswer.status < 400, status: posAnswer.status, json: async () => posAnswer.body };
    throw new Error('unexpected fetch ' + url);
  };
}

async function send(data) {
  const res = mockRes();
  const req = {
    method: 'POST',
    headers: { origin: 'https://buffetluciasfiestamexicana.com', 'x-forwarded-for': '203.0.113.' + Math.floor(Math.random() * 200) },
    body: JSON.stringify(data),
  };
  await handler(req, res);
  return res;
}

const order = (extra) => Object.assign({ order_id: 'K7Q2', channel: 'web', lang: 'es', lines: [{ id: 'carnitas', unit: 'lb', qty: 2 }], day: 'sat', service: 'pickup', name: 'Pat Test' }, extra);

test.beforeEach(() => {
  process.env.SHEETDB_ID = 'test-sheet';
  process.env.POS_BASE_URL = POS;
  process.env.WEEKEND_LINK_SECRET = SECRET;
});

test('a card order needs a phone', async () => {
  useFetch({ status: 200, body: {} });
  const res = await send(order({ pay: 'card', phone: '12' }));
  assert.equal(res.statusCode, 400);
  assert.equal(calls.length, 0);
});

test('a card order saves the phone and returns the signed pay link', async () => {
  const payUrl = POS + '/pay?id=701&token=t&share=1';
  const invoiceUrl = POS + '/invoice?id=701&token=t&share=1';
  useFetch({ status: 200, body: { id: '701', payUrl, invoiceUrl } });
  const res = await send(order({ pay: 'card', phone: '(347) 555-0100' }));
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.pay, { payUrl, invoiceUrl });
  const row = JSON.parse(calls[0].init.body).data[0];
  assert.equal(row.Telefono, '347-555-0100');
  assert.equal(row.Pago, 'Tarjeta');
  assert.equal(row.Enviado, 'Web');
  const sent = JSON.parse(calls[1].init.body);
  assert.equal(sent.action, 'weekendCheckout');
  const expected = crypto.createHmac('sha256', SECRET).update(sent.ts + '.' + sent.payload).digest('hex');
  assert.equal(sent.sig, expected);
  assert.deepEqual(JSON.parse(sent.payload), { pedido: 'K7Q2', fecha: row.Fecha });
});

test('no prices yet: the order is saved and the link comes later', async () => {
  useFetch({ status: 409, body: { code: 'no_prices' } });
  const res = await send(order({ pay: 'card', phone: '3475550100' }));
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.pay, null);
});

test('a link to anywhere but the POS is ignored', async () => {
  useFetch({ status: 200, body: { payUrl: 'https://evil.example/pay', invoiceUrl: 'https://evil.example/i' } });
  const res = await send(order({ pay: 'card', phone: '3475550100' }));
  assert.equal(res.body.pay, null);
});

test('cash and Zelle orders work as before: no phone, no POS call', async () => {
  useFetch({ status: 200, body: {} });
  const res = await send(order({ pay: 'cash', phone: '3475550100' }));
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.pay, null);
  assert.equal(calls.length, 1);
  assert.equal(JSON.parse(calls[0].init.body).data[0].Telefono, undefined);
});

test('without the POS settings a card order still saves', async () => {
  delete process.env.WEEKEND_LINK_SECRET;
  useFetch({ status: 200, body: {} });
  const res = await send(order({ pay: 'card', phone: '3475550100' }));
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.pay, null);
  assert.equal(calls.length, 1);
});

test('chivo tacos are saved to the sheet', async () => {
  useFetch({ status: 200, body: {} });
  const res = await send(order({ pay: 'cash', lines: [{ id: 'chivo', unit: 'taco', qty: 3 }] }));
  assert.equal(res.statusCode, 200);
  const sheet = calls.find((c) => c.url.startsWith('https://sheetdb.io/'));
  assert.ok(sheet && String(sheet.init.body).includes('Barbacoa de Chivo: 3 tacos'));
});

test('carnitas tacos are saved to the sheet', async () => {
  useFetch({ status: 200, body: {} });
  const res = await send(order({ pay: 'cash', lines: [{ id: 'carnitas', unit: 'taco', qty: 1 }] }));
  assert.equal(res.statusCode, 200);
  const sheet = calls.find((c) => c.url.startsWith('https://sheetdb.io/'));
  assert.ok(sheet && String(sheet.init.body).includes('Carnitas: 1 taco'));
});

test('delivery area goes first in the address column', async () => {
  useFetch({ status: 200, body: {} });
  const res = await send(order({ pay: 'cash', service: 'delivery', zone: 'Queens', address: '45-10 Greenpoint Ave' }));
  assert.equal(res.statusCode, 200);
  const sheet = calls.find((c) => c.url.startsWith('https://sheetdb.io/'));
  assert.ok(String(sheet.init.body).includes('Queens — 45-10 Greenpoint Ave'));
});

test('pickup orders leave the address column empty even if an area was sent', async () => {
  useFetch({ status: 200, body: {} });
  const res = await send(order({ pay: 'cash', service: 'pickup', zone: 'Queens', address: 'x' }));
  assert.equal(res.statusCode, 200);
  const sheet = calls.find((c) => c.url.startsWith('https://sheetdb.io/'));
  assert.ok(!String(sheet.init.body).includes('Queens'));
});

test('half-litre sodas are saved to the sheet', async () => {
  useFetch({ status: 200, body: {} });
  const res = await send(order({ pay: 'cash', lines: [{ id: 'refresco', unit: 'coca', qty: 2 }, { id: 'refresco', unit: 'pepsi', qty: 1 }] }));
  assert.equal(res.statusCode, 200);
  const body = String(calls.find((c) => c.url.startsWith('https://sheetdb.io/')).init.body);
  assert.ok(body.includes('Refresco medio litro: 2 Coca-Cola'));
  assert.ok(body.includes('Refresco medio litro: 1 Pepsi'));
});
