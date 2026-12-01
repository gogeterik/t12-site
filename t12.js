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
    '/manual-zpitch': 'manual-zpitch', '/manual-z440': 'manual-z440', '/manual-z120': 'manual-z120'
  };
  // Addresses the apps (or people) use that aren't pages: send them to the real page.
  var REDIRECTS = {
    '/manuals': '/manual', '/manual/z1k': '/manual-z1k', '/manuals/z1k': '/manual-z1k',
    '/manual/z12': '/manual-z12', '/manuals/z12': '/manual-z12',
    '/manual/zrunner': '/manual-zrunner', '/manuals/zrunner': '/manual-zrunner',
    '/manual/zrun': '/manual-zrunner', '/manuals/zrun': '/manual-zrunner',
    '/manual/zpitch': '/manual-zpitch', '/manuals/zpitch': '/manual-zpitch',
    '/manual/z440': '/manual-z440', '/manuals/z440': '/manual-z440',
    '/manual/z120': '/manual-z120', '/manuals/z120': '/manual-z120'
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

  // A page not in ROUTES uses the file named after its address (/manual-z120 → pages/manual-z120.html),
  // so a new page works even while jsDelivr still serves an older copy of this file.
  var page = ROUTES[path] || (/^\/[a-z0-9-]+$/.test(path) ? path.slice(1) : null);
  Promise.all([base(), ready()]).then(function (r) {
    var B = r[0]; window.T12_BASE = B;
    if (!ROUTES[path] && !document.querySelector('[data-t12]')) page = null;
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
  }).then(function () { document.documentElement.classList.add('t12-ready'); if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); } });
})();
