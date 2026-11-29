/* The Heritage Brew — "Brew Guide" site assistant
 * Helps customers navigate the site, find dishes, add them to their order, understand offers and check out.
 * It runs entirely in the browser (intent matching, no server and no API key). See README-SHOP.txt for how to
 * connect a real AI model later. Depends on js/shop.js (window.HB).
 */
(function () {
  'use strict';
  var HB = window.HB; if (!HB) return;
  var MENU = HB.MENU, REGIONS = HB.REGIONS, OFFERS = HB.OFFERS, CATS = HB.CATS, ROOT = HB.ROOT, money = HB.money, esc = HB.esc;
  var KEY = 'hb_chat_v1';
  var NUMW = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  var REGION_KEYS = Object.keys(REGIONS);
  var TRIO = ['jaggery-masala-chai', 'mirchi-vada', 'rasgulla']; // a first-timer's trio from three regions

  /* ---------------- text helpers ---------------- */
  function norm(s) { return String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function has(t, list) {
    for (var i = 0; i < list.length; i++) if (new RegExp('(^| )' + list[i] + '( |$)').test(t)) return true;
    return false;
  }
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 1; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function tokMatch(t, u) {
    if (t === u) return true;
    if (t.length >= 4 && u.indexOf(t) === 0) return true;
    if (t.length >= 5 && u.length >= 5 && Math.abs(t.length - u.length) <= 1 && lev(t, u) <= 1) return true;
    return false;
  }
  var STOP = {};
  ('add order get want have please give me a an the i would like to some of and with for my can you could pls one two three four five six ' +
   'show tell about is are do does what which how much price cost rate in on at it its this that there any from your our menu dish dishes ' +
   'item items yes no ok okay also too more another need take buy put into cart plus x of').split(' ').forEach(function (w) { STOP[w] = 1; });

  function qtyFrom(word) {
    if (!word) return 1;
    var m = /^(\d{1,2})x?$/.exec(word); if (m) return Math.max(1, Math.min(20, +m[1]));
    return NUMW[word] || 1;
  }
  function guessQty(t) {
    var w = t.split(' '); for (var i = 0; i < w.length; i++) { var q = /^\d{1,2}$/.test(w[i]) ? +w[i] : (w[i] !== 'a' && w[i] !== 'an' ? NUMW[w[i]] : 0); if (q) return Math.min(20, q); }
    return 1;
  }

  /* ---------------- item matching ---------------- */
  var SORTED = MENU.slice().sort(function (a, b) { return norm(b.name).length - norm(a.name).length; });
  function findExact(t) {
    var s = ' ' + t + ' ', found = [];
    SORTED.forEach(function (it) {
      var n = ' ' + norm(it.name) + ' ', idx = s.indexOf(n);
      if (idx < 0) return;
      var before = s.slice(0, idx).trim().split(' ');
      found.push({ item: it, qty: qtyFrom(before[before.length - 1]) });
      s = s.slice(0, idx) + ' ' + s.slice(idx + n.length - 1); // consume so "banarasi thandai" doesn't also match "thandai"
    });
    return found;
  }
  function fuzzy(t) {
    var toks = t.split(' ').filter(function (w) { return w && !STOP[w] && !/^\d+$/.test(w); });
    if (!toks.length) return [];
    var res = [];
    MENU.forEach(function (it) {
      var itoks = norm(it.name).split(' ').filter(function (w) { return w !== 'and'; }), m = 0;
      itoks.forEach(function (u) { if (toks.some(function (x) { return tokMatch(x, u); })) m++; });
      if (m) res.push({ item: it, m: m, cov: m / itoks.length });
    });
    res.sort(function (a, b) { return b.m - a.m || b.cov - a.cov; });
    return res;
  }
  /* -> {kind:'exact'|'single'|'many'|'none', list:[{item,qty}]} */
  function resolve(t) {
    var ex = findExact(t); if (ex.length) return { kind: 'exact', list: ex };
    var sc = fuzzy(t); if (!sc.length) return { kind: 'none', list: [] };
    var top = sc[0], second = sc[1], q = guessQty(t);
    if (sc.length === 1 || (top.cov === 1 && (!second || second.m < top.m || second.cov < top.cov)) || (top.m >= 2 && (!second || second.m < top.m)))
      return { kind: 'single', list: [{ item: top.item, qty: q, others: sc.slice(1, 3).map(function (x) { return x.item; }) }] };
    return { kind: 'many', qty: q, list: sc.filter(function (x) { return x.m === top.m; }).slice(0, 5).map(function (x) { return { item: x.item, qty: q }; }) };
  }

  /* ---------------- reply builders ---------------- */
  function link(label, path, alt) { return '<a class="cb-link' + (alt ? ' alt' : '') + '" href="' + ROOT + path + '">' + label + ' →</a>'; }
  function itemRow(it, qty) {
    return '<div class="cb-item"><div class="cb-item-info"><strong>' + esc(it.name) + '</strong><span>' + REGIONS[it.region].name + ' · ' + CATS[it.cat] + '</span></div>' +
      '<div class="cb-item-price">' + money(it.price) + '</div><button type="button" class="cb-add" data-add="' + it.id + '" data-q="' + (qty || 1) + '">Add' + (qty > 1 ? ' ×' + qty : '') + '</button></div>';
  }
  function itemsHTML(list, qty) { return list.map(function (it) { return itemRow(it, qty); }).join(''); }
  function C(l, t) { return { l: l, t: t }; }
  function A(l, a) { return { l: l, a: a }; }
  var MAIN_CHIPS = [C('Show the menu', 'show me the menu'), C('Offers for me', 'what offers do you have'), C('Recommend something', 'recommend something'), C('Book a table', 'book a table'), C('Explore regions', 'explore regions'), C('Cultural events', 'cultural events')];

  function cartSummary() {
    var ev = HB.evaluate();
    if (!ev.lines.length) return { html: '<p>Your order is empty right now.</p><p>Tell me what you’re craving, or say something like “add 2 thandai”.</p>', chips: [C('Recommend something', 'recommend something'), C('Show sweets', 'show sweets'), C('Show drinks', 'show drinks')] };
    var h = '<p>Here’s your order so far:</p><div class="cb-sum">';
    ev.lines.forEach(function (l) { h += '<div><span>' + l.qty + ' × ' + esc(l.item.name) + '</span><span>' + money(l.item.price * l.qty) + '</span></div>'; });
    h += '<div><span>Subtotal</span><span>' + money(ev.subtotal) + '</span></div>';
    if (ev.discount) h += '<div class="disc"><span>' + esc(ev.applied.title) + '</span><span>−' + money(ev.discount) + '</span></div>';
    h += '<div class="tot"><span>Total</span><span>' + money(ev.total) + '</span></div></div>';
    ev.hints.forEach(function (x) { h += '<p>💡 ' + esc(x) + '</p>'; });
    h += '<p>You pay at the café — no online payment needed.</p>';
    return { html: h, chips: [A('Checkout', 'cart'), C('Add more', 'recommend something'), C('Apply a code', 'I have a promo code')] };
  }

  function afterAdd(done) {
    var ev = HB.evaluate();
    var h = '<p>Added ' + done.map(function (d) { return d.qty + ' × <strong>' + esc(d.item.name) + '</strong>'; }).join(', ') + ' to your order.</p>';
    h += '<p>Order so far: <strong>' + ev.count + ' item' + (ev.count > 1 ? 's' : '') + ' · ' + money(ev.total) + '</strong>';
    if (ev.applied) h += '<br>🎁 ' + esc(ev.applied.title) + ' is saving you ' + money(ev.discount) + '.';
    h += '</p>';
    if (ev.hints.length) h += '<p>💡 ' + esc(ev.hints[0]) + '</p>';
    return { html: h, chips: [A('Checkout', 'cart'), C('View my order', 'show my order'), C('Add something else', 'recommend something'), C('Offers', 'what offers do you have')] };
  }

  function offersReply() {
    var h = '<p>Here’s what’s on right now:</p>';
    OFFERS.forEach(function (o) {
      h += '<div class="cb-offer">' + o.icon + ' <strong>' + esc(o.title) + '</strong> — ' + esc(o.desc) + ' <code>' + o.code + '</code>' + (o.auto ? ' <em>(applied automatically)</em>' : '') + '</div>';
    });
    h += HB.isFirstTime() ? '<p>As this looks like your first order, <strong>WELCOME15</strong> will be applied for you at checkout (minimum ₹150).</p>' : '<p>Looks like you’ve ordered with us before, so the welcome offer won’t apply — but the others can.</p>';
    h += '<p>To use a code, just tell me, e.g. “apply FESTIVE100”. Only the best eligible offer is used per order.</p>';
    return { html: h, chips: [C('Show the menu', 'show me the menu'), C('View my order', 'show my order'), C('Recommend something', 'recommend something')] };
  }

  function priceOverview() {
    var s = MENU.slice().sort(function (a, b) { return a.price - b.price; });
    var lo = s[0].price, hi = s[s.length - 1].price;
    var cheapest = s.filter(function (x) { return x.price === lo; }).map(function (x) { return x.name; }).slice(0, 3).join(', ');
    return { html: '<p>Everything on our menu is between <strong>' + money(lo) + '</strong> (' + esc(cheapest) + ') and <strong>' + money(hi) + '</strong>.</p><p>Tell me a dish for its exact price, or a budget like “drinks under ₹100”.</p>', chips: [C('Drinks under ₹100', 'drinks under 100'), C('Sweets', 'show sweets'), C('Savoury', 'show savoury')] };
  }

  function browse(f) {
    var list = MENU.filter(function (it) {
      return (!f.cats.length || f.cats.indexOf(it.cat) > -1) && (!f.region || it.region === f.region) && (!f.budget || it.price <= f.budget);
    });
    if (f.cheap || f.budget) list.sort(function (a, b) { return a.price - b.price; });
    var bits = [];
    if (f.cats.length) bits.push(f.cats.length > 1 ? 'dishes' : (f.cats[0] === 'sweet' ? 'sweets' : f.cats[0] === 'drink' ? 'drinks' : 'savoury plates'));
    var what = bits.length ? bits[0] : 'dishes';
    var where = f.region ? ' from ' + REGIONS[f.region].name : '';
    var under = f.budget ? ' up to ' + money(f.budget) : '';
    if (!list.length) return { html: '<p>I couldn’t find ' + what + where + under + '. Want to see the whole menu instead?</p>', chips: [C('Show the menu', 'show me the menu'), C('Cheapest dishes', 'cheapest dishes')] };
    var shown = list.slice(0, 8);
    var h = '<p>' + (f.cheap && !f.budget ? 'Our most affordable ' : 'Here are ') + what + where + under + ':</p>' + itemsHTML(shown, 1);
    if (list.length > shown.length) h += '<p>…and ' + (list.length - shown.length) + ' more on the full menu.</p>';
    h += '<p>' + link('Full menu', 'menu.html', true) + (f.region ? link(REGIONS[f.region].room, REGIONS[f.region].page, true) : '') + '</p>';
    var chips = [A('Checkout', 'cart')];
    if (!f.cats.length || f.cats.length > 1) chips.push(C('Drinks', 'show drinks' + (f.region ? ' from ' + REGIONS[f.region].name : '')));
    chips.push(C('Offers', 'what offers do you have'));
    return { html: h, chips: chips };
  }

  function recommend() {
    var items = TRIO.map(function (id) { return HB.BY_ID[id]; });
    var sum = items.reduce(function (s, i) { return s + i.price; }, 0);
    return { html: '<p>A lovely first round — three regions in one sitting:</p>' + itemsHTML(items, 1) + '<p>Together that’s ' + money(sum) + ', and dishes from 3 regions also unlock the <strong>Five-Room Explorer</strong> offer.</p>',
      chips: [A('Add all three', 'addtrio'), C('Something sweet', 'show sweets'), C('Something warm to drink', 'show drinks'), C('Offers', 'what offers do you have')] };
  }

  function nav(html, path, label, chips, auto) { return { html: html + '<p>' + link(label, path) + '</p>', chips: chips, nav: auto ? ROOT + path : null }; }

  /* ---------------- the brain ---------------- */
  function findRegion(t) {
    for (var i = 0; i < REGION_KEYS.length; i++) if (has(t, REGIONS[REGION_KEYS[i]].alias)) return REGION_KEYS[i];
    return null;
  }

  function think(raw) {
    var t = norm(raw), words = t ? t.split(' ') : [];
    if (!t) return [{ html: '<p>Try “show me sweets”, “add 2 thandai” or “any discounts?”.</p>', chips: MAIN_CHIPS }];
    var go = has(t, ['take me', 'go to', 'open', 'navigate', 'bring me', 'redirect me', 'send me']);

    // greetings / thanks / help
    if (/^(hi+|hello|hey+|namaste|hola|yo|good (morning|afternoon|evening))( there| guide| brew guide| team)?$/.test(t))
      return [{ html: '<p>Namaste! 🙏 I’m Brew Guide. I can find dishes, add them to your order, explain offers or take you anywhere on the site.</p>' + (HB.isFirstTime() ? '<p>First visit? Use <strong>WELCOME15</strong> — 15% off your first order, applied automatically.</p>' : ''), chips: MAIN_CHIPS }];
    if (words.length <= 5 && has(t, ['thanks', 'thank you', 'thankyou', 'thx', 'bye', 'goodbye']))
      return [{ html: '<p>My pleasure! Anything else I can help you with?</p>', chips: [A('Checkout', 'cart'), C('Show the menu', 'show me the menu')] }];
    if (has(t, ['help', 'what can you do', 'how does this work', 'who are you', 'what are you']))
      return [{ html: '<p>I’m the Heritage Brew guide. I can:</p><ul><li>find dishes by region, type or budget</li><li>add items to your order (“add 2 thandai”)</li><li>explain discounts and apply codes</li><li>take you to the menu, regions, events or booking</li></ul>', chips: MAIN_CHIPS }];

    // clear order
    if (/(clear|empty|reset|cancel) (my |the )?(cart|order|basket)/.test(t)) { HB.clear(); return [{ html: '<p>Done — your order is cleared.</p>', chips: [C('Show the menu', 'show me the menu'), C('Recommend something', 'recommend something')] }]; }

    // promo codes
    var codeHit = null;
    OFFERS.forEach(function (o) { if (t.indexOf(o.code.toLowerCase()) > -1) codeHit = o; });
    if (codeHit && !has(t, ['what', 'how', 'tell', 'explain', 'details'])) {
      var r = HB.applyCode(codeHit.code);
      return [{ html: '<p>' + esc(r.msg) + '</p>', chips: [A('Checkout', 'cart'), C('View my order', 'show my order')] }];
    }
    if (has(t, ['apply', 'use']) && has(t, ['code', 'coupon', 'promo']) && !codeHit) {
      var m = /(?:code|coupon|promo)\s+([a-z0-9]{4,20})/.exec(t);
      if (m) { var r2 = HB.applyCode(m[1]); return [{ html: '<p>' + esc(r2.msg) + '</p>', chips: [A('Checkout', 'cart')] }]; }
    }

    var res = resolve(t);
    var addVerb = has(t, ['add', 'order', 'get', 'want', 'buy', 'give', 'take', 'need', 'put', 'ill have', 'id like', 'i ll have', 'i d like', 'i would like']) &&
      !has(t, ['do you', 'is there', 'are there', 'what', 'which', 'how much', 'price', 'cost']);

    // remove
    if (has(t, ['remove', 'delete', 'drop', 'minus'])) {
      if (res.kind === 'exact' || res.kind === 'single') {
        var gone = res.list.map(function (x) { HB.remove(x.item.id); return esc(x.item.name); });
        return [{ html: '<p>Removed ' + gone.join(', ') + ' from your order.</p>', chips: [C('View my order', 'show my order'), C('Show the menu', 'show me the menu')] }];
      }
      var ev0 = HB.evaluate();
      return [{ html: '<p>Which item should I remove?</p>', chips: ev0.lines.map(function (l) { return C('Remove ' + l.item.name, 'remove ' + l.item.name); }).concat([C('Clear everything', 'clear my order')]) }];
    }

    // add to order
    if (addVerb && res.kind !== 'none') {
      if (res.kind === 'many') {
        return [{ html: '<p>Which one would you like' + (res.qty > 1 ? ' (×' + res.qty + ')' : '') + '?</p>' + itemsHTML(res.list.map(function (x) { return x.item; }), res.qty), chips: [A('Checkout', 'cart')] }];
      }
      var done = res.list.map(function (x) { HB.add(x.item.id, x.qty); return x; });
      return [afterAdd(done)];
    }

    // cart / checkout
    if (has(t, ['cart', 'checkout', 'check out', 'bill', 'pay', 'payment', 'place order', 'my order', 'basket', 'total', 'order summary'])) {
      var cs = cartSummary();
      if (go || has(t, ['checkout', 'check out', 'place order', 'pay'])) { if (HB.evaluate().lines.length) setTimeout(HB.openCart, 500); }
      return [cs];
    }

    // offers
    if (has(t, ['offer', 'offers', 'discount', 'discounts', 'deal', 'deals', 'coupon', 'coupons', 'promo', 'promos', 'promotion', 'code', 'codes', 'voucher', 'save', 'student', 'students', 'cheaper']) ||
        (has(t, ['first time', 'first visit', 'new customer', 'new here']) && has(t, ['customer', 'discount', 'offer', 'deal', 'order', 'coupon', 'code', 'save'])))
      return [offersReply()];

    // honest "I don't have that" answers
    if (has(t, ['contact', 'phone', 'call', 'address', 'where are you', 'location', 'directions', 'map', 'hours', 'opening hours', 'timing', 'timings', 'open now', 'closing time', 'what time', 'delivery', 'deliver', 'parking', 'wifi', 'whatsapp', 'email']))
      return [{ html: '<p>I don’t have the café’s address, opening hours or delivery details on this site yet, so I don’t want to guess. The best way to reach the team is the booking form — add anything you need in its note box.</p><p>' + link('Booking form', 'booking.html') + '</p>', chips: [C('Book a table', 'book a table'), C('Show the menu', 'show me the menu')] }];
    if (has(t, ['allergy', 'allergic', 'allergen', 'allergens', 'nut', 'nuts', 'gluten', 'vegan', 'jain', 'egg', 'eggless', 'ingredient', 'ingredients', 'dairy', 'lactose', 'diabetic', 'sugar free', 'veg', 'vegetarian']))
      return [{ html: '<p>I can’t confirm ingredients or allergens from the website, so please don’t rely on me for that. Tell our team about any allergy or dietary need — there’s a note box when you place your order and in the booking form.</p>', chips: [A('Open my order', 'cart'), C('Show the menu', 'show me the menu')] }];


    // table booking
    if (has(t, ['book', 'booking', 'reserve', 'reservation', 'table', 'tables', 'seat', 'seats', 'seating'])) {
      var rk = findRegion(t), path = 'booking.html' + (rk ? '?room=' + rk : '');
      return [{ html: '<p>Happy to help you reserve a table' + (rk ? ' in the <strong>' + REGIONS[rk].room + '</strong>' : '') + '. Choose your cultural room, date and party size in the reservation form.</p><p>' + link('Book a table', path) + '</p>',
        chips: REGION_KEYS.map(function (k) { return C(REGIONS[k].room, 'book a table in ' + REGIONS[k].name); }), nav: go ? ROOT + path : null }];
    }

    // events
    if (has(t, ['event', 'events', 'festival', 'festivals', 'workshop', 'workshops', 'whats on', 'happening', 'calendar', 'performance', 'performances']))
      return [nav('<p>Our festival evenings and cultural experiences are listed on the Cultural Events page.</p>', 'events.html', 'Cultural events', [C('Book a table', 'book a table'), C('Show the menu', 'show me the menu')], go)];

    // prices / item info
    var priceQ = has(t, ['price', 'cost', 'how much', 'rate', 'pricing', 'prices', 'costs']);
    if ((priceQ || res.kind === 'exact') && res.kind !== 'none') {
      var its = res.kind === 'many' ? res.list : res.list;
      return [{ html: '<p>' + (its.length > 1 ? 'Here they are:' : 'Here you go:') + '</p>' + itemsHTML(its.map(function (x) { return x.item; }), 1) + (res.kind === 'single' && res.list[0].others && res.list[0].others.length ? '<p>Also on the menu: ' + res.list[0].others.map(function (o) { return esc(o.name); }).join(', ') + '.</p>' : ''), chips: [A('Checkout', 'cart'), C('Show the menu', 'show me the menu')] }];
    }

    // filters: category / region / budget
    var f = { cats: [], region: findRegion(t), budget: null, cheap: false };
    if (has(t, ['sweet', 'sweets', 'dessert', 'desserts', 'mithai', 'kheer'])) f.cats.push('sweet');
    if (has(t, ['drink', 'drinks', 'beverage', 'beverages', 'sip', 'thirsty', 'refreshing'])) f.cats.push('drink');
    if (has(t, ['savoury', 'savory', 'snack', 'snacks', 'spicy', 'salty', 'chaat', 'breakfast', 'bite', 'bites', 'starter', 'starters'])) f.cats.push('savoury');
    if (has(t, ['hungry', 'food', 'eat', 'meal', 'lunch', 'dinner']) && !f.cats.length) f.cats = ['savoury', 'sweet'];
    var bm = /(?:under|below|less than|within|upto|up to|max|maximum|budget|around|cheaper than)\s*(?:of\s*)?(?:rs|inr|rupees)?\s*(\d{2,4})/.exec(t) || /(\d{2,4})\s*(?:rs|rupees|inr)?\s*(?:budget|or less|max)/.exec(t);
    if (bm) f.budget = +bm[1];
    if (has(t, ['cheap', 'cheapest', 'affordable', 'lowest', 'economical', 'inexpensive', 'budget friendly'])) f.cheap = true;

    var regionInfo = f.region && has(t, ['about', 'story', 'culture', 'room', 'visit', 'explore', 'architecture', 'tell me']) && !f.cats.length && !f.budget && !has(t, ['menu', 'dish', 'dishes', 'eat']);
    if (regionInfo) {
      var R = REGIONS[f.region];
      return [{ html: '<p>The <strong>' + R.room + '</strong> brings ' + R.name + ' to the table — its own architecture, textiles, festival story and dishes.</p><p>' + link('Visit the room', R.page) + link('Book it', 'booking.html?room=' + f.region, true) + '</p>',
        chips: [C('See ' + R.name + ' dishes', 'show dishes from ' + R.name), C('Explore other regions', 'explore regions')], nav: go ? ROOT + R.page : null }];
    }
    if (f.cats.length || f.region || f.budget || f.cheap) return [browse(f)];

    // recommendations
    if (has(t, ['recommend', 'recommendation', 'suggest', 'suggestion', 'popular', 'best', 'surprise', 'favourite', 'favorite', 'signature', 'must try', 'what should i', 'what to try', 'first time', 'something', 'special', 'speciality', 'ideas']))
      return [recommend()];

    // site navigation
    if (has(t, ['region', 'regions', 'rooms', 'room', 'explore', 'cultures', 'culture', 'atlas', 'story', 'about', 'five rooms', 'landscapes']))
      return [{ html: '<p>We have five cultural rooms — Uttarakhand, West Bengal, Ujjain, Banaras and Jodhpur — each with its own architecture, plates and festivals.</p><p>' + link('Explore all regions', 'regions.html') + '</p>',
        chips: REGION_KEYS.map(function (k) { return C(REGIONS[k].name, 'tell me about ' + REGIONS[k].name); }), nav: go ? ROOT + 'regions.html' : null }];
    if (has(t, ['home', 'homepage', 'main page', 'landing']))
      return [nav('<p>Taking you to the home page.</p>', 'index.html', 'Home page', MAIN_CHIPS, true)];
    if (has(t, ['menu', 'dishes', 'dish', 'items', 'serve', 'serving', 'food menu']))
      return [{ html: '<p>Our Pan-Indian menu has ' + MENU.length + ' dishes from five regions — savoury plates, sweets and drinks, from ' + money(Math.min.apply(null, MENU.map(function (m) { return m.price; }))) + '.</p><p>' + link('Open the menu', 'menu.html') + '</p>',
        chips: [C('Savoury', 'show savoury'), C('Sweets', 'show sweets'), C('Drinks', 'show drinks'), C('Cheapest', 'cheapest dishes')], nav: go ? ROOT + 'menu.html' : null }];

    if (has(t, ['order', 'ordering', 'how do i order', 'how to order']))
      return [{ html: '<p>Ordering is easy:</p><ul><li>Tap <strong>Add +</strong> on any dish — or tell me, e.g. “add 2 thandai”</li><li>Open <strong>Your order</strong> to apply a code and enter your name and mobile</li><li>Place it and pay at the café</li></ul>', chips: [C('Show the menu', 'show me the menu'), C('Recommend something', 'recommend something'), A('Open my order', 'cart')] }];

    // partial dish name (e.g. "kachori", "masala") -> show the matching dishes
    if (res.kind !== 'none') {
      return [{ html: '<p>' + (res.list.length > 1 ? 'These match:' : 'Here you go:') + '</p>' + itemsHTML(res.list.map(function (x) { return x.item; }), 1), chips: [A('Checkout', 'cart'), C('Show the menu', 'show me the menu')] }];
    }

    return [{ html: '<p>I didn’t quite catch that. I can find dishes (“sweets from Bengal”, “drinks under ₹100”), add them to your order, explain offers, or take you to a page.</p>', chips: MAIN_CHIPS }];
  }

  /* ---------------- UI ---------------- */
  var state = { open: false, msgs: [], chips: [] };
  try { var saved = JSON.parse(sessionStorage.getItem(KEY)); if (saved && saved.msgs) state = saved; } catch (e) { /* ignore */ }
  function persist() { try { state.msgs = state.msgs.slice(-60); sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }

  var fab, panel, body, chipsEl, input, busy = false, queue = [];

  function build() {
    fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'hb-chat-fab'; fab.setAttribute('aria-label', 'Open the Brew Guide assistant');
    fab.innerHTML = '<span class="dot"></span><span>💬</span><span class="lbl">Ask Brew Guide</span>';
    fab.addEventListener('click', function () { setOpen(true); });

    panel = document.createElement('section');
    panel.className = 'hb-chat'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Brew Guide assistant');
    panel.innerHTML = '<header class="hb-chat-head"><div class="hb-avatar">☕</div><div><strong>Brew Guide</strong><span>Menu · offers · orders · navigation</span></div><button type="button" class="hb-x" aria-label="Close chat">×</button></header>' +
      '<div class="hb-chat-body" aria-live="polite"></div><div class="hb-chips"></div>' +
      '<form class="hb-chat-form" autocomplete="off"><input type="text" maxlength="200" placeholder="Ask me anything, e.g. “add 2 thandai”" aria-label="Type your message"><button type="submit" aria-label="Send">➤</button></form>' +
      '<div class="hb-chat-note">Automated assistant · I can’t confirm allergens</div>';
    document.body.appendChild(fab); document.body.appendChild(panel);
    body = panel.querySelector('.hb-chat-body'); chipsEl = panel.querySelector('.hb-chips'); input = panel.querySelector('input');

    panel.querySelector('.hb-x').addEventListener('click', function () { setOpen(false); });
    panel.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var v = input.value.trim(); if (!v) return; input.value = ''; userSay(v); });
    panel.addEventListener('click', onPanelClick);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && state.open) setOpen(false); });

    state.msgs.forEach(function (m) { body.appendChild(bubble(m)); });
    renderChips();
    if (state.open) setOpen(true, true);
  }

  function bubble(m) { var d = document.createElement('div'); d.className = 'hb-msg ' + m.from; d.innerHTML = m.html; return d; }
  function scroll() { body.scrollTop = body.scrollHeight; }
  function renderChips() {
    chipsEl.innerHTML = '';
    (state.chips || []).forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'hb-chip'; b.textContent = c.l;
      if (c.a) b.setAttribute('data-a', c.a); else b.setAttribute('data-t', c.t);
      chipsEl.appendChild(b);
    });
  }
  function setOpen(v, silent) {
    state.open = v; panel.classList.toggle('open', v); document.body.classList.toggle('hb-chat-open', v);
    if (!silent) persist();
    if (v) {
      if (!state.msgs.length && !queue.length && !busy) enqueue(think('hello'));
      setTimeout(scroll, 30); if (!silent && window.matchMedia && matchMedia('(min-width:521px)').matches) setTimeout(function () { input.focus(); }, 60);
    }
  }
  function push(from, html) { var m = { from: from, html: html }; state.msgs.push(m); body.appendChild(bubble(m)); scroll(); persist(); }
  function userSay(text) {
    state.chips = []; renderChips();
    push('user', esc(text));
    enqueue(think(text));
  }
  function enqueue(parts) { queue = queue.concat(parts); if (!busy) drain(); }
  function drain() {
    var p = queue.shift(); if (!p) { busy = false; return; }
    busy = true;
    var typing = document.createElement('div'); typing.className = 'hb-typing'; typing.innerHTML = '<i></i><i></i><i></i>'; body.appendChild(typing); scroll();
    setTimeout(function () {
      typing.remove(); push('bot', p.html);
      state.chips = queue.length ? [] : (p.chips || []); renderChips(); persist();
      if (p.nav) setTimeout(function () { location.href = p.nav; }, 900);
      drain();
    }, 380 + Math.min(500, (p.html || '').length * 1.2));
  }

  function onPanelClick(e) {
    var add = e.target.closest('.cb-add');
    if (add) {
      var id = add.getAttribute('data-add'), q = +add.getAttribute('data-q') || 1, it = HB.BY_ID[id];
      if (it) { HB.add(id, q); add.textContent = 'Added ✓'; state.chips = []; renderChips(); enqueue([afterAdd([{ item: it, qty: q }])]); }
      return;
    }
    var chip = e.target.closest('.hb-chip'); if (!chip) return;
    var a = chip.getAttribute('data-a');
    if (a === 'cart') { state.chips = []; renderChips(); HB.openCart(); }
    else if (a === 'addtrio') {
      state.chips = []; renderChips(); var done = TRIO.map(function (id) { HB.add(id, 1); return { item: HB.BY_ID[id], qty: 1 }; });
      enqueue([afterAdd(done)]);
    } else userSay(chip.getAttribute('data-t'));
  }

  HB.chat = { think: think, resolve: resolve };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
