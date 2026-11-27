/* theresonly12notes.com loader.
   Squarespace's Code Injection › Header loads this file on every page. It adds the site header and footer,
   and fills each page's Code Block (<div data-t12></div>) with that page's HTML from pages/.
   Everything comes from the newest commit on main, so pushing to main updates the site. */
(function () {
  if (window.__t12) return; window.__t12 = true;

  var REPO = 'gogeterik/t12-site';
  var CDN = 'https://cdn.jsdelivr.net/gh/' + REPO + '@';

  // Squarespace address → file in pages/ (without .html)
  var ROUTES = {
    '/': 'home', '/support': 'support', '/privacy': 'privacy', '/legal': 'legal', '/manual': 'manual',
    '/manual-z1k': 'manual-z1k', '/manual-z12': 'manual-z12', '/manual-zrunner': 'manual-zrunner',
    '/manual-zpitch': 'manual-zpitch', '/manual-z440': 'manual-z440'
  };
  // Addresses the apps (or people) use that aren't pages: send them to the real page.
  var REDIRECTS = {
    '/manuals': '/manual', '/manual/z1k': '/manual-z1k', '/manuals/z1k': '/manual-z1k',
    '/manual/z12': '/manual-z12', '/manuals/z12': '/manual-z12',
    '/manual/zrunner': '/manual-zrunner', '/manuals/zrunner': '/manual-zrunner',
    '/manual/zrun': '/manual-zrunner', '/manuals/zrun': '/manual-zrunner',
    '/manual/zpitch': '/manual-zpitch', '/manuals/zpitch': '/manual-zpitch',
    '/manual/z440': '/manual-z440', '/manuals/z440': '/manual-z440'
  };

  var path = (location.pathname.replace(/\/+$/, '') || '/').toLowerCase();
  if (REDIRECTS[path]) { location.replace(REDIRECTS[path] + location.search + location.hash); return; }

  function timeout(ms) { return new Promise(function (_, no) { setTimeout(function () { no(new Error('timeout')); }, ms); }); }

  // The newest commit on main, so a push shows up right away (remembered for 2 minutes per visitor).
  function base() {
    var KEY = 't12-sha', now = Date.now();
    try { var c = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (c && now - c.t < 120000) return Promise.resolve(CDN + c.sha + '/'); } catch (e) {}
    return Promise.race([
      fetch('https://api.github.com/repos/' + REPO + '/commits/main', { headers: { Accept: 'application/vnd.github.sha' } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (sha) {
          sha = sha.trim(); if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('sha');
          try { sessionStorage.setItem(KEY, JSON.stringify({ sha: sha, t: now })); } catch (e) {}
          return CDN + sha + '/';
        }),
      timeout(2500)
    ]).catch(function () { return CDN + 'main/'; });
  }

  function get(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.text(); });
  }

  // Put HTML into an element and run its scripts in order (innerHTML alone doesn't run them).
  function mount(el, html) {
    el.innerHTML = html;
    var scripts = Array.prototype.slice.call(el.querySelectorAll('script'));
    return scripts.reduce(function (p, old) {
      return p.then(function () {
        return new Promise(function (done) {
          var s = document.createElement('script');
          for (var i = 0; i < old.attributes.length; i++) s.setAttribute(old.attributes[i].name, old.attributes[i].value);
          if (old.src) { s.onload = s.onerror = done; } else { s.text = old.textContent; }
          old.parentNode.replaceChild(s, old);
          if (!old.src) done();
        });
      });
    }, Promise.resolve());
  }

  function ready() { return new Promise(function (go) { if (document.readyState !== 'loading') go(); else document.addEventListener('DOMContentLoaded', go); }); }

  // Tap a screenshot to see it larger. ‹ › (or swipe, or the arrow keys) step through the others in the same strip or topic.
  function lightbox() {
    var css = document.createElement('style');
    css.textContent =
      '.t12 img[data-shot]{cursor:zoom-in}' +
      '.t12-lb{position:fixed;inset:0;z-index:100000;background:rgba(12,10,8,.97);display:flex;align-items:center;justify-content:center;' +
      'padding:max(52px,env(safe-area-inset-top)) 12px max(24px,env(safe-area-inset-bottom))}' +
      '.t12-lb img{max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;box-shadow:0 20px 60px rgba(0,0,0,.6)}' +
      '.t12-lb button{position:absolute;width:48px;height:48px;border:0;border-radius:50%;background:rgba(232,226,211,.16);color:#fff8ea;' +
      'font:700 26px/48px system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center}' +
      '.t12-lb button:focus-visible{outline:2px solid #e0ab4a;outline-offset:2px}' +
      '.t12-lb .x{top:max(10px,env(safe-area-inset-top));right:12px}' +
      '.t12-lb .pv{left:10px;top:50%;margin-top:-24px}.t12-lb .nx{right:10px;top:50%;margin-top:-24px}' +
      '.t12-lb .ct{position:absolute;top:max(22px,calc(env(safe-area-inset-top) + 12px));left:16px;color:rgba(232,226,211,.8);font:600 13px ui-monospace,Menlo,monospace}';
    document.head.appendChild(css);
    var box, list, at, back, x0;
    function show() {
      var im = list[at]; box.querySelector('img').src = im.currentSrc || im.src; box.querySelector('img').alt = im.alt;
      box.querySelector('.ct').textContent = list.length > 1 ? (at + 1) + ' / ' + list.length : '';
    }
    function step(d) { if (list.length > 1) { at = (at + d + list.length) % list.length; show(); } }
    function close() { if (!box) return; box.remove(); box = null; document.documentElement.style.overflow = ''; document.removeEventListener('keydown', key); if (back) back.focus(); }
    function key(e) { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); }
    document.addEventListener('click', function (e) {
      var im = e.target.closest && e.target.closest('.t12 img[data-shot]'); if (!im || !im.src) return;
      e.preventDefault(); back = im;
      var g = im.closest('.shots, .topic, section, article') || document;
      list = Array.prototype.filter.call(g.querySelectorAll('img[data-shot]'), function (i) { return i.src; }); at = list.indexOf(im);
      box = document.createElement('div'); box.className = 't12-lb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Enlarged picture');
      box.innerHTML = '<span class="ct"></span><img alt="">' + (list.length > 1 ? '<button class="pv" type="button" aria-label="Previous picture">‹</button><button class="nx" type="button" aria-label="Next picture">›</button>' : '') +
        '<button class="x" type="button" aria-label="Close">×</button>';
      box.addEventListener('click', function (ev) {
        var b = ev.target.closest('button'); if (b) { ev.stopPropagation(); if (b.className === 'x') close(); else step(b.className === 'nx' ? 1 : -1); return; }
        if (ev.target.tagName !== 'IMG') close();
      });
      box.addEventListener('touchstart', function (ev) { x0 = ev.touches[0].clientX; }, { passive: true });
      box.addEventListener('touchend', function (ev) { var dx = ev.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); });
      document.body.appendChild(box); document.documentElement.style.overflow = 'hidden'; document.addEventListener('keydown', key);
      show(); box.querySelector('.x').focus();
    });
  }

  var page = ROUTES[path];
  Promise.all([base(), ready()]).then(function (r) {
    var B = r[0]; window.T12_BASE = B;
    var files = [get(B + 'parts/header.html'), page ? get(B + 'pages/' + page + '.html') : null, get(B + 'parts/footer.html')];
    return Promise.all(files.map(function (f) { return f && f.catch(function () { return null; }); })).then(function (h) {
      var holder = function () { var d = document.createElement('div'); d.className = 't12-part'; document.body.appendChild(d); return d; };
      var chain = Promise.resolve();
      if (h[0]) chain = chain.then(function () { return mount(holder(), h[0]); });
      if (page) chain = chain.then(function () {
        var spots = document.querySelectorAll('[data-t12]');
        return Array.prototype.reduce.call(spots, function (p, el) {
          return p.then(function () {
            if (h[1]) return mount(el, h[1]);
            el.innerHTML = '<p style="padding:40px 16px;text-align:center;font-family:system-ui,sans-serif">This page didn’t load. Please refresh, or email <a href="mailto:hellocleveland@theresonly12notes.com">hellocleveland@theresonly12notes.com</a>.</p>';
          });
        }, Promise.resolve());
      });
      if (h[2]) chain = chain.then(function () { return mount(holder(), h[2]); });
      return chain;
    });
  }).then(function () { lightbox(); document.documentElement.classList.add('t12-ready'); if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); } });
})();
