// ── Weekend order builder (fin-de-semana.html) ───────────────────
// Visitors pick Barbacoa de Chivo / Carnitas (by the pound, half tray or
// whole tray) and Consomé, choose Saturday or Sunday, pickup or delivery,
// and send the order as a WhatsApp or text message. While building, the
// order lives in this browser (localStorage). When they press send, a copy
// is also saved as a row in the owner's Google Sheet (api/weekend-order.js → SheetDB).
(function () {
  'use strict';

  var WHATSAPP_NUMBER = '13476862462';
  var SMS_NUMBER = '+13476862462';
  var STORE_KEY = 'blfm-weekend-order';
  // Vercel function that saves each sent order to the Google Sheet via
  // SheetDB (api/weekend-order.js; the SheetDB ID stays secret on Vercel).
  // Empty = orders aren't saved (sending still works).
  var ORDER_API = 'https://blfm-weekend-orders.vercel.app/api/weekend-order';

  // unit: 'lb' (by the pound) | 'media' (half tray) | 'entera' (whole tray) | 'unit' (consomé, for now)
  var DISHES = [
    { id: 'chivo', name: 'Barbacoa de Chivo', img: 'chivo-entero', units: ['lb', 'media', 'entera'], popular: true },
    { id: 'carnitas', name: 'Carnitas', img: 'carnitas', units: ['lb', 'media', 'entera'], popular: true },
    { id: 'consome', name: 'Consomé', units: ['unit'], soon: true }
  ];

  var DAYS = {
    sat: { es: 'Sábado', en: 'Saturday', addr: '1980 Unionport Rd, Bronx, NY 10462' },
    sun: { es: 'Domingo', en: 'Sunday', addr: '1208 Morrison Ave, Bronx, NY 10472' }
  };

  var T = {
    es: {
      intro: 'Elige lo que quieres, arma tu pedido y envíanoslo por WhatsApp o mensaje de texto.',
      favorite: 'Favorito',
      howMuch: '¿Cómo lo quieres?',
      units: { lb: 'Por libra', media: 'Media charola', entera: 'Charola entera', unit: 'Cantidad' },
      qtyLabel: function (u, n) {
        if (u === 'lb') return n + ' lb';
        if (u === 'media') return n + (n === 1 ? ' media charola' : ' medias charolas');
        if (u === 'entera') return n + (n === 1 ? ' charola entera' : ' charolas enteras');
        return String(n);
      },
      soon: 'Tamaños de consomé: muy pronto',
      less: 'Menos', more: 'Más',
      add: 'Agregar', added: 'Agregado ✓',
      orderTitle: 'Tu pedido',
      empty: 'Aún no has agregado nada. Elige arriba lo que quieres.',
      remove: 'Quitar',
      day: 'Día',
      service: 'Servicio',
      pickup: 'Para llevar', delivery: 'Entrega a domicilio',
      pay: '¿Cómo vas a pagar?',
      pays: { cash: 'Efectivo', zelle: 'Zelle', card: 'Tarjeta' },
      address: 'Dirección de entrega',
      addressPh: 'Calle, número, apto.',
      name: 'Tu nombre',
      namePh: 'Opcional',
      notes: 'Notas',
      notesPh: 'Hora de recogida, salsas, etc. (opcional)',
      sendWa: 'Enviar por WhatsApp',
      sendSms: 'Enviar por texto',
      sendHint: 'Se abre WhatsApp o tu app de mensajes con el pedido escrito. Te confirmamos precio y hora.',
      needItems: 'Agrega al menos un platillo para enviar tu pedido.',
      bar: function (n) { return 'Tu pedido · ' + n; },
      barGo: 'Ver y enviar',
      msgHello: '¡Hola Buffet Lucia\'s! 🎄 Quiero hacer un pedido de fin de semana:',
      msgOrder: 'Pedido #',
      msgDay: 'Día', msgService: 'Servicio', msgPay: 'Pago', msgAddress: 'Dirección', msgName: 'Nombre', msgNotes: 'Notas',
      msgThanks: '¡Gracias!'
    },
    en: {
      intro: 'Pick what you want, build your order and send it to us by WhatsApp or text message.',
      favorite: 'Favorite',
      howMuch: 'How would you like it?',
      units: { lb: 'By the pound', media: 'Half tray', entera: 'Whole tray', unit: 'Quantity' },
      qtyLabel: function (u, n) {
        if (u === 'lb') return n + ' lb';
        if (u === 'media') return n + (n === 1 ? ' half tray' : ' half trays');
        if (u === 'entera') return n + (n === 1 ? ' whole tray' : ' whole trays');
        return String(n);
      },
      soon: 'Consomé sizes: coming soon',
      less: 'Less', more: 'More',
      add: 'Add', added: 'Added ✓',
      orderTitle: 'Your order',
      empty: 'Nothing added yet. Pick what you want above.',
      remove: 'Remove',
      day: 'Day',
      service: 'Service',
      pickup: 'Pickup', delivery: 'Delivery',
      pay: 'How will you pay?',
      pays: { cash: 'Cash', zelle: 'Zelle', card: 'Card' },
      address: 'Delivery address',
      addressPh: 'Street, number, apt.',
      name: 'Your name',
      namePh: 'Optional',
      notes: 'Notes',
      notesPh: 'Pickup time, salsas, etc. (optional)',
      sendWa: 'Send by WhatsApp',
      sendSms: 'Send by text',
      sendHint: 'WhatsApp or your messages app opens with the order written out. We\'ll confirm price and time.',
      needItems: 'Add at least one dish to send your order.',
      bar: function (n) { return 'Your order · ' + n; },
      barGo: 'Review & send',
      msgHello: 'Hi Buffet Lucia\'s! 🎄 I\'d like to place a weekend order:',
      msgOrder: 'Order #',
      msgDay: 'Day', msgService: 'Service', msgPay: 'Payment', msgAddress: 'Address', msgName: 'Name', msgNotes: 'Notes',
      msgThanks: 'Thank you!'
    }
  };

  var root = document.getElementById('wk-builder');
  if (!root) return;

  function lang() { return document.documentElement.lang === 'en' ? 'en' : 'es'; }
  function t(k) { return T[lang()][k]; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function dish(id) { for (var i = 0; i < DISHES.length; i++) if (DISHES[i].id === id) return DISHES[i]; return null; }

  // Default day: Sunday on Sundays (New York time), otherwise Saturday
  function defaultDay() {
    try {
      var wd = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short' }).format(new Date());
      return wd === 'Sun' ? 'sun' : 'sat';
    } catch (e) { return 'sat'; }
  }

  // ---------- state ----------
  var state = { lines: [], day: defaultDay(), service: 'pickup', pay: '', address: '', name: '', notes: '' };
  var orderId = null; // short code in the message and the sheet row; new whenever the order changes
  var picks = {}; // per dish: { unit, qty } still being chosen on the card

  try {
    var saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && Array.isArray(saved.lines)) {
      state.lines = saved.lines.filter(function (l) {
        var d = dish(l.id);
        return d && d.units.indexOf(l.unit) !== -1 && l.qty > 0 && l.qty < 1000;
      });
      if (DAYS[saved.day]) state.day = saved.day;
      if (saved.service === 'delivery') state.service = 'delivery';
      if (['cash', 'zelle', 'card'].indexOf(saved.pay) !== -1) state.pay = saved.pay;
      state.address = String(saved.address || '').slice(0, 200);
      state.name = String(saved.name || '').slice(0, 80);
      state.notes = String(saved.notes || '').slice(0, 400);
    }
  } catch (e) { /* storage blocked or bad data: start fresh */ }

  DISHES.forEach(function (d) { picks[d.id] = { unit: d.units[0], qty: 1 }; });

  function save() {
    orderId = null;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage blocked */ }
  }

  function count() { return state.lines.length; }

  // ---------- rendering ----------
  var ICON_SOUP = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 12c-3 4 3 6 0 10M32 10c-3 4 3 6 0 10M42 12c-3 4 3 6 0 10" fill="none" stroke="#c4182d" stroke-width="3" stroke-linecap="round"/><path d="M8 30h48c0 13-10 22-24 22S8 43 8 30z" fill="#c4182d"/><path d="M8 30h48" stroke="#8d0c1b" stroke-width="4" stroke-linecap="round"/><path d="M20 56h24" stroke="#8d0c1b" stroke-width="4" stroke-linecap="round"/><circle cx="22" cy="38" r="3" fill="#fff" opacity=".35"/></svg>';

  function stepper(id, value, label, kind) {
    return '<div class="wk-step" role="group" aria-label="' + esc(t('units').unit) + '">' +
      '<button type="button" class="wk-step-btn" data-' + kind + '="' + id + '" data-delta="-1" aria-label="' + esc(t('less')) + '"' + (value <= 1 && kind === 'pick' ? ' disabled' : '') + '>−</button>' +
      '<output class="wk-step-val" aria-live="polite">' + esc(label) + '</output>' +
      '<button type="button" class="wk-step-btn" data-' + kind + '="' + id + '" data-delta="1" aria-label="' + esc(t('more')) + '">+</button>' +
      '</div>';
  }

  function cardHtml(d) {
    var p = picks[d.id];
    var media = d.img
      ? '<img class="wk-photo" src="./imgs/catering/sm/' + d.img + '.webp" alt="" width="400" height="533" loading="lazy" decoding="async">'
      : '<div class="wk-photo wk-photo--icon">' + ICON_SOUP + '</div>';
    var opts = d.units.length > 1
      ? '<fieldset class="wk-opts"><legend>' + esc(t('howMuch')) + '</legend>' +
        d.units.map(function (u) {
          return '<label class="wk-chip"><input type="radio" name="wk-u-' + d.id + '" value="' + u + '" data-unit="' + d.id + '"' +
            (p.unit === u ? ' checked' : '') + '><span>' + esc(t('units')[u]) + '</span></label>';
        }).join('') + '</fieldset>'
      : '';
    return '<article class="wk-dish wx-snowy" data-id="' + d.id + '">' + media +
      '<div class="wk-body">' +
      '<h3 class="wk-name">' + esc(d.name) +
      (d.popular ? ' <span class="wk-badge">' + esc(t('favorite')) + '</span>' : '') + '</h3>' +
      (d.soon ? '<p class="wk-soon">' + esc(t('soon')) + '</p>' : '') +
      opts +
      '<div class="wk-row">' + stepper(d.id, p.qty, t('qtyLabel')(p.unit, p.qty), 'pick') +
      '<button type="button" class="wk-add" data-add="' + d.id + '"><span aria-hidden="true">+</span> ' + esc(t('add')) + '</button>' +
      '</div></div></article>';
  }

  function lineHtml(l, i) {
    var d = dish(l.id);
    return '<li class="wk-line">' +
      '<div class="wk-line-text"><strong>' + esc(d.name) + '</strong>' +
      (l.unit !== 'unit' ? '<span>' + esc(t('units')[l.unit]) + '</span>' : '') + '</div>' +
      stepper(i, l.qty, t('qtyLabel')(l.unit, l.qty), 'line') +
      '<button type="button" class="wk-remove" data-remove="' + i + '" aria-label="' + esc(t('remove') + ': ' + d.name) + '">×</button>' +
      '</li>';
  }

  function radios(name, items, current) {
    return items.map(function (it) {
      return '<label class="wk-chip"><input type="radio" name="' + name + '" value="' + it[0] + '"' +
        (current === it[0] ? ' checked' : '') + '><span>' + it[1] + '</span></label>';
    }).join('');
  }

  function orderHtml() {
    var L = lang();
    var dayItems = Object.keys(DAYS).map(function (k) {
      return [k, esc(DAYS[k][L]) + '<small>' + esc(DAYS[k].addr.split(',')[0]) + '</small>'];
    });
    return '<section class="wk-order wx-snowy" id="wk-order" aria-labelledby="wk-order-title">' +
      '<h2 class="wk-order-title" id="wk-order-title">' + esc(t('orderTitle')) +
      ' <span class="wk-count">' + count() + '</span></h2>' +
      (count()
        ? '<ul class="wk-lines">' + state.lines.map(lineHtml).join('') + '</ul>'
        : '<p class="wk-empty">' + esc(t('empty')) + '</p>') +
      '<fieldset class="wk-field wk-days"><legend>' + esc(t('day')) + '</legend>' + radios('wk-day', dayItems, state.day) + '</fieldset>' +
      '<fieldset class="wk-field"><legend>' + esc(t('service')) + '</legend>' +
      radios('wk-service', [['pickup', esc(t('pickup'))], ['delivery', esc(t('delivery'))]], state.service) + '</fieldset>' +
      '<fieldset class="wk-field"><legend>' + esc(t('pay')) + '</legend>' +
      radios('wk-pay', ['cash', 'zelle', 'card'].map(function (k) { return [k, esc(t('pays')[k])]; }), state.pay) + '</fieldset>' +
      '<label class="wk-input"' + (state.service === 'delivery' ? '' : ' hidden') + ' id="wk-address-wrap"><span>' + esc(t('address')) + '</span>' +
      '<input type="text" id="wk-address" autocomplete="street-address" maxlength="200" placeholder="' + esc(t('addressPh')) + '" value="' + esc(state.address) + '"></label>' +
      '<label class="wk-input"><span>' + esc(t('name')) + '</span>' +
      '<input type="text" id="wk-name" autocomplete="name" maxlength="80" placeholder="' + esc(t('namePh')) + '" value="' + esc(state.name) + '"></label>' +
      '<label class="wk-input"><span>' + esc(t('notes')) + '</span>' +
      '<textarea id="wk-notes" rows="2" maxlength="400" placeholder="' + esc(t('notesPh')) + '">' + esc(state.notes) + '</textarea></label>' +
      '<div class="wk-send">' +
      '<a class="wk-btn wk-btn--wa" id="wk-wa" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> ' + esc(t('sendWa')) + '</a>' +
      '<a class="wk-btn wk-btn--sms" id="wk-sms"><i class="fa-solid fa-comment-sms" aria-hidden="true"></i> ' + esc(t('sendSms')) + '</a>' +
      '</div>' +
      '<p class="wk-hint" id="wk-hint">' + esc(count() ? t('sendHint') : t('needItems')) + '</p>' +
      '</section>';
  }

  var orderBox, bar;

  function render() {
    root.innerHTML =
      '<p class="wk-intro">' + esc(t('intro')) + '</p>' +
      '<div class="wk-dishes">' + DISHES.map(cardHtml).join('') + '</div>' +
      '<div id="wk-order-slot">' + orderHtml() + '</div>';
    orderBox = document.getElementById('wk-order');
    renderBar();
    updateLinks();
  }

  function renderOrder() {
    var slot = document.getElementById('wk-order-slot');
    var focusId = document.activeElement && document.activeElement.id;
    slot.innerHTML = orderHtml();
    orderBox = document.getElementById('wk-order');
    if (focusId && document.getElementById(focusId)) document.getElementById(focusId).focus();
    renderBar();
    updateLinks();
  }

  function renderBar() {
    if (!bar) {
      bar = document.createElement('a');
      bar.className = 'wk-bar';
      bar.href = '#wk-order';
      document.body.appendChild(bar);
      bar.addEventListener('click', function (e) {
        e.preventDefault();
        orderBox.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      });
    }
    bar.innerHTML = '<i class="fa-solid fa-basket-shopping" aria-hidden="true"></i><span>' + esc(t('bar')(count())) +
      '</span><strong>' + esc(t('barGo')) + ' ›</strong>';
    syncBar();
  }

  var orderVisible = false;
  function syncBar() {
    if (bar) bar.classList.toggle('is-on', count() > 0 && !orderVisible);
  }

  // ---------- message ----------
  function message() {
    var L = lang();
    var d = DAYS[state.day];
    var rows = [t('msgHello'), t('msgOrder') + orderId, ''];
    state.lines.forEach(function (l) {
      var x = dish(l.id);
      rows.push('• ' + x.name + ': ' + t('qtyLabel')(l.unit, l.qty));
    });
    rows.push('');
    rows.push(t('msgDay') + ': ' + d[L] + ' (' + d.addr + ')');
    rows.push(t('msgService') + ': ' + (state.service === 'delivery' ? t('delivery') : t('pickup')));
    if (state.pay) rows.push(t('msgPay') + ': ' + t('pays')[state.pay]);
    if (state.service === 'delivery' && state.address.trim()) rows.push(t('msgAddress') + ': ' + state.address.trim());
    if (state.name.trim()) rows.push(t('msgName') + ': ' + state.name.trim());
    if (state.notes.trim()) rows.push(t('msgNotes') + ': ' + state.notes.trim());
    rows.push('');
    rows.push(t('msgThanks'));
    return rows.join('\n');
  }

  function updateLinks() {
    var wa = document.getElementById('wk-wa');
    var sms = document.getElementById('wk-sms');
    if (!wa) return;
    var has = count() > 0;
    if (!orderId) orderId = newOrderId();
    var msg = encodeURIComponent(message());
    wa.href = 'https://wa.me/' + WHATSAPP_NUMBER + (has ? '?text=' + msg : '');
    sms.href = 'sms:' + SMS_NUMBER + (has ? '?&body=' + msg : '');
    [wa, sms].forEach(function (a) {
      a.classList.toggle('is-off', !has);
      a.setAttribute('aria-disabled', has ? 'false' : 'true');
    });
    var hint = document.getElementById('wk-hint');
    if (hint) hint.textContent = has ? t('sendHint') : t('needItems');
  }

  // 4 letters/digits without look-alikes (0/O, 1/I/L)
  function newOrderId() {
    var abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', out = '';
    for (var i = 0; i < 4; i++) out += abc[Math.floor(Math.random() * abc.length)];
    return out;
  }

  // Save a copy to the Google Sheet (through ORDER_API). Sent as text/plain
  // (no CORS preflight) with keepalive, so it still finishes while WhatsApp or
  // the messages app opens. It never blocks or delays sending the message.
  // One row per order: pressing WhatsApp and then Text for the same order
  // (same order #) saves it once.
  var savedIds = {};

  function saveToSheet(channel) {
    if (!ORDER_API || !count() || savedIds[orderId]) return;
    var id = orderId;
    savedIds[id] = true;
    var body = JSON.stringify({
      order_id: id, channel: channel, lang: lang(), lines: state.lines,
      day: state.day, service: state.service, pay: state.pay, address: state.address, name: state.name, notes: state.notes
    });
    try {
      fetch(ORDER_API, { method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body })
        .then(function (r) { if (!r.ok) savedIds[id] = false; })
        .catch(function () { savedIds[id] = false; });
    } catch (e) { /* old browser: the message still goes out */ }
  }

  // ---------- actions ----------
  function updateCard(id) {
    var card = root.querySelector('.wk-dish[data-id="' + id + '"]');
    var p = picks[id];
    card.querySelector('.wk-step-val').textContent = t('qtyLabel')(p.unit, p.qty);
    card.querySelector('[data-pick][data-delta="-1"]').disabled = p.qty <= 1;
  }

  function addPick(id) {
    var p = picks[id];
    var existing = null;
    state.lines.forEach(function (l) { if (l.id === id && l.unit === p.unit) existing = l; });
    if (existing) existing.qty = Math.min(existing.qty + p.qty, 999);
    else state.lines.push({ id: id, unit: p.unit, qty: p.qty });
    save();
    renderOrder();
    var btn = root.querySelector('[data-add="' + id + '"]');
    btn.classList.add('is-done');
    btn.innerHTML = esc(t('added'));
    setTimeout(function () {
      btn.classList.remove('is-done');
      btn.innerHTML = '<span aria-hidden="true">+</span> ' + esc(t('add'));
    }, 1400);
    var c = orderBox.querySelector('.wk-count');
    if (c) { c.classList.remove('is-bump'); void c.offsetWidth; c.classList.add('is-bump'); }
    if (bar) { bar.classList.remove('is-bump'); void bar.offsetWidth; bar.classList.add('is-bump'); }
  }

  root.addEventListener('click', function (e) {
    var b = e.target.closest('button, a');
    if (!b) return;
    if (b.dataset.pick) {
      var p = picks[b.dataset.pick];
      p.qty = Math.max(1, Math.min(p.qty + Number(b.dataset.delta), 999));
      updateCard(b.dataset.pick);
    } else if (b.dataset.add) {
      addPick(b.dataset.add);
    } else if (b.dataset.line !== undefined) {
      var l = state.lines[Number(b.dataset.line)];
      l.qty += Number(b.dataset.delta);
      if (l.qty < 1) state.lines.splice(Number(b.dataset.line), 1);
      save();
      renderOrder();
    } else if (b.dataset.remove !== undefined) {
      state.lines.splice(Number(b.dataset.remove), 1);
      save();
      renderOrder();
    } else if (b.id === 'wk-wa' || b.id === 'wk-sms') {
      if (!count()) {
        e.preventDefault();
        var first = root.querySelector('.wk-add');
        if (first) first.focus();
      } else {
        saveToSheet(b.id === 'wk-wa' ? 'whatsapp' : 'sms');
      }
    }
  });

  root.addEventListener('change', function (e) {
    var el = e.target;
    if (el.dataset.unit) {
      picks[el.dataset.unit].unit = el.value;
      updateCard(el.dataset.unit);
    } else if (el.name === 'wk-day') {
      state.day = el.value; save(); updateLinks();
    } else if (el.name === 'wk-pay') {
      state.pay = el.value; save(); updateLinks();
    } else if (el.name === 'wk-service') {
      state.service = el.value; save();
      document.getElementById('wk-address-wrap').hidden = el.value !== 'delivery';
      updateLinks();
    }
  });

  root.addEventListener('input', function (e) {
    var id = e.target.id;
    if (id === 'wk-address') state.address = e.target.value;
    else if (id === 'wk-name') state.name = e.target.value;
    else if (id === 'wk-notes') state.notes = e.target.value;
    else return;
    save();
    updateLinks();
  });

  render();

  // Hide the floating bar while the order box itself is on screen
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      orderVisible = entries[0].isIntersecting;
      syncBar();
    });
    io.observe(document.getElementById('wk-order-slot'));
  }

  // Re-render in the new language when the ES/EN toggle changes <html lang>
  new MutationObserver(function () { render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
