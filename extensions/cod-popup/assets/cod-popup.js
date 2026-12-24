/* cod-popup.js - COD / full-advance chooser shown before checkout */
(function () {
  if (window.CodAdvance) { return; }
  var root, sheet, st = {}, onPick = null, lastFocus = null, busy = false;

  function cfg(k, d) { var n = parseFloat(root.getAttribute('data-' + k)); return isNaN(n) ? d : n; }
  function fmt(n) { return root.getAttribute('data-cur') + ' ' + Math.round(n).toLocaleString('en-US'); }
  function sub(s) { return (s || '').replace(/\{(\w+)\}/g, function (m, k) { return st.tokens && st.tokens[k] != null ? st.tokens[k] : m; }); }

  function calc(items) {
    var adv = cfg('advance', 500), del = cfg('delivery', 300);
    var codTotal = items + del, codNow = Math.min(adv, codTotal);
    st.items = items; st.codNow = codNow; st.codLater = codTotal - codNow; st.delivery = del;
    st.tokens = { advance: fmt(codNow), delivery: fmt(del), items: fmt(items), later: fmt(codTotal - codNow), total: fmt(codTotal) };
    var map = { items: fmt(items), adv_now: fmt(items), adv_later: fmt(0), cod_now: fmt(codNow), cod_del: fmt(del), cod_later: fmt(codTotal - codNow) };
    [].forEach.call(root.querySelectorAll('[data-v]'), function (e) { var k = e.getAttribute('data-v'); if (map[k] != null) { e.textContent = map[k]; } });
    [].forEach.call(root.querySelectorAll('[data-t]'), function (e) {
      if (!e.__tpl) { e.__tpl = e.textContent; }
      e.textContent = sub(e.__tpl);
    });
  }

  function getItems(o) {
    if (o && typeof o.total === 'number') { return Promise.resolve(o.total); }
    return fetch('/cart.js', { headers: { 'Accept': 'application/json' } }).then(function (r) { return r.json(); })
      .then(function (c) { return { total: (c.original_total_price != null ? c.original_total_price : c.total_price) / 100, count: c.item_count }; });
  }

  function show() {
    root.classList.add('open'); root.setAttribute('aria-hidden', 'false');
    document.body.classList.add('codadv-lock');
    setTimeout(function () { if (sheet) { sheet.focus(); } }, 30);
  }
  function hide() {
    root.classList.remove('open'); root.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('codadv-lock');
    busy = false;
    [].forEach.call(root.querySelectorAll('[data-pay-pick]'), function (b) { b.disabled = false; });
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  function open(o) {
    root = root || document.querySelector('[data-codadv]');
    if (!root) { location.href = '/checkout'; return; }
    sheet = root.querySelector('.codadv-sheet');
    lastFocus = document.activeElement; onPick = (o && o.onPick) || null;
    getItems(o).then(function (c) {
      var total = typeof c === 'number' ? c : c.total;
      if (typeof c === 'object' && c.count === 0) { location.href = '/cart'; return; }
      calc(total); show();
    }).catch(function () { location.href = '/checkout'; });
  }

  function pick(kind) {
    if (busy) { return; }
    busy = true;
    [].forEach.call(root.querySelectorAll('[data-pay-pick]'), function (b) { b.disabled = true; });
    var cod = kind === 'cod';
    var attrs = cod
      ? { 'Pay mode': 'COD', 'Payment option': root.getAttribute('data-label-cod') + ' (advance ' + fmt(st.codNow) + ')', 'Advance to collect': fmt(st.codNow), 'Pay on delivery': fmt(st.codLater) }
      : { 'Pay mode': 'ADVANCE', 'Payment option': root.getAttribute('data-label-adv') + ' (free delivery)', 'Advance to collect': fmt(st.items), 'Pay on delivery': fmt(0) };
    fetch('/cart/update.js', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify({ attributes: attrs }) })
      .catch(function () {})
      .then(function () {
        if (onPick) { try { onPick(kind); } catch (e) {} }
        location.href = '/checkout';
      });
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) { return; }
    var p = t.closest('[data-pay-pick]');
    if (p) { e.preventDefault(); pick(p.getAttribute('data-pay-pick')); return; }
    if (t.closest('[data-pay-close]')) { e.preventDefault(); hide(); return; }
    var c = t.closest('button[name="checkout"],input[name="checkout"],a[href^="/checkout"],#CartDrawer-Checkout,.shopify-payment-button__button,.shopify-payment-button button');
    if (c && !c.closest('[data-codadv]')) { e.preventDefault(); e.stopPropagation(); open(); }
  }, true);

  document.addEventListener('submit', function (e) {
    var s = e.submitter;
    if (s && s.name === 'checkout') { e.preventDefault(); e.stopPropagation(); open(); }
  }, true);

  document.addEventListener('keydown', function (e) {
    if (!root || !root.classList.contains('open')) { return; }
    if (e.key === 'Escape') { hide(); return; }
    if (e.key === 'Tab') {
      var f = [].slice.call(root.querySelectorAll('button:not([disabled])'));
      if (!f.length) { return; }
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  window.CodAdvance = { open: open, close: hide, reset: function () { busy = false; onPick = null; } };
})();

/* Back button / bfcache: the page can come back with the popup frozen on the old choice. Reset it every time. */
(function () {
  function reset() {
    var r = document.querySelector('[data-codadv]');
    if (!r) { return; }
    r.classList.remove('open'); r.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('codadv-lock');
    [].forEach.call(r.querySelectorAll('[data-pay-pick]'), function (b) { b.disabled = false; });
    if (window.CodAdvance && window.CodAdvance.reset) { window.CodAdvance.reset(); }
  }
  window.addEventListener('pageshow', function (e) {
    var nav = (window.performance && performance.getEntriesByType) ? (performance.getEntriesByType('navigation')[0] || {}) : {};
    if (e.persisted || nav.type === 'back_forward') { reset(); }
  });
})();
