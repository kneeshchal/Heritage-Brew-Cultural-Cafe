/* The Heritage Brew — shop engine
 * Menu prices, cart, customer offers and checkout drawer.
 * EDIT PRICES AND OFFERS HERE: everything on the site (menu page, cart, chatbot) reads from MENU and OFFERS below.
 * This is a front-end demo: carts and orders are kept in the visitor's browser only (localStorage).
 */
(function () {
  'use strict';

  var script = document.currentScript;
  var ROOT = script && script.src ? new URL('../', script.src).href : '';

  /* ------------------------------------------------------------------ */
  /*  MENU  (prices in Indian rupees)                                    */
  /* ------------------------------------------------------------------ */
  var CATS = { savoury: 'Savoury', sweet: 'Sweet', drink: 'Drink' };

  var REGIONS = {
    uttarakhand: { name: 'Uttarakhand', room: 'Devbhoomi Hearth', page: 'regions/uttarakhand.html',
      alias: ['uttarakhand', 'devbhoomi', 'kedarnath', 'garhwal', 'garhwali', 'kumaon', 'himalaya', 'himalayan', 'harela'] },
    bengal: { name: 'West Bengal', room: 'Adda Lounge', page: 'regions/bengal.html',
      alias: ['bengal', 'bengali', 'kolkata', 'calcutta', 'adda', 'durga puja'] },
    ujjain: { name: 'Ujjain', room: 'Mahakal Courtyard', page: 'regions/ujjain.html',
      alias: ['ujjain', 'mahakal', 'malwa', 'shipra', 'madhya pradesh', 'mahashivratri'] },
    banaras: { name: 'Banaras', room: 'Banarasi Ghat', page: 'regions/banaras.html',
      alias: ['banaras', 'banarasi', 'varanasi', 'benares', 'kashi', 'ghat', 'ghats', 'ganga', 'uttar pradesh'] },
    jodhpur: { name: 'Jodhpur', room: 'Blue City Haveli', page: 'regions/jodhpur.html',
      alias: ['jodhpur', 'rajasthan', 'rajasthani', 'marwar', 'mehrangarh', 'blue city', 'haveli'] }
  };

  var MENU = [
    // Uttarakhand
    { id: 'bal-mithai',            name: 'Bal Mithai',            region: 'uttarakhand', cat: 'sweet',   price: 120 },
    { id: 'maduwe-ki-roti',        name: 'Maduwe ki Roti',        region: 'uttarakhand', cat: 'savoury', price: 150 },
    { id: 'aloo-ke-gutke',         name: 'Aloo ke Gutke',         region: 'uttarakhand', cat: 'savoury', price: 160 },
    { id: 'jhangora-ki-kheer',     name: 'Jhangora ki Kheer',     region: 'uttarakhand', cat: 'sweet',   price: 130 },
    // West Bengal
    { id: 'jhalmuri',              name: 'Jhalmuri',              region: 'bengal',      cat: 'savoury', price: 90 },
    { id: 'rasgulla',              name: 'Rasgulla',              region: 'bengal',      cat: 'sweet',   price: 100 },
    { id: 'aam-pora-sherbat',      name: 'Aam Pora Sherbat',      region: 'bengal',      cat: 'drink',   price: 130 },
    { id: 'kesar-chai',            name: 'Kesar Chai',            region: 'bengal',      cat: 'drink',   price: 100 },
    // Ujjain
    { id: 'poha-jalebi',           name: 'Poha-Jalebi',           region: 'ujjain',      cat: 'savoury', price: 120 },
    { id: 'bhutte-ka-kees',        name: 'Bhutte ka Kees',        region: 'ujjain',      cat: 'savoury', price: 140 },
    { id: 'sabudana-khichdi',      name: 'Sabudana Khichdi',      region: 'ujjain',      cat: 'savoury', price: 140 },
    { id: 'kulhad-doodh',          name: 'Kulhad Doodh',          region: 'ujjain',      cat: 'drink',   price: 110 },
    { id: 'malai-lassi',           name: 'Malai Lassi',           region: 'ujjain',      cat: 'drink',   price: 120 },
    { id: 'thandai',               name: 'Thandai',               region: 'ujjain',      cat: 'drink',   price: 140 },
    { id: 'jaggery-masala-chai',   name: 'Jaggery Masala Chai',   region: 'ujjain',      cat: 'drink',   price: 90 },
    // Banaras
    { id: 'rabri-and-malai-lassi', name: 'Rabri & Malai Lassi',   region: 'banaras',     cat: 'drink',   price: 170 },
    { id: 'banarasi-thandai',      name: 'Banarasi Thandai',      region: 'banaras',     cat: 'drink',   price: 150 },
    { id: 'lemon-tea',             name: 'Lemon Tea',             region: 'banaras',     cat: 'drink',   price: 80 },
    { id: 'malaiyyo',              name: 'Malaiyyo',              region: 'banaras',     cat: 'sweet',   price: 160 },
    { id: 'tamatar-chaat',         name: 'Tamatar Chaat',         region: 'banaras',     cat: 'savoury', price: 130 },
    { id: 'lal-peda',              name: 'Lal Peda',              region: 'banaras',     cat: 'sweet',   price: 110 },
    // Jodhpur
    { id: 'mawa-kachori',          name: 'Mawa Kachori',          region: 'jodhpur',     cat: 'sweet',   price: 140 },
    { id: 'mirchi-vada',           name: 'Mirchi Vada',           region: 'jodhpur',     cat: 'savoury', price: 90 },
    { id: 'ghewar',                name: 'Ghewar',                region: 'jodhpur',     cat: 'sweet',   price: 170 },
    { id: 'kesar-doodh',           name: 'Kesar Doodh',           region: 'jodhpur',     cat: 'drink',   price: 130 },
    { id: 'masala-chaach',         name: 'Masala Chaach',         region: 'jodhpur',     cat: 'drink',   price: 80 },
    { id: 'shahi-samosa',          name: 'Shahi Samosa',          region: 'jodhpur',     cat: 'savoury', price: 120 },
    { id: 'pyaaz-kachori',         name: 'Pyaaz Kachori',         region: 'jodhpur',     cat: 'savoury', price: 90 }
  ];
  var BY_ID = {};
  MENU.forEach(function (m) { BY_ID[m.id] = m; });

  /* ------------------------------------------------------------------ */
  /*  CUSTOMER OFFERS                                                    */
  /*  auto:true  -> applied automatically when the customer qualifies    */
  /*  auto:false -> customer types the code in the cart                  */
  /*  Only the single best eligible offer is applied to an order.        */
  /* ------------------------------------------------------------------ */
  var OFFERS = [
    { code: 'WELCOME15', auto: true, icon: '🎁', title: 'First-visit welcome',
      desc: '15% off your very first order (up to ₹150).',
      pct: 15, cap: 150, min: 150, firstOnly: true },
    { code: 'EXPLORER10', auto: true, icon: '🧭', title: 'Five-Room Explorer',
      desc: '10% off when your order has dishes from 3 or more regions (up to ₹120).',
      pct: 10, cap: 120, minRegions: 3 },
    { code: 'FESTIVE100', auto: false, icon: '🪔', title: 'Festive flat ₹100 off',
      desc: '₹100 off any order of ₹700 or more.',
      flat: 100, min: 700 },
    { code: 'STUDENT10', auto: false, icon: '🎓', title: 'Student treat',
      desc: '10% off (up to ₹100). Please show a valid student ID at the café.',
      pct: 10, cap: 100, min: 100 }
  ];

  /* ------------------------------------------------------------------ */
  /*  helpers                                                            */
  /* ------------------------------------------------------------------ */
  function money(n) { return '₹' + Math.round(n).toLocaleString('en-IN'); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: keep in memory */ } }

  var KEY_CART = 'hb_cart_v1', KEY_ORDERS = 'hb_orders_v1';
  var cart = load(KEY_CART, { items: {}, code: '' });
  if (!cart || typeof cart.items !== 'object') cart = { items: {}, code: '' };
  var listeners = [];

  function emit() { save(KEY_CART, cart); listeners.forEach(function (f) { try { f(); } catch (e) { /* ignore */ } }); }
  function orders() { return load(KEY_ORDERS, []); }

  /* ------------------------------------------------------------------ */
  /*  offer evaluation                                                   */
  /* ------------------------------------------------------------------ */
  function context(lines) {
    var subtotal = 0, regions = {}, count = 0;
    lines.forEach(function (l) { subtotal += l.item.price * l.qty; regions[l.item.region] = 1; count += l.qty; });
    return { subtotal: subtotal, regions: Object.keys(regions).length, count: count, orders: orders().length };
  }
  function offerByCode(code) {
    code = String(code || '').trim().toUpperCase();
    for (var i = 0; i < OFFERS.length; i++) if (OFFERS[i].code === code) return OFFERS[i];
    return null;
  }
  /* returns a reason string if the offer is not usable, otherwise null */
  function whyNot(o, ctx) {
    if (o.firstOnly && ctx.orders > 0) return o.code + ' is only for first-time customers.';
    if (o.minRegions && ctx.regions < o.minRegions) {
      var n = o.minRegions - ctx.regions;
      return 'Add dishes from ' + n + ' more region' + (n > 1 ? 's' : '') + ' to unlock ' + o.title + '.';
    }
    if (o.min && ctx.subtotal < o.min) return 'Add ' + money(o.min - ctx.subtotal) + ' more to use ' + o.code + ' (minimum ' + money(o.min) + ').';
    return null;
  }
  function amountFor(o, subtotal) {
    var a = o.flat ? o.flat : Math.round(subtotal * o.pct / 100);
    if (o.cap) a = Math.min(a, o.cap);
    return Math.min(a, subtotal);
  }
  function evaluate() {
    var lines = [];
    Object.keys(cart.items).forEach(function (id) {
      var q = cart.items[id];
      if (BY_ID[id] && q > 0) lines.push({ item: BY_ID[id], qty: q });
    });
    var ctx = context(lines);
    var cands = [], hints = [];
    OFFERS.forEach(function (o) {
      var entered = cart.code && cart.code === o.code;
      if (!o.auto && !entered) return;
      var why = whyNot(o, ctx);
      if (why) {
        if (ctx.subtotal > 0 && (entered || (o.minRegions && ctx.regions < o.minRegions)) && !(o.firstOnly)) hints.push(why);
        return;
      }
      cands.push({ code: o.code, title: o.title, amount: amountFor(o, ctx.subtotal), entered: !!entered });
    });
    cands.sort(function (a, b) { return b.amount - a.amount; });
    var applied = cands[0] || null;
    var discount = applied ? applied.amount : 0;
    return { lines: lines, count: ctx.count, subtotal: ctx.subtotal, regions: ctx.regions,
      applied: applied, discount: discount, total: ctx.subtotal - discount, hints: hints,
      firstTime: ctx.orders === 0, code: cart.code };
  }

  /* ------------------------------------------------------------------ */
  /*  cart API                                                           */
  /* ------------------------------------------------------------------ */
  function add(id, qty) {
    if (!BY_ID[id]) return false;
    qty = qty || 1;
    cart.items[id] = Math.min(20, (cart.items[id] || 0) + qty);
    emit(); return true;
  }
  function setQty(id, q) {
    if (q <= 0) delete cart.items[id]; else cart.items[id] = Math.min(20, q);
    emit();
  }
  function remove(id) { delete cart.items[id]; emit(); }
  function clear() { cart.items = {}; cart.code = ''; emit(); }
  function applyCode(raw) {
    var code = String(raw || '').trim().toUpperCase();
    if (!code) return { ok: false, msg: 'Please enter a code.' };
    var o = offerByCode(code);
    if (!o) return { ok: false, msg: 'Sorry, “' + code.slice(0, 20) + '” isn’t a valid code. Try WELCOME15, FESTIVE100 or STUDENT10.' };
    var ev = evaluate();
    var ctx = { subtotal: ev.subtotal, regions: ev.regions, orders: orders().length };
    if (o.firstOnly && ctx.orders > 0) return { ok: false, msg: o.code + ' is only for first-time customers.' };
    cart.code = code; emit();
    if (ctx.subtotal === 0) return { ok: true, msg: code + ' saved. It will apply once your order qualifies.' };
    var why = whyNot(o, ctx);
    if (why) return { ok: true, msg: code + ' saved. ' + why };
    var now = evaluate();
    if (now.applied && now.applied.code === code) return { ok: true, msg: code + ' applied: you save ' + money(now.discount) + '.' };
    return { ok: true, msg: code + ' saved, but a better offer (' + (now.applied ? now.applied.title : 'none') + ') is already applied to this order.' };
  }
  function placeOrder(info) {
    var ev = evaluate();
    if (!ev.lines.length) return { ok: false, msg: 'Your order is empty.' };
    var id = 'HB-' + Date.now().toString(36).slice(-5).toUpperCase();
    var order = { id: id, at: new Date().toISOString(), name: info.name, phone: info.phone, type: info.type, note: info.note || '',
      lines: ev.lines.map(function (l) { return { id: l.item.id, name: l.item.name, qty: l.qty, price: l.item.price }; }),
      subtotal: ev.subtotal, discount: ev.discount, offer: ev.applied ? ev.applied.title : '', total: ev.total };
    var list = orders(); list.push(order); save(KEY_ORDERS, list);
    cart.items = {}; cart.code = ''; emit();
    return { ok: true, order: order };
  }

  /* ------------------------------------------------------------------ */
  /*  expose API                                                         */
  /* ------------------------------------------------------------------ */
  var HB = window.HB = {
    ROOT: ROOT, MENU: MENU, BY_ID: BY_ID, CATS: CATS, REGIONS: REGIONS, OFFERS: OFFERS,
    money: money, esc: esc, add: add, setQty: setQty, remove: remove, clear: clear,
    evaluate: evaluate, applyCode: applyCode, placeOrder: placeOrder, offerByCode: offerByCode,
    onChange: function (f) { listeners.push(f); },
    isFirstTime: function () { return orders().length === 0; },
    openCart: function () { openDrawer(); },
    toast: toast
  };

  /* ------------------------------------------------------------------ */
  /*  toast                                                              */
  /* ------------------------------------------------------------------ */
  var toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'hb-toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  /* ------------------------------------------------------------------ */
  /*  cart FAB + drawer                                                  */
  /* ------------------------------------------------------------------ */
  var fab, drawer, backdrop, view = 'cart', lastOrder = null;

  function buildCartUI() {
    fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'hb-cart-fab'; fab.setAttribute('aria-label', 'Open your order');
    fab.addEventListener('click', openDrawer);
    document.body.appendChild(fab);

    backdrop = document.createElement('div');
    backdrop.className = 'hb-backdrop'; backdrop.addEventListener('click', closeDrawer);
    document.body.appendChild(backdrop);

    drawer = document.createElement('aside');
    drawer.className = 'hb-drawer'; drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-label', 'Your order');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(drawer);

    drawer.addEventListener('click', onDrawerClick);
    drawer.addEventListener('submit', onDrawerSubmit);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer(); });
    listeners.push(renderAll);
    renderAll();
  }
  function openDrawer() { view = lastOrder && view === 'done' ? 'done' : 'cart'; renderDrawer(); drawer.classList.add('open'); backdrop.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); }
  function closeDrawer() { drawer.classList.remove('open'); backdrop.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); if (view === 'done') { view = 'cart'; lastOrder = null; } }

  function renderAll() { renderFab(); if (drawer && drawer.classList.contains('open')) renderDrawer(true); syncMenuButtons(); }

  function renderFab() {
    var ev = evaluate();
    var onMenu = /menu\.html$/.test(location.pathname);
    fab.classList.toggle('show', ev.count > 0 || onMenu);
    fab.innerHTML = '<span class="hb-fab-ico">🛒</span><span class="hb-fab-txt">' +
      (ev.count ? 'Your order · ' + money(ev.total) : 'Your order') + '</span>' +
      (ev.count ? '<span class="hb-badge">' + ev.count + '</span>' : '');
  }

  function renderDrawer(keepScroll) {
    var body = drawer.querySelector('.hb-drawer-body');
    var prev = keepScroll && body ? body.scrollTop : 0;
    drawer.innerHTML = view === 'done' ? doneHTML() : cartHTML();
    var nb = drawer.querySelector('.hb-drawer-body'); if (nb && prev) nb.scrollTop = prev;
  }

  function cartHTML() {
    var ev = evaluate();
    var h = '<div class="hb-drawer-head"><h2>Your order</h2><button type="button" class="hb-x" data-act="close" aria-label="Close">×</button></div><div class="hb-drawer-body">';
    if (!ev.lines.length) {
      h += '<div class="hb-empty"><p>Your order is empty.</p><a class="hb-btn" href="' + ROOT + 'menu.html">Browse the menu →</a>';
      if (HB.isFirstTime()) h += '<p class="hb-small">🎁 First visit? Code <strong>WELCOME15</strong> gives you 15% off your first order — applied automatically.</p>';
      h += '</div></div>';
      return h;
    }
    h += '<ul class="hb-lines">';
    ev.lines.forEach(function (l) {
      h += '<li><div class="hb-l-main"><strong>' + esc(l.item.name) + '</strong><span>' + REGIONS[l.item.region].name + ' · ' + money(l.item.price) + '</span></div>' +
        '<div class="hb-qty"><button type="button" data-act="dec" data-id="' + l.item.id + '" aria-label="Fewer ' + esc(l.item.name) + '">−</button><span>' + l.qty + '</span>' +
        '<button type="button" data-act="inc" data-id="' + l.item.id + '" aria-label="More ' + esc(l.item.name) + '">+</button></div>' +
        '<div class="hb-l-price">' + money(l.item.price * l.qty) + '</div></li>';
    });
    h += '</ul>';

    h += '<div class="hb-promo"><label for="hb-code">Have a code?</label><div class="hb-promo-row"><input id="hb-code" type="text" autocomplete="off" placeholder="e.g. FESTIVE100" value="' + esc(ev.code || '') + '"><button type="button" class="hb-btn ghost" data-act="apply">Apply</button></div><div class="hb-promo-msg" id="hb-promo-msg" aria-live="polite"></div></div>';

    if (ev.applied) h += '<div class="hb-offer-on">✓ <strong>' + esc(ev.applied.title) + '</strong> applied — you save ' + money(ev.discount) + '</div>';
    ev.hints.forEach(function (t) { h += '<div class="hb-hint">💡 ' + esc(t) + '</div>'; });

    h += '<dl class="hb-totals"><div><dt>Subtotal</dt><dd>' + money(ev.subtotal) + '</dd></div>' +
      (ev.discount ? '<div class="disc"><dt>Discount</dt><dd>−' + money(ev.discount) + '</dd></div>' : '') +
      '<div class="grand"><dt>Total</dt><dd>' + money(ev.total) + '</dd></div></dl>' +
      '<p class="hb-small">Taxes, if any, are added at the café. Pay at the café — no online payment in this demo.</p>';

    h += '<form class="hb-form" novalidate><h3>Your details</h3>' +
      '<label>Name<input name="name" required autocomplete="name" placeholder="Your name"></label>' +
      '<label>Mobile number<input name="phone" required inputmode="tel" autocomplete="tel" placeholder="10-digit mobile number"></label>' +
      '<fieldset><legend>How will you enjoy it?</legend><label class="hb-radio"><input type="radio" name="type" value="Dine-in" checked> Dine-in</label><label class="hb-radio"><input type="radio" name="type" value="Takeaway"> Takeaway</label></fieldset>' +
      '<label>Note for the kitchen (optional)<textarea name="note" rows="2" placeholder="Allergies, spice level, timing…"></textarea></label>' +
      '<div class="hb-err" id="hb-err" role="alert"></div>' +
      '<button class="hb-btn primary block" type="submit">Place order · ' + money(ev.total) + '</button>' +
      '<button class="hb-btn ghost block" type="button" data-act="clear">Clear order</button></form>';
    h += '</div>';
    return h;
  }

  function doneHTML() {
    var o = lastOrder;
    var h = '<div class="hb-drawer-head"><h2>Order received</h2><button type="button" class="hb-x" data-act="close" aria-label="Close">×</button></div><div class="hb-drawer-body"><div class="hb-done">' +
      '<div class="hb-tick">✓</div><h3>Thank you, ' + esc(o.name.split(' ')[0]) + '!</h3><p>Your order number is <strong>' + esc(o.id) + '</strong>. Show it at the counter to pay and collect.</p><ul class="hb-lines compact">';
    o.lines.forEach(function (l) { h += '<li><div class="hb-l-main"><strong>' + l.qty + ' × ' + esc(l.name) + '</strong></div><div class="hb-l-price">' + money(l.price * l.qty) + '</div></li>'; });
    h += '</ul><dl class="hb-totals"><div><dt>Subtotal</dt><dd>' + money(o.subtotal) + '</dd></div>' +
      (o.discount ? '<div class="disc"><dt>' + esc(o.offer) + '</dt><dd>−' + money(o.discount) + '</dd></div>' : '') +
      '<div class="grand"><dt>Total to pay</dt><dd>' + money(o.total) + '</dd></div></dl>' +
      '<p class="hb-small">' + esc(o.type) + ' · This is a demo order saved in your browser only.</p>' +
      '<a class="hb-btn primary block" href="' + ROOT + 'booking.html">Book a table too →</a>' +
      '<button class="hb-btn ghost block" type="button" data-act="close">Back to browsing</button></div></div>';
    return h;
  }

  function onDrawerClick(e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var act = b.getAttribute('data-act'), id = b.getAttribute('data-id');
    if (act === 'close') closeDrawer();
    else if (act === 'inc') add(id, 1);
    else if (act === 'dec') setQty(id, (cart.items[id] || 0) - 1);
    else if (act === 'clear') clear();
    else if (act === 'apply') {
      var inp = drawer.querySelector('#hb-code'); var r = applyCode(inp ? inp.value : '');
      if (r.ok) renderDrawer(true); // cart changed: re-render, then show the message
      var msg = drawer.querySelector('#hb-promo-msg');
      if (msg) { msg.textContent = r.msg; msg.className = 'hb-promo-msg ' + (r.ok ? 'ok' : 'bad'); }
    }
  }
  function onDrawerSubmit(e) {
    e.preventDefault();
    var f = e.target, err = f.querySelector('#hb-err');
    var field = function (n) { return f.elements.namedItem(n); };
    var name = field('name').value.trim(), phone = field('phone').value.replace(/[\s\-+]/g, '').replace(/^91(?=\d{10}$)/, '');
    if (name.length < 2) { err.textContent = 'Please enter your name.'; field('name').focus(); return; }
    if (!/^[6-9]\d{9}$/.test(phone)) { err.textContent = 'Please enter a valid 10-digit mobile number.'; field('phone').focus(); return; }
    var typeEl = f.querySelector('input[name="type"]:checked');
    var r = placeOrder({ name: name, phone: phone, type: typeEl ? typeEl.value : 'Dine-in', note: field('note').value.trim() });
    if (!r.ok) { err.textContent = r.msg; return; }
    lastOrder = r.order; view = 'done'; renderDrawer();
  }

  /* ------------------------------------------------------------------ */
  /*  page enhancements                                                  */
  /* ------------------------------------------------------------------ */
  function syncMenuButtons() {
    document.querySelectorAll('.add-btn[data-add]').forEach(function (b) {
      var n = cart.items[b.getAttribute('data-add')] || 0;
      b.classList.toggle('in-cart', n > 0);
      b.textContent = n > 0 ? 'Added · ' + n : 'Add +';
    });
  }

  function enhanceMenu() {
    // keep on-page prices in sync with MENU above
    document.querySelectorAll('.menu-card[data-id]').forEach(function (card) {
      var it = BY_ID[card.getAttribute('data-id')]; if (!it) return;
      var p = card.querySelector('.price'); if (p) p.textContent = money(it.price);
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('.add-btn[data-add]'); if (!b) return;
      var it = BY_ID[b.getAttribute('data-add')];
      if (add(it.id, 1)) toast('Added ' + it.name + ' · ' + money(it.price));
    });
    // category filter
    var bar = document.querySelector('.menu-filter');
    if (bar) bar.addEventListener('click', function (e) {
      var c = e.target.closest('[data-filter]'); if (!c) return;
      var f = c.getAttribute('data-filter');
      bar.querySelectorAll('[data-filter]').forEach(function (x) { x.classList.toggle('active', x === c); x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
      document.querySelectorAll('.menu-card[data-cat]').forEach(function (card) { card.hidden = !(f === 'all' || card.getAttribute('data-cat') === f); });
      document.querySelectorAll('.menu-room').forEach(function (sec) {
        var any = sec.querySelector('.menu-card:not([hidden])'); sec.hidden = !any;
      });
    });
  }

  function renderOffers() {
    document.querySelectorAll('[data-offers]').forEach(function (el) {
      if (el.getAttribute('data-offers') === 'compact') {
        el.innerHTML = '<div class="hb-offer-strip"><span>🎁 <strong>First visit?</strong> Use code <button type="button" class="hb-code" data-copy="WELCOME15">WELCOME15</button> for 15% off your first order.</span><a href="' + ROOT + 'menu.html">Order now →</a></div>';
        return;
      }
      var h = '<div class="section-head"><div class="eyebrow">Special offers</div><h2>Little thank-yous</h2><p>Offers apply automatically when you qualify, or type the code in your order. Only the best eligible offer is used on each order.</p></div><div class="hb-offers">';
      OFFERS.forEach(function (o) {
        h += '<article class="hb-offer-card"><div class="hb-offer-ico">' + o.icon + '</div><h3>' + esc(o.title) + '</h3><p>' + esc(o.desc) + '</p>' +
          '<div class="hb-offer-foot"><button type="button" class="hb-code" data-copy="' + o.code + '" title="Copy code">' + o.code + '</button><span class="hb-offer-tag">' + (o.auto ? 'Applied automatically' : 'Enter code at checkout') + '</span></div></article>';
      });
      h += '</div>';
      el.innerHTML = h;
    });
    document.addEventListener('click', function (e) {
      var c = e.target.closest('[data-copy]'); if (!c) return;
      var code = c.getAttribute('data-copy');
      var done = function () { toast('Code ' + code + ' copied'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, done); else done();
    });
  }

  function prefillBooking() {
    var sel = document.querySelector('#reserve select'); if (!sel) return;
    var m = /[?&]room=([a-z]+)/i.exec(location.search); if (!m) return;
    var r = REGIONS[m[1].toLowerCase()]; if (!r) return;
    for (var i = 0; i < sel.options.length; i++) {
      if (sel.options[i].text.indexOf(r.room) > -1 || sel.options[i].text.toLowerCase().indexOf(m[1].toLowerCase()) > -1) { sel.selectedIndex = i; break; }
    }
    var t = document.getElementById('reserve'); if (t && t.scrollIntoView) setTimeout(function () { t.scrollIntoView({ behavior: 'smooth' }); }, 300);
  }

  function init() {
    buildCartUI();
    enhanceMenu();
    renderOffers();
    prefillBooking();
    syncMenuButtons();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
