// ── Weekend order builder (fin-de-semana.html) ───────────────────
// Visitors pick Barbacoa de Chivo / Carnitas (by the pound, half tray or
// whole tray) and Consomé, choose Saturday or Sunday, pickup or delivery,
// and send the order as a WhatsApp or text message. While building, the
// order lives in this browser (localStorage). When they press send, a copy
// is also saved as a row in the owner's Google Sheet (api/weekend-order.js → SheetDB).
// Every order asks for a phone (we call on delivery). Paying by card: instead of sending
// right away the customer taps "Get my payment link". The order is saved
// and, once the restaurant has set its prices, comes back with the
// customer's own invoice + pay-by-card link (made by the POS app). The link
// then also goes in the WhatsApp / text message.
(function () {
  'use strict';

  var WHATSAPP_NUMBER = '13476862462';
  var SMS_NUMBER = '+13476862462';
  var STORE_KEY = 'blfm-weekend-order';
  // Vercel function that saves each sent order to the Google Sheet via
  // SheetDB (api/weekend-order.js; the SheetDB ID stays secret on Vercel).
  // Empty = orders aren't saved (sending still works).
  var ORDER_API = 'https://blfm-weekend-orders.vercel.app/api/weekend-order';
  // Work in progress: while false, customers can build an order but the send
  // buttons (WhatsApp, text, card payment link) are locked and nothing is
  // sent or saved. Set to true when weekend orders open.
  var ORDERS_OPEN = false;
  // Payment choices shown to customers. Card is hidden until the POS has
  // weekend prices (planned for January 2027); add 'card' back then.
  var PAY_OPTIONS = ['cash', 'zelle'];
  // Where Zelle payments go (from the restaurant's Zelle QR code)
  var ZELLE = { phone: '3476862462', shown: '(347) 686-2462', name: 'LUCIA' };

  // unit: 'lb' (by the pound) | 'media' (half tray) | 'entera' (whole tray) | 'taco' (tacos) | 'unit' (consomé, for now)
  //       | 'coca' / 'pepsi' (half-litre sodas: for drinks the options are the flavours)
  // name: the menu card title. short: what the order and the message say.
  // The sheet keeps the full name (the POS prices orders by it).
  var DISHES = [
    { id: 'chivo', name: 'Barbacoa de Chivo', short: 'Chivo', img: 'chivo-media-weekend', unitImg: { lb: 'chivo-libra', entera: 'chivo-entera-3', taco: 'chivo-taco-2' }, units: ['taco', 'lb', 'media', 'entera'], popular: true, isNew: true },
    // unitImg: a different photo per option; null = no photo for that option
    // (carnitas: no photo for media charola for now)
    // photoTop: the photo goes across the top of the card, full width (wide photos)
    { id: 'carnitas', name: 'Carnitas', unitImg: { lb: 'carnitas-libra-2', media: null, entera: 'carnitas-entera-2', taco: 'carnitas-taco' }, units: ['taco', 'lb', 'media', 'entera'], popular: true, isNew: true },
    { id: 'consome', name: 'Consomé', img: 'consome', units: ['unit'], soon: true, isNew: true },
    // icon: drawn instead of a photo. optsLabel: the options' question ('Which one?')
    { id: 'refresco', name: 'Refresco (medio litro)', short: 'Refresco', icon: 'drink', optsLabel: 'whichOne', units: ['coca', 'pepsi'] }
  ];

  var DAYS = {
    sat: { es: 'Sábado', en: 'Saturday', addr: '1980 Unionport Rd, Bronx, NY 10462' },
    sun: { es: 'Domingo', en: 'Sunday', addr: '1208 Morrison Ave, Bronx, NY 10472' }
  };

  // Where pickup orders are picked up: the address of the chosen day (DAYS).
  function pickupNoteHtml() {
    var L = lang(), d = DAYS[state.day];
    var where = d
      ? '<a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(d.addr) + '" target="_blank" rel="noopener">' + esc(d.addr) + '</a>'
      : Object.keys(DAYS).map(function (k) { return esc(DAYS[k][L]) + ': ' + esc(DAYS[k].addr.split(',')[0]); }).join(' · ');
    return '<i class="fa-solid fa-location-dot" aria-hidden="true"></i><span>' +
      esc(d ? t('pickupAt')(d[L]) : t('pickupWhere')) + ' ' + where + '</span>';
  }

  var T = {
    es: {
      intro: 'Elige lo que quieres, arma tu pedido y envíanoslo por WhatsApp o mensaje de texto.',
      soonTitle: 'Pedidos en línea: ¡muy pronto!',
      soonText: 'Estamos preparando esta página para que puedas ordenar desde aquí. Ya puedes ver el menú; por ahora, llámanos al (347) 686-2462 para hacer tu pedido.',
      favorite: 'Favorito',
      howMuch: '¿Cómo lo quieres?',
      units: { lb: 'Por libra', media: 'Media charola', entera: 'Charola entera', taco: 'Tacos', coca: 'Coca-Cola', pepsi: 'Pepsi', unit: 'Cantidad' },
      whichOne: '¿Cuál quieres?',
      qtyLabel: function (u, n) {
        if (u === 'lb') return n + ' lb';
        if (u === 'media') return n + (n === 1 ? ' media charola' : ' medias charolas');
        if (u === 'entera') return n + (n === 1 ? ' charola entera' : ' charolas enteras');
        if (u === 'taco') return n + (n === 1 ? ' taco' : ' tacos');
        if (u === 'coca') return n + ' Coca-Cola';
        if (u === 'pepsi') return n + ' Pepsi';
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
      zone: 'Zona de entrega',
      zoneAny: 'Elige la zona…',
      zones: { bronx: 'Bronx', manhattan: 'Manhattan', brooklyn: 'Brooklyn', queens: 'Queens', staten: 'Staten Island', whiteplains: 'White Plains', yonkers: 'Yonkers', harrison: 'Harrison', otra: 'Otra zona' },
      zoneOther: '¿Qué zona o ciudad?',
      zoneOtherPh: 'Ej.: New Rochelle',
      name: 'Tu nombre',
      namePh: 'Nombre y apellido',
      required: 'obligatorio',
      missing: function (list) { return 'Para enviar tu pedido falta: ' + list + '.'; },
      notes: 'Notas',
      notesPh: 'Hora de recogida, salsas, etc. (opcional)',
      sendWa: 'Enviar por WhatsApp',
      sendSms: 'Enviar por texto',
      sendHint: 'Se abre WhatsApp o tu app de mensajes con el pedido escrito. Te confirmamos precio y hora.',
      needItems: 'Agrega al menos un platillo para enviar tu pedido.',
      ordersSoon: 'Muy pronto podrás enviar tu pedido desde aquí. Por ahora, llámanos al (347) 686-2462.',
      bar: function (n) { return 'Tu pedido · ' + n; },
      barGo: 'Ver y enviar',
      phone: 'Tu teléfono',
      phonePh: '10 dígitos, para avisarte de tu pedido',
      badPhone: 'teléfono de 10 dígitos',
      pickupAt: function (day) { return 'Recoges tu pedido el ' + day.toLowerCase() + ' en'; },
      pickupWhere: 'Lugar de recogida —',
      zoomHint: 'Toca para ampliar', zoomLabel: 'Ampliar foto', close: 'Cerrar', newPhoto: 'Nuevo',
      zelleTo: 'Paga por Zelle a:',
      zelleName: function (n) { return 'a nombre de ' + n; },
      zelleWhen: 'Paga cuando te confirmemos el total, y pon tu número de pedido en la nota del Zelle.',
      copy: 'Copiar', copied: 'Copiado ✓',
      deliveryNote: 'La entrega tiene un cargo adicional según tu zona; te lo confirmamos con tu pedido. Al llegar te llamamos: baja a la entrada a recoger tu pedido. No subimos a los apartamentos.',
      getLink: 'Obtener mi enlace de pago',
      getting: 'Guardando tu pedido…',
      cardHint: 'Guarda tu pedido para recibir tu enlace para pagar con tarjeta.',
      needPhone: 'Escribe tu teléfono (10 dígitos) para pagar con tarjeta.',
      payNow: 'Pagar con tarjeta',
      viewInvoice: 'Ver mi factura',
      linkReady: function (id) { return '¡Listo! Pedido #' + id + ' guardado. Ve tu factura y paga con tarjeta. Mándanos también el pedido por WhatsApp o texto.'; },
      linkLater: function (id) { return 'Pedido #' + id + ' guardado. Te mandamos el enlace para pagar con tarjeta. Mándanos el pedido por WhatsApp o texto.'; },
      saveFailed: 'No se pudo guardar ahora. Mándanos el pedido por WhatsApp o texto y te mandamos el enlace de pago.',
      msgHello: '¡Hola Buffet Lucia\'s! 🥂 Quiero hacer un pedido de fin de semana:',
      msgOrder: 'Pedido #',
      msgPhone: 'Teléfono', msgPayLink: 'Mi factura y pago con tarjeta',
      msgDay: 'Día', msgService: 'Servicio', msgPay: 'Pago', msgAddress: 'Dirección', msgName: 'Nombre', msgNotes: 'Notas',
      msgThanks: '¡Gracias!'
    },
    en: {
      intro: 'Pick what you want, build your order and send it to us by WhatsApp or text message.',
      soonTitle: 'Online orders: coming soon!',
      soonText: 'We\'re getting this page ready so you can order right here. You can already browse the menu; for now, call us at (347) 686-2462 to place your order.',
      favorite: 'Favorite',
      howMuch: 'How would you like it?',
      units: { lb: 'By the pound', media: 'Half tray', entera: 'Whole tray', taco: 'Tacos', coca: 'Coca-Cola', pepsi: 'Pepsi', unit: 'Quantity' },
      whichOne: 'Which one?',
      qtyLabel: function (u, n) {
        if (u === 'lb') return n + ' lb';
        if (u === 'media') return n + (n === 1 ? ' half tray' : ' half trays');
        if (u === 'entera') return n + (n === 1 ? ' whole tray' : ' whole trays');
        if (u === 'taco') return n + (n === 1 ? ' taco' : ' tacos');
        if (u === 'coca') return n + ' Coca-Cola';
        if (u === 'pepsi') return n + ' Pepsi';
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
      zone: 'Delivery area',
      zoneAny: 'Choose the area…',
      zones: { bronx: 'Bronx', manhattan: 'Manhattan', brooklyn: 'Brooklyn', queens: 'Queens', staten: 'Staten Island', whiteplains: 'White Plains', yonkers: 'Yonkers', harrison: 'Harrison', otra: 'Other area' },
      zoneOther: 'Which area or town?',
      zoneOtherPh: 'e.g. New Rochelle',
      name: 'Your name',
      namePh: 'First and last name',
      required: 'required',
      missing: function (list) { return 'To send your order, please fill in: ' + list + '.'; },
      notes: 'Notes',
      notesPh: 'Pickup time, salsas, etc. (optional)',
      sendWa: 'Send by WhatsApp',
      sendSms: 'Send by text',
      sendHint: 'WhatsApp or your messages app opens with the order written out. We\'ll confirm price and time.',
      needItems: 'Add at least one dish to send your order.',
      ordersSoon: 'Soon you\'ll be able to send your order from here. For now, call us at (347) 686-2462.',
      bar: function (n) { return 'Your order · ' + n; },
      barGo: 'Review & send',
      phone: 'Your phone',
      phonePh: '10 digits, so we can reach you',
      badPhone: '10-digit phone',
      pickupAt: function (day) { return 'Pick up your order on ' + day + ' at'; },
      pickupWhere: 'Pickup location —',
      zoomHint: 'Tap to enlarge', zoomLabel: 'Enlarge photo', close: 'Close', newPhoto: 'New',
      zelleTo: 'Pay by Zelle to:',
      zelleName: function (n) { return 'name: ' + n; },
      zelleWhen: 'Pay once we confirm your total, and put your order number in the Zelle memo.',
      copy: 'Copy', copied: 'Copied ✓',
      deliveryNote: 'Delivery has an extra fee depending on your area; we confirm it with your order. We\'ll call when we arrive: please come down to the entrance to get your order. We don\'t go up to apartments.',
      getLink: 'Get my payment link',
      getting: 'Saving your order…',
      cardHint: 'Save your order to get your link to pay by card.',
      needPhone: 'Type your phone (10 digits) to pay by card.',
      payNow: 'Pay by card',
      viewInvoice: 'See my invoice',
      linkReady: function (id) { return 'Done! Order #' + id + ' is saved. See your invoice and pay by card. Please also send us the order by WhatsApp or text.'; },
      linkLater: function (id) { return 'Order #' + id + ' is saved. We\'ll send you the link to pay by card. Please send us the order by WhatsApp or text.'; },
      saveFailed: 'We couldn\'t save it right now. Send us the order by WhatsApp or text and we\'ll send you the payment link.',
      msgHello: 'Hi Buffet Lucia\'s! 🥂 I\'d like to place a weekend order:',
      msgOrder: 'Order #',
      msgPhone: 'Phone', msgPayLink: 'My invoice & card payment',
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

  // ---------- state ----------
  var state = { lines: [], day: '', service: '', pay: '', zone: '', zoneOther: '', address: '', name: '', phone: '', notes: '' };
  var ZONE_KEYS = ['bronx', 'manhattan', 'brooklyn', 'queens', 'staten', 'whiteplains', 'yonkers', 'harrison', 'otra'];
  var orderId = null; // short code in the message and the sheet row; new whenever the order changes
  var picks = {}; // per dish: { unit, qty } still being chosen on the card
  // Card orders: the answer for the order # it was asked for
  // ({ id, payUrl, invoiceUrl } or { id, later } or { id, failed }), and
  // whether it's being asked for right now.
  var payResult = null;
  var payBusy = false;

  try {
    var saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && Array.isArray(saved.lines)) {
      state.lines = saved.lines.filter(function (l) {
        var d = dish(l.id);
        return d && d.units.indexOf(l.unit) !== -1 && l.qty > 0 && l.qty < 1000;
      });
      if (DAYS[saved.day]) state.day = saved.day;
      if (saved.service === 'pickup' || saved.service === 'delivery') state.service = saved.service;
      if (PAY_OPTIONS.indexOf(saved.pay) !== -1) state.pay = saved.pay;
      if (ZONE_KEYS.indexOf(saved.zone) !== -1) state.zone = saved.zone;
      state.zoneOther = String(saved.zoneOther || '').slice(0, 60);
      state.address = String(saved.address || '').slice(0, 200);
      state.name = String(saved.name || '').slice(0, 80);
      state.phone = String(saved.phone || '').slice(0, 20);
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

  var ICON_DRINK = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M27 4h10v8c0 3 6 6 6 13v31a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4V25c0-7 6-10 6-13z" fill="#c4182d"/><rect x="26" y="2" width="12" height="5" rx="1.5" fill="#8d0c1b"/><rect x="21" y="30" width="22" height="14" fill="#fff" opacity=".9"/><path d="M25 37h14" stroke="#c4182d" stroke-width="3" stroke-linecap="round"/><path d="M26 50v4" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/></svg>';

  function stepper(id, value, label, kind) {
    return '<div class="wk-step" role="group" aria-label="' + esc(t('units').unit) + '">' +
      '<button type="button" class="wk-step-btn" data-' + kind + '="' + id + '" data-delta="-1" aria-label="' + esc(t('less')) + '"' + (value <= 1 && kind === 'pick' ? ' disabled' : '') + '>−</button>' +
      '<output class="wk-step-val" aria-live="polite">' + esc(label) + '</output>' +
      '<button type="button" class="wk-step-btn" data-' + kind + '="' + id + '" data-delta="1" aria-label="' + esc(t('more')) + '">+</button>' +
      '</div>';
  }

  // The photo for the option picked on the card
  function photoFor(d, unit) {
    if (d.unitImg && unit in d.unitImg) return d.unitImg[unit];
    return d.img || null;
  }

  // Describes the photo for search engines (the button's own label is what screen readers say)
  function photoAlt(d, unit) {
    return d.name + (d.units.length > 1 ? ' – ' + t('units')[unit] : '');
  }

  function hasPhotos(d) {
    return !!d.img || (d.unitImg && Object.keys(d.unitImg).some(function (u) { return d.unitImg[u]; }));
  }

  function cardHtml(d) {
    var p = picks[d.id];
    var photo = photoFor(d, p.unit);
    var media = hasPhotos(d)
      ? '<button type="button" class="wk-zoom" data-zoom="' + d.id + '" aria-label="' + esc(t('zoomHint') + ': ' + d.name) + '"' + (photo ? '' : ' hidden') + '>' +
        '<img class="wk-photo" src="./imgs/catering/sm/' + (photo || photoFor(d, d.units[0])) + '.webp" alt="' + esc(photoAlt(d, p.unit)) + '" width="400" height="533" loading="lazy" decoding="async">' +
        (d.isNew ? '<span class="wk-new">✨ ' + esc(t('newPhoto')) + '</span>' : '') +
        '<span class="wk-zoom-tag" aria-hidden="true"><i class="fa-solid fa-magnifying-glass-plus"></i> ' + esc(t('zoomHint')) + '</span></button>'
      : '<div class="wk-photo wk-photo--icon">' + (d.icon === 'drink' ? ICON_DRINK : ICON_SOUP) + '</div>';
    var opts = d.units.length > 1
      ? '<fieldset class="wk-opts"><legend>' + esc(t(d.optsLabel || 'howMuch')) + '</legend>' +
        d.units.map(function (u) {
          return '<label class="wk-chip"><input type="radio" name="wk-u-' + d.id + '" value="' + u + '" data-unit="' + d.id + '"' +
            (p.unit === u ? ' checked' : '') + '><span>' + esc(t('units')[u]) + '</span></label>';
        }).join('') + '</fieldset>'
      : '';
    return '<article class="wk-dish wx-snowy' + (d.photoTop ? ' wk-dish--top' : '') + (photo || !hasPhotos(d) ? '' : ' wk-dish--nophoto') + '" data-id="' + d.id + '">' + media +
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
      '<div class="wk-line-text"><strong>' + esc(d.short || d.name) + '</strong>' +
      (l.unit !== 'unit' ? '<span>' + esc(t('units')[l.unit]) + '</span>' : '') + '</div>' +
      stepper(i, l.qty, t('qtyLabel')(l.unit, l.qty), 'line') +
      '<button type="button" class="wk-remove" data-remove="' + i + '" aria-label="' + esc(t('remove') + ': ' + (d.short || d.name)) + '">×</button>' +
      '</li>';
  }

  function radios(name, items, current) {
    return items.map(function (it) {
      return '<label class="wk-chip"><input type="radio" required name="' + name + '" value="' + it[0] + '"' +
        (current === it[0] ? ' checked' : '') + '><span>' + it[1] + '</span></label>';
    }).join('');
  }

  // Delivery area as text in the current language ("Queens", or what they typed for "Otra zona")
  function zoneText() {
    if (!state.zone) return '';
    if (state.zone === 'otra') return state.zoneOther.trim();
    return t('zones')[state.zone];
  }

  function req() {
    return ' <b class="wk-req" aria-hidden="true">*</b><span class="wk-sr">(' + esc(t('required')) + ')</span>';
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
      '<fieldset class="wk-field wk-days" id="wk-f-day"><legend>' + esc(t('day')) + req() + '</legend>' + radios('wk-day', dayItems, state.day) + '</fieldset>' +
      '<fieldset class="wk-field" id="wk-f-service"><legend>' + esc(t('service')) + req() + '</legend>' +
      radios('wk-service', [['pickup', esc(t('pickup'))], ['delivery', esc(t('delivery'))]], state.service) + '</fieldset>' +
      '<p class="wk-note" id="wk-pickup-note"' + (state.service === 'pickup' ? '' : ' hidden') + '>' + pickupNoteHtml() + '</p>' +
      '<fieldset class="wk-field" id="wk-f-pay"><legend>' + esc(t('pay')) + req() + '</legend>' +
      radios('wk-pay', PAY_OPTIONS.map(function (k) { return [k, esc(t('pays')[k])]; }), state.pay) + '</fieldset>' +
      '<div class="wk-note wk-zelle" id="wk-zelle-note"' + (state.pay === 'zelle' ? '' : ' hidden') + '>' +
      '<i class="fa-solid fa-building-columns" aria-hidden="true"></i><div>' +
      '<p>' + esc(t('zelleTo')) + ' <strong>' + esc(ZELLE.shown) + '</strong> ' +
      '<button type="button" class="wk-copy" id="wk-zelle-copy">' + esc(t('copy')) + '</button></p>' +
      '<p>' + esc(t('zelleName')(ZELLE.name)) + '</p>' +
      '<p class="wk-zelle-when">' + esc(t('zelleWhen')) + '</p></div></div>' +
      '<label class="wk-input"' + (state.service === 'delivery' ? '' : ' hidden') + ' id="wk-zone-wrap"><span>' + esc(t('zone')) + req() + '</span>' +
      '<select id="wk-zone" required><option value="">' + esc(t('zoneAny')) + '</option>' +
      ZONE_KEYS.map(function (k) { return '<option value="' + k + '"' + (state.zone === k ? ' selected' : '') + '>' + esc(t('zones')[k]) + '</option>'; }).join('') +
      '</select></label>' +
      '<label class="wk-input"' + (state.service === 'delivery' && state.zone === 'otra' ? '' : ' hidden') + ' id="wk-zone-other-wrap"><span>' + esc(t('zoneOther')) + req() + '</span>' +
      '<input type="text" id="wk-zone-other" required autocomplete="address-level2" maxlength="60" placeholder="' + esc(t('zoneOtherPh')) + '" value="' + esc(state.zoneOther) + '"></label>' +
      '<label class="wk-input"' + (state.service === 'delivery' ? '' : ' hidden') + ' id="wk-address-wrap"><span>' + esc(t('address')) + req() + '</span>' +
      '<input type="text" id="wk-address" required autocomplete="street-address" maxlength="200" placeholder="' + esc(t('addressPh')) + '" value="' + esc(state.address) + '"></label>' +
      '<p class="wk-note" id="wk-delivery-note"' + (state.service === 'delivery' ? '' : ' hidden') + '>' +
      '<i class="fa-solid fa-door-open" aria-hidden="true"></i> ' + esc(t('deliveryNote')) + '</p>' +
      '<label class="wk-input" id="wk-name-wrap"><span>' + esc(t('name')) + req() + '</span>' +
      '<input type="text" id="wk-name" required autocomplete="name" maxlength="80" placeholder="' + esc(t('namePh')) + '" value="' + esc(state.name) + '"></label>' +
      '<label class="wk-input" id="wk-phone-wrap"><span>' + esc(t('phone')) + req() + '</span>' +
      '<input type="tel" id="wk-phone" required autocomplete="tel" inputmode="tel" maxlength="20" placeholder="' + esc(t('phonePh')) + '" value="' + esc(state.phone) + '"></label>' +
      '<label class="wk-input"><span>' + esc(t('notes')) + '</span>' +
      '<textarea id="wk-notes" rows="2" maxlength="400" placeholder="' + esc(t('notesPh')) + '">' + esc(state.notes) + '</textarea></label>' +
      '<div class="wk-cardpay" id="wk-cardpay" hidden>' +
      '<button type="button" class="wk-btn wk-btn--pay" id="wk-getlink"><i class="fa-solid fa-credit-card" aria-hidden="true"></i> ' + esc(t('getLink')) + '</button>' +
      '<p class="wk-cardpay-msg" id="wk-cardpay-msg" role="status"></p>' +
      '<div class="wk-cardpay-links">' +
      '<a class="wk-btn wk-btn--pay" id="wk-paynow" target="_blank" rel="noopener" hidden><i class="fa-solid fa-credit-card" aria-hidden="true"></i> ' + esc(t('payNow')) + '</a>' +
      '<a class="wk-btn wk-btn--invoice" id="wk-invoice" target="_blank" rel="noopener" hidden><i class="fa-solid fa-file-invoice-dollar" aria-hidden="true"></i> ' + esc(t('viewInvoice')) + '</a>' +
      '</div></div>' +
      '<div class="wk-send" id="wk-send">' +
      '<a class="wk-btn wk-btn--wa" id="wk-wa" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> ' + esc(t('sendWa')) + '</a>' +
      '<a class="wk-btn wk-btn--sms" id="wk-sms"><i class="fa-solid fa-comment-sms" aria-hidden="true"></i> ' + esc(t('sendSms')) + '</a>' +
      '</div>' +
      '<p class="wk-hint" id="wk-hint">' + esc(count() ? t('sendHint') : t('needItems')) + '</p>' +
      '</section>';
  }

  var orderBox, bar;

  function render() {
    root.innerHTML =
      (ORDERS_OPEN ? '' :
        '<div class="wk-soon-banner wx-snowy" role="status">' +
        '<span class="wk-soon-icon" aria-hidden="true"><i class="fa-solid fa-person-digging"></i></span>' +
        '<div><strong>' + esc(t('soonTitle')) + '</strong><p>' + esc(t('soonText')) + '</p>' +
        '<a class="wk-soon-call" href="tel:+13476862462"><i class="fa-solid fa-phone" aria-hidden="true"></i> (347) 686-2462</a></div>' +
        '</div>') +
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
      rows.push('• ' + (x.short || x.name) + ': ' + t('qtyLabel')(l.unit, l.qty));
    });
    rows.push('');
    if (d) rows.push(t('msgDay') + ': ' + d[L] + ' (' + d.addr + ')');
    if (state.service) rows.push(t('msgService') + ': ' + (state.service === 'delivery' ? t('delivery') + (zoneText() ? ' (' + zoneText() + ')' : '') : t('pickup')));
    if (state.pay) rows.push(t('msgPay') + ': ' + t('pays')[state.pay]);
    if (state.service === 'delivery' && state.address.trim()) rows.push(t('msgAddress') + ': ' + state.address.trim());
    if (state.name.trim()) rows.push(t('msgName') + ': ' + state.name.trim());
    if (state.phone.trim()) rows.push(t('msgPhone') + ': ' + state.phone.trim());
    var paid = currentPay();
    if (paid && paid.invoiceUrl) rows.push(t('msgPayLink') + ': ' + paid.invoiceUrl);
    if (state.notes.trim()) rows.push(t('msgNotes') + ': ' + state.notes.trim());
    rows.push('');
    rows.push(t('msgThanks'));
    return rows.join('\n');
  }

  // Required before sending: day, service, payment, name, phone, and the area
  // and address for delivery. Returns [{ key, label }] still empty, in form order.
  function missingFields() {
    var out = [];
    if (!DAYS[state.day]) out.push({ key: 'day', label: t('day') });
    if (state.service !== 'pickup' && state.service !== 'delivery') out.push({ key: 'service', label: t('service') });
    if (PAY_OPTIONS.indexOf(state.pay) === -1) out.push({ key: 'pay', label: t('msgPay') });
    if (state.service === 'delivery' && !state.zone) out.push({ key: 'zone', label: t('zone') });
    if (state.service === 'delivery' && state.zone === 'otra' && !state.zoneOther.trim()) out.push({ key: 'zoneOther', label: t('zone') });
    if (state.service === 'delivery' && !state.address.trim()) out.push({ key: 'address', label: t('msgAddress') });
    if (!state.name.trim()) out.push({ key: 'name', label: t('msgName') });
    if (!phoneDigits()) out.push({ key: 'phone', label: state.phone.trim() ? t('badPhone') : t('msgPhone') });
    return out;
  }

  var FIELD_EL = { day: 'wk-f-day', service: 'wk-f-service', pay: 'wk-f-pay', zone: 'wk-zone-wrap', zoneOther: 'wk-zone-other-wrap', address: 'wk-address-wrap', name: 'wk-name-wrap', phone: 'wk-phone-wrap' };
  var showMissing = false; // after a send attempt, outline what's still empty

  function markMissing(miss) {
    Object.keys(FIELD_EL).forEach(function (k) {
      var el = document.getElementById(FIELD_EL[k]);
      if (!el) return;
      var bad = showMissing && miss.some(function (m) { return m.key === k; });
      el.classList.toggle('is-missing', bad);
      var input = el.querySelector('input, select');
      if (input && el.tagName === 'LABEL') input.setAttribute('aria-invalid', bad ? 'true' : 'false');
    });
  }

  function focusMissing(miss) {
    showMissing = true;
    markMissing(miss);
    var el = miss.length && document.getElementById(FIELD_EL[miss[0].key]);
    if (!el) return;
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    var input = el.querySelector('input');
    if (input) input.focus({ preventScroll: true });
  }

  function updateLinks() {
    var wa = document.getElementById('wk-wa');
    var sms = document.getElementById('wk-sms');
    if (!wa) return;
    var has = count() > 0;
    var miss = missingFields();
    var ready = has && !miss.length;
    if (!orderId) orderId = newOrderId();
    var msg = encodeURIComponent(message());
    wa.href = 'https://wa.me/' + WHATSAPP_NUMBER + (has ? '?text=' + msg : '');
    sms.href = 'sms:' + SMS_NUMBER + (has ? '?&body=' + msg : '');
    [wa, sms].forEach(function (a) {
      a.classList.toggle('is-off', !ready);
      a.setAttribute('aria-disabled', ready ? 'false' : 'true');
    });
    var hint = document.getElementById('wk-hint');
    if (hint) {
      hint.textContent = !has ? t('needItems')
        : miss.length ? t('missing')(miss.map(function (m) { return m.label; }).join(', '))
        : t('sendHint');
      hint.classList.toggle('is-warn', has && miss.length > 0);
    }
    markMissing(miss);
    updateCardPay(has);
    if (!ORDERS_OPEN) lockSending();
  }

  // Orders not open yet: grey out every send button and say so.
  function lockSending() {
    ['wk-wa', 'wk-sms'].forEach(function (id) {
      var a = document.getElementById(id);
      if (!a) return;
      a.removeAttribute('href');
      a.classList.add('is-off');
      a.setAttribute('aria-disabled', 'true');
      a.setAttribute('role', 'link');
    });
    var get = document.getElementById('wk-getlink');
    if (get) { get.disabled = true; get.classList.add('is-off'); }
    var hint = document.getElementById('wk-hint');
    if (hint) hint.textContent = t('ordersSoon');
    var cardMsg = document.getElementById('wk-cardpay-msg');
    if (cardMsg) cardMsg.textContent = t('ordersSoon');
  }

  // ---------- paying by card ----------
  function phoneDigits() {
    var d = state.phone.replace(/\D/g, '');
    if (d.length === 11 && d[0] === '1') d = d.slice(1);
    return d.length === 10 ? d : '';
  }

  // The answer for this exact order (a changed order needs a new link).
  function currentPay() {
    return payResult && payResult.id === orderId ? payResult : null;
  }

  function updateCardPay(has) {
    var box = document.getElementById('wk-cardpay');
    if (!box) return;
    var card = state.pay === 'card';
    var result = currentPay();
    box.hidden = !card || !has;
    // Card orders get their link first; the message buttons come after.
    document.getElementById('wk-send').hidden = card && has && !result;
    var get = document.getElementById('wk-getlink');
    get.hidden = Boolean(result);
    get.disabled = payBusy;
    var payNow = document.getElementById('wk-paynow');
    var invoice = document.getElementById('wk-invoice');
    payNow.hidden = !(result && result.payUrl);
    invoice.hidden = !(result && result.invoiceUrl);
    if (result && result.payUrl) payNow.href = result.payUrl;
    if (result && result.invoiceUrl) invoice.href = result.invoiceUrl;
    var msg = document.getElementById('wk-cardpay-msg');
    msg.textContent = payBusy ? t('getting')
      : !result ? t('cardHint')
      : result.failed ? t('saveFailed')
      : result.payUrl ? t('linkReady')(result.id)
      : t('linkLater')(result.id);
  }

  function getPayLink() {
    if (!ORDERS_OPEN) return;
    if (!count() || payBusy) return;
    var missCard = missingFields();
    if (missCard.length) { focusMissing(missCard); return; }
    if (!phoneDigits()) {
      document.getElementById('wk-cardpay-msg').textContent = t('needPhone');
      var input = document.getElementById('wk-phone');
      if (input) input.focus();
      return;
    }
    if (!orderId) orderId = newOrderId();
    var id = orderId;
    if (!ORDER_API) { payResult = { id: id, failed: true }; updateLinks(); return; }
    payBusy = true;
    updateCardPay(true);
    function done(result) {
      payBusy = false;
      if (orderId !== id) return; // the order changed meanwhile
      payResult = result;
      if (!result.failed) savedIds[id] = true;
      updateLinks();
    }
    fetch(ORDER_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: orderBody(id, 'web') })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (b) { return { ok: r.ok, b: b }; }); })
      .then(function (x) {
        if (!x.ok || !x.b || !x.b.ok) return done({ id: id, failed: true });
        var pay = x.b.pay;
        done(pay && pay.payUrl ? { id: id, payUrl: pay.payUrl, invoiceUrl: pay.invoiceUrl } : { id: id, later: true });
      })
      .catch(function () { done({ id: id, failed: true }); });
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

  function orderBody(id, channel) {
    return JSON.stringify({
      order_id: id, channel: channel, lang: lang(), lines: state.lines,
      day: state.day, service: state.service, pay: state.pay, zone: zoneText(), address: state.address, name: state.name,
      phone: state.phone, notes: state.notes
    });
  }

  function saveToSheet(channel) {
    if (!ORDERS_OPEN) return;
    if (!ORDER_API || !count() || savedIds[orderId]) return;
    var id = orderId;
    savedIds[id] = true;
    var body = orderBody(id, channel);
    try {
      fetch(ORDER_API, { method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body })
        .then(function (r) { if (!r.ok) savedIds[id] = false; })
        .catch(function () { savedIds[id] = false; });
    } catch (e) { /* old browser: the message still goes out */ }
  }

  // ---------- photo lightbox ----------
  var lightbox = null;

  function openPhoto(id) {
    var d = dish(id);
    if (!d || !photoFor(d, picks[id].unit)) return;
    if (!lightbox) {
      lightbox = document.createElement('dialog');
      lightbox.className = 'wk-lightbox';
      lightbox.innerHTML = '<button type="button" class="wk-lb-close">×</button><img alt=""><p class="wk-lb-cap"></p>';
      // Tapping anywhere (photo, backdrop or ×) closes it
      lightbox.addEventListener('click', function () { lightbox.close(); });
      document.body.appendChild(lightbox);
    }
    var img = lightbox.querySelector('img');
    img.src = './imgs/catering/full/' + photoFor(d, picks[id].unit) + '.webp';
    img.alt = d.name;
    lightbox.querySelector('.wk-lb-cap').textContent = d.name;
    lightbox.querySelector('.wk-lb-close').setAttribute('aria-label', t('close'));
    if (lightbox.showModal) lightbox.showModal(); else lightbox.setAttribute('open', '');
  }

  // ---------- actions ----------
  function updateCard(id) {
    var card = root.querySelector('.wk-dish[data-id="' + id + '"]');
    var p = picks[id];
    card.querySelector('.wk-step-val').textContent = t('qtyLabel')(p.unit, p.qty);
    card.querySelector('[data-pick][data-delta="-1"]').disabled = p.qty <= 1;
    var photo = card.querySelector('img.wk-photo');
    var src = photoFor(dish(id), p.unit);
    if (photo && src) { photo.src = './imgs/catering/sm/' + src + '.webp'; photo.alt = photoAlt(dish(id), p.unit); }
    var zoom = card.querySelector('.wk-zoom');
    if (zoom) zoom.hidden = !src;
    if (zoom) card.classList.toggle('wk-dish--nophoto', !src);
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
    if (b.dataset.zoom) {
      openPhoto(b.dataset.zoom);
    } else if (b.dataset.pick) {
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
    } else if (!ORDERS_OPEN && (b.id === 'wk-getlink' || b.id === 'wk-wa' || b.id === 'wk-sms')) {
      e.preventDefault(); // orders aren't open yet
    } else if (b.id === 'wk-zelle-copy') {
      var done = function () {
        b.textContent = t('copied');
        setTimeout(function () { b.textContent = t('copy'); }, 1400);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(ZELLE.phone).then(done, function () {});
    } else if (b.id === 'wk-getlink') {
      getPayLink();
    } else if (b.id === 'wk-wa' || b.id === 'wk-sms') {
      if (!count()) {
        e.preventDefault();
        var first = root.querySelector('.wk-add');
        if (first) first.focus();
      } else if (missingFields().length) {
        e.preventDefault();
        focusMissing(missingFields());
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
      state.day = el.value; save();
      document.getElementById('wk-pickup-note').innerHTML = pickupNoteHtml();
      updateLinks();
    } else if (el.name === 'wk-pay') {
      state.pay = el.value; save();
      document.getElementById('wk-zelle-note').hidden = el.value !== 'zelle';
      updateLinks();
    } else if (el.id === 'wk-zone') {
      state.zone = ZONE_KEYS.indexOf(el.value) !== -1 ? el.value : ''; save();
      var other = document.getElementById('wk-zone-other-wrap');
      other.hidden = state.zone !== 'otra';
      if (state.zone === 'otra') document.getElementById('wk-zone-other').focus();
      updateLinks();
    } else if (el.name === 'wk-service') {
      state.service = el.value; save();
      document.getElementById('wk-zone-wrap').hidden = el.value !== 'delivery';
      document.getElementById('wk-zone-other-wrap').hidden = !(el.value === 'delivery' && state.zone === 'otra');
      document.getElementById('wk-address-wrap').hidden = el.value !== 'delivery';
      document.getElementById('wk-delivery-note').hidden = el.value !== 'delivery';
      document.getElementById('wk-pickup-note').hidden = el.value !== 'pickup';
      updateLinks();
    }
  });

  root.addEventListener('input', function (e) {
    var id = e.target.id;
    if (id === 'wk-address') state.address = e.target.value;
    else if (id === 'wk-zone-other') state.zoneOther = e.target.value;
    else if (id === 'wk-name') state.name = e.target.value;
    else if (id === 'wk-phone') state.phone = e.target.value;
    else if (id === 'wk-notes') state.notes = e.target.value;
    else return;
    save();
    updateLinks();
  });

  render();
  root.classList.add('is-ready'); // releases the space held for it (no layout shift)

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
