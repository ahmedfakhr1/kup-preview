/* KUP site script: header, drawers, bottom bar, pickup basket, chips, signature */
(function () {
  'use strict';
  var d = document, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WA = '201555706711';

  /* images stay lazy in the markup; warm them shortly after load so scrolling never waits */
  function warm() { setTimeout(function () { $$('img[loading="lazy"]').forEach(function (i) { i.loading = 'eager'; }); }, 1000); }
  if (d.readyState === 'complete') warm(); else addEventListener('load', warm);

  /* header turns solid once the hero is behind it */
  var hd = $('.hd'), sentinel = $('#top-sentinel');
  if (hd && sentinel && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { hd.classList.toggle('solid', !es[0].isIntersecting); }, { rootMargin: '-' + (parseInt(getComputedStyle(d.documentElement).getPropertyValue('--hh')) || 64) + 'px 0px 0px 0px' }).observe(sentinel);
  }

  /* dialogs */
  function openDlg(dlg) { if (!dlg) return; if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); syncBar(); }
  function closeDlg(dlg) { if (!dlg) return; if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); syncBar(); }
  var nav = $('#navd'), ar = $('#ar'), basket = $('#basket');
  $$('[data-open]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      var t = b.getAttribute('data-open');
      if (t === 'basket' && !basket) return;          // on other pages the link goes to the menu page
      e.preventDefault(); openDlg($('#' + t));
    });
  });
  $$('dialog').forEach(function (dlg) {
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDlg(dlg); });
    dlg.addEventListener('close', syncBar);
    $$('[data-close]', dlg).forEach(function (b) { b.addEventListener('click', function () { closeDlg(dlg); }); });
  });
  if (nav) $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { closeDlg(nav); }); });

  /* bottom bar: hides on scroll down, over the footer, and under any open dialog */
  var bar = $('.bar'), ft = $('.ft'), lastY = scrollY, overFt = false, ticking = false, goingDown = false;
  function syncBar() {
    if (!bar) return;
    var anyOpen = $$('dialog').some(function (x) { return x.open; });
    bar.classList.toggle('hide', overFt || anyOpen || (goingDown && scrollY > 120));
  }
  if (bar) {
    if (ft && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { overFt = es[0].isIntersecting; syncBar(); }, { rootMargin: '0px 0px 0px 0px' }).observe(ft);
    addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        ticking = false; var y = scrollY, dy = y - lastY;
        if (Math.abs(dy) > 6) { goingDown = dy > 0; lastY = y; syncBar(); }
      });
    }, { passive: true });
  }

  /* toast */
  var toast = $('#toast'), tt;
  function say(msg) { if (!toast) return; toast.textContent = msg; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('show'); }, 1900); }

  /* pickup basket (menu page) */
  var KEY = 'kup-basket', PKEY = 'kup-pickup';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { } }
  var lines = load();
  function count() { return lines.reduce(function (n, l) { return n + l.qty; }, 0); }
  function paintCount() {
    var n = count();
    $$('.cnt').forEach(function (c) { c.textContent = n; c.hidden = n === 0; });
    $$('[data-basket]').forEach(function (b) { b.setAttribute('aria-label', 'Basket, ' + n + (n === 1 ? ' item' : ' items')); });
  }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function lineTotal(l) { return l.qty * (l.price + (l.milk ? 40 : 0)); }
  function total() { return lines.reduce(function (n, l) { return n + lineTotal(l); }, 0); }
  function find(key) { for (var i = 0; i < lines.length; i++) if (lines[i].key === key) return i; return -1; }
  function paintStars() {
    $$('.sb[data-key]').forEach(function (b) { b.setAttribute('aria-pressed', find(b.getAttribute('data-key')) > -1 ? 'true' : 'false'); });
  }
  function commit() { save(lines); paintCount(); paintStars(); renderBasket(); }

  function labelOf(b) {
    var f = b.getAttribute('data-form'), nm = b.getAttribute('data-label') || b.getAttribute('data-name');
    if (f === 'hot') return 'Hot ' + nm;
    if (f === 'ice') return 'Iced ' + nm;
    if (f === 'blend') return 'Blended ' + nm;
    if (f === 'size') return nm + ' ' + b.getAttribute('data-size');
    return nm;
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.sb[data-key]'); if (!b) return;
    var key = b.getAttribute('data-key'), i = find(key);
    if (i > -1) { lines.splice(i, 1); say('Removed: ' + labelOf(b)); }
    else {
      lines.push({ key: key, label: labelOf(b), price: +b.getAttribute('data-price'), qty: 1, milk: false, milkOk: b.getAttribute('data-milk') || '' });
      say('Added: ' + labelOf(b));
    }
    commit();
  });

  var bl = $('#bl');
  function renderBasket() {
    if (!bl) return;
    bl.innerHTML = '';
    var empty = $('#bempty'); if (empty) empty.hidden = lines.length > 0;
    lines.forEach(function (l, i) {
      var li = d.createElement('li');
      li.innerHTML = '<div class="top"><span></span><span></span></div><div class="ctl"><div class="step"><button type="button" aria-label="Fewer" data-a="dec">&minus;</button><output aria-live="polite"></output><button type="button" aria-label="More" data-a="inc">+</button></div></div>';
      $('.top span:first-child', li).textContent = l.label;
      $('.top span:last-child', li).textContent = fmt(lineTotal(l));
      $('output', li).textContent = l.qty;
      if (l.milkOk) {
        var lab = d.createElement('label'); lab.className = 'milk';
        lab.innerHTML = '<input type="checkbox"><span></span>';
        $('span', lab).textContent = (l.milkOk === 'foam' ? 'Plant-based milk or cold foam +40' : 'Plant-based milk +40');
        $('input', lab).checked = !!l.milk;
        $('input', lab).addEventListener('change', function (e) { l.milk = e.target.checked; commit(); });
        $('.ctl', li).appendChild(lab);
      }
      $('[data-a="dec"]', li).addEventListener('click', function () { l.qty -= 1; if (l.qty < 1) lines.splice(i, 1); commit(); });
      $('[data-a="inc"]', li).addEventListener('click', function () { l.qty += 1; commit(); });
      bl.appendChild(li);
    });
    var t = $('#btotal'); if (t) t.textContent = fmt(total());
    link();
  }

  var prefs = {}; try { prefs = JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { }
  var nameIn = $('#bname'), whenSel = $('#bwhen'), send = $('#bsend'), err = $('#berr');
  function branch() { var r = $('input[name="branch"]:checked'); return r ? r.value : ''; }
  function message() {
    var out = ['Hi KUP, I would like to order for pickup:', ''];
    lines.forEach(function (l) { out.push(l.qty + ' x ' + l.label + (l.milk ? ' (plant-based milk +40)' : '')); });
    out.push('', 'Branch: ' + branch(), 'Pickup: ' + (whenSel ? whenSel.value : ''), 'Name: ' + (nameIn ? nameIn.value.trim() : ''), 'Total: ' + fmt(total()) + ' EGP');
    return out.join('\n');
  }
  function link() {
    if (!send) return;
    send.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(message());
    var ok = lines.length > 0 && nameIn && nameIn.value.trim();
    send.setAttribute('aria-disabled', ok ? 'false' : 'true');
  }
  if (send) {
    if (prefs.name && nameIn) nameIn.value = prefs.name;
    if (prefs.branch) { var rb = $('input[name="branch"][value="' + prefs.branch + '"]'); if (rb) rb.checked = true; }
    [nameIn, whenSel].concat($$('input[name="branch"]')).forEach(function (el) {
      el && el.addEventListener('input', function () {
        try { localStorage.setItem(PKEY, JSON.stringify({ name: nameIn.value, branch: branch() })); } catch (e) { }
        if (err) err.textContent = ''; link();
      });
    });
    send.addEventListener('click', function (e) {
      if (!lines.length) { e.preventDefault(); err.textContent = 'Add a drink first: tap a star on the menu.'; return; }
      if (!nameIn.value.trim()) { e.preventDefault(); err.textContent = 'Add your name so we can call it at the counter.'; nameIn.focus(); }
    });
  }
  paintCount(); paintStars(); renderBasket();
  addEventListener('storage', function (e) { if (e.key === KEY) { lines = load(); paintCount(); paintStars(); renderBasket(); } });
  if (basket && /basket/.test(location.hash + location.search)) openDlg(basket);

  /* menu chips: the active one follows the scroll, and the strip keeps it in view */
  var chips = $$('.chip');
  if (chips.length && 'IntersectionObserver' in window) {
    var map = {}; chips.forEach(function (c) { map[c.getAttribute('href').slice(1)] = c; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        chips.forEach(function (c) { c.removeAttribute('aria-current'); });
        var c = map[e.target.id]; if (!c) return;
        c.setAttribute('aria-current', 'true');
        var strip = c.parentElement; if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: c.offsetLeft - 24, behavior: reduce ? 'auto' : 'smooth' });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    $$('.msec').forEach(function (s) { io.observe(s); });
    chips.forEach(function (c) { c.addEventListener('click', function () { chips.forEach(function (x) { x.removeAttribute('aria-current'); }); c.setAttribute('aria-current', 'true'); }); });
  }

  /* Ahmed's signature: writes itself on hover, or once when it scrolls into view on a touch screen */
  (function () { var a = d.querySelector('a.sig'); if (!a) return; function play() { a.classList.remove('on'); void a.getBoundingClientRect(); a.classList.add('on') } a.addEventListener('mouseenter', function () { if (!a.classList.contains('on')) play() }); if (!matchMedia('(hover: none)').matches || !('IntersectionObserver' in window)) return; var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); setTimeout(play, 400) } }, { threshold: .9 }); io.observe(a) })();
})();
