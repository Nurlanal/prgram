/* nurlan.az — public interactions (no dependencies) */
(function () {
  'use strict';
  /* Interface translations: window.I18N maps English source strings to the current language. */
  function T(s, r) { var o = (window.I18N && window.I18N[s]) || s; if (r) Object.keys(r).forEach(function (k) { o = o.split(':' + k).join(r[k]); }); return o; }
  var APP = window.APP || { base: '', csrf: '' };
  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js');

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function url(path) { return APP.base + path; }
  function esc(s) { var d = doc.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
  function store(key, val) { try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; } }

  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
  }

  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json' }, opts.headers || {});
    if (opts.method === 'POST') opts.headers['X-CSRF-Token'] = APP.csrf;
    opts.credentials = 'same-origin';
    return fetch(url(path), opts).then(function (r) {
      return r.json().then(function (j) { if (!r.ok || j.ok === false) throw new Error(j.error || T('Request failed')); return j; });
    });
  }

  /* ---------- Overlays ---------- */
  var overlay = $('[data-overlay]');
  var openPanel = null;
  var lastFocus = null;

  function open(name) {
    close();
    lastFocus = doc.activeElement;
    if (name === 'drawer') {
      var d = $('#drawer');
      overlay.hidden = false;
      d.classList.add('open');
      d.setAttribute('aria-hidden', 'false');
      $$('[data-open="drawer"]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
      openPanel = d;
      setTimeout(function () { var f = d.querySelector('a,button'); if (f) f.focus(); }, 50);
    } else if (name === 'search') {
      var s = $('#search-panel');
      s.hidden = false;
      openPanel = s;
      doc.body.style.overflow = 'hidden';
      setTimeout(function () { $('input', s).focus(); }, 30);
    } else if (name === 'notifications') {
      var n = $('#notif-panel');
      n.hidden = false;
      openPanel = n;
      loadNotifications(true);
    }
  }

  function close() {
    if (!openPanel) return;
    if (openPanel.id === 'drawer') {
      openPanel.classList.remove('open');
      openPanel.setAttribute('aria-hidden', 'true');
      overlay.hidden = true;
      $$('[data-open="drawer"]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    } else {
      openPanel.hidden = true;
    }
    doc.body.style.overflow = '';
    openPanel = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  doc.addEventListener('click', function (e) {
    var t = e.target;
    var opener = t.closest('[data-open]');
    if (opener) { e.preventDefault(); var name = opener.getAttribute('data-open'); if (openPanel && openPanel.id === (name === 'notifications' ? 'notif-panel' : name === 'search' ? 'search-panel' : 'drawer')) { close(); } else { open(name); } return; }
    if (t.closest('[data-close]') || t === overlay) { close(); return; }
    if (openPanel && openPanel.id === 'notif-panel' && !t.closest('#notif-panel')) { close(); }
    if (openPanel && openPanel.id === 'search-panel' && t === openPanel) { close(); }
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (viewer.open) { viewer.close(); } else { closeMenus(); close(); } }
    if (e.key === '/' && !/input|textarea|select/i.test(doc.activeElement.tagName) && !openPanel) { e.preventDefault(); open('search'); }
  });

  /* ---------- Theme ---------- */
  function applyTheme(mode) {
    var t = mode === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode;
    root.setAttribute('data-theme', t);
    $$('[data-theme-set]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-theme-set') === mode); b.setAttribute('aria-checked', b.getAttribute('data-theme-set') === mode ? 'true' : 'false'); b.setAttribute('role', 'radio'); });
  }
  var themeMode = store('theme') || root.getAttribute('data-theme-default') || 'auto';
  $$('[data-theme-set]').forEach(function (b) {
    b.addEventListener('click', function () { var m = b.getAttribute('data-theme-set'); store('theme', m); applyTheme(m); });
  });
  applyTheme(themeMode);
  matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if ((store('theme') || root.getAttribute('data-theme-default')) === 'auto') applyTheme('auto'); });

  /* ---------- Pop menus ---------- */
  function closeMenus(except) {
    $$('.pop-menu').forEach(function (m) {
      if (m === except) return;
      m.hidden = true;
      var b = m.parentNode.querySelector('[data-menu]');
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  }
  doc.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-menu]');
    if (btn) {
      e.preventDefault();
      var menu = btn.parentNode.querySelector('.pop-menu');
      var willOpen = menu.hidden;
      closeMenus(menu);
      menu.hidden = !willOpen;
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      if (willOpen) { var f = menu.querySelector('a,button'); if (f) f.focus(); }
      return;
    }
    if (!e.target.closest('.pop-menu')) closeMenus();
  });

  /* ---------- Likes ---------- */
  doc.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-like]');
    if (!btn) return;
    e.preventDefault();
    var id = btn.getAttribute('data-like');
    if (btn.dataset.busy) return;
    btn.dataset.busy = '1';
    api('/api/like/' + id, { method: 'POST' }).then(function (j) {
      $$('[data-like="' + id + '"]').forEach(function (b) {
        b.classList.toggle('liked', j.liked);
        b.setAttribute('aria-pressed', j.liked ? 'true' : 'false');
        var span = b.querySelector('span');
        if (span) span.textContent = j.label;
        if (j.liked) { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
      });
      toast(j.liked ? T('Added to your likes') : T('Removed from likes'));
    }).catch(function (err) { toast(err.message); }).finally(function () { delete btn.dataset.busy; });
  });

  /* double-tap image to like (mobile) */
  var lastTap = 0;
  doc.addEventListener('touchend', function (e) {
    var media = e.target.closest('.card-link');
    if (!media) return;
    var now = Date.now();
    if (now - lastTap < 300) {
      e.preventDefault();
      var card = media.closest('.card');
      var b = card && card.querySelector('.like-btn:not(.liked)');
      if (b) b.click();
    }
    lastTap = now;
  }, { passive: false });

  /* ---------- Share / copy ---------- */
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (res, rej) {
      var ta = doc.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      doc.body.appendChild(ta); ta.select();
      try { doc.execCommand('copy') ? res() : rej(); } catch (err) { rej(err); }
      doc.body.removeChild(ta);
    });
  }
  doc.addEventListener('click', function (e) {
    var s = e.target.closest('[data-share]');
    if (s) {
      e.preventDefault(); closeMenus();
      var data = { title: s.getAttribute('data-title') || doc.title, url: s.getAttribute('data-url') || location.href };
      if (navigator.share) { navigator.share(data).catch(function () {}); }
      else { copy(data.url).then(function () { toast(T('Link copied to clipboard')); }, function () { toast(data.url); }); }
      return;
    }
    var c = e.target.closest('[data-copy]');
    if (c) {
      e.preventDefault(); closeMenus();
      copy(c.getAttribute('data-copy')).then(function () { toast(T('Link copied to clipboard')); }, function () { toast(T('Copy failed')); });
    }
  });

  /* ---------- Load more ---------- */
  doc.addEventListener('click', function (e) {
    var a = e.target.closest('[data-load-more]');
    if (!a) return;
    e.preventDefault();
    var target = $(a.getAttribute('data-target'));
    if (!target || a.classList.contains('loading')) return;
    a.classList.add('loading');
    a.textContent = T('Loading…');
    var q = a.getAttribute('data-query');
    fetch(url('/api/feed?' + q + (q ? '&' : '') + 'page=' + a.getAttribute('data-next')), { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var tmp = doc.createElement('div');
        tmp.innerHTML = j.html;
        while (tmp.firstElementChild) { target.appendChild(tmp.firstElementChild); }
        observeVideos();
        if (j.next) { a.setAttribute('data-next', j.next); a.textContent = T('Load more'); a.classList.remove('loading'); }
        else { a.parentNode.removeChild(a); }
      })
      .catch(function () { a.textContent = T('Try again'); a.classList.remove('loading'); });
  });

  /* ---------- Autoplay feed videos when visible ---------- */
  var vio = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var v = en.target;
      var card = v.closest('.card');
      if (en.isIntersecting && en.intersectionRatio > .6) {
        if (v.preload !== 'auto') v.preload = 'auto';
        var p = v.play(); if (p && p.catch) p.catch(function () {});
        if (card) card.classList.add('playing');
      } else {
        v.pause();
        if (card) card.classList.remove('playing');
      }
    });
  }, { threshold: [0, .6, 1] }) : null;
  function observeVideos() {
    if (!vio || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    $$('.card-vid:not([data-obs])').forEach(function (v) { v.setAttribute('data-obs', '1'); vio.observe(v); });
  }
  observeVideos();

  /* ---------- Hide bottom nav on scroll down ---------- */
  var nav = $('.bottom-nav');
  var lastY = window.scrollY;
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking || !nav) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY;
      nav.classList.toggle('hide', y > lastY + 6 && y > 200);
      if (y < lastY - 6) nav.classList.remove('hide');
      lastY = y; ticking = false;
    });
  }, { passive: true });

  /* ---------- Flash ---------- */
  doc.addEventListener('click', function (e) {
    var x = e.target.closest('.flash-x');
    if (x) x.parentNode.remove();
  });

  /* ---------- Live search ---------- */
  var sInput = $('#search-panel input');
  var sResults = $('#search-panel .search-results');
  var sTimer, sReq = 0;
  if (sInput) {
    sInput.addEventListener('input', function () {
      clearTimeout(sTimer);
      var q = sInput.value.trim();
      if (q.length < 2) { sResults.innerHTML = q.length ? '' : ''; return; }
      sTimer = setTimeout(function () {
        var id = ++sReq;
        sResults.innerHTML = '<p class="muted center pad">' + T('Searching…') + '</p>';
        api('/api/search?q=' + encodeURIComponent(q)).then(function (j) {
          if (id !== sReq) return;
          var h = '';
          if (j.results.length) {
            h += '<div class="sr-group">' + T('Posts') + '</div>';
            j.results.forEach(function (r) {
              h += '<a class="sr-item" href="' + esc(r.url) + '">' + (r.image ? '<img src="' + esc(r.image) + '" alt="" loading="lazy">' : '<span class="sr-ph"></span>') +
                '<span><strong>' + esc(r.title) + '</strong><small>' + esc((r.category ? r.category + ' · ' : '') + r.date) + '</small><small>' + esc(r.excerpt) + '</small></span></a>';
            });
          }
          if (j.categories && j.categories.length) {
            h += '<div class="sr-group">' + T('Categories') + '</div><div class="chips" style="padding:0 10px">';
            j.categories.forEach(function (c) { h += '<a class="chip" href="' + esc(c.url) + '">' + esc(c.name) + '</a>'; });
            h += '</div>';
          }
          if (j.tags && j.tags.length) {
            h += '<div class="sr-group">' + T('Tags') + '</div><div class="chips" style="padding:0 10px">';
            j.tags.forEach(function (t) { h += '<a class="chip" href="' + esc(t.url) + '">#' + esc(t.name) + '</a>'; });
            h += '</div>';
          }
          if (!h) h = '<p class="muted center pad">' + T('No results for “:q”.', { q: esc(q) }) + '</p>';
          else h += '<a class="sr-all" href="' + esc(j.all) + '">' + T('See all results →') + '</a>';
          sResults.innerHTML = h;
        }).catch(function () { sResults.innerHTML = '<p class="muted center pad">' + T('Search failed. Press Enter to search.') + '</p>'; });
      }, 220);
    });
    sInput.addEventListener('keydown', function (e) {
      var items = $$('.sr-item', sResults);
      if (!items.length || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
      e.preventDefault();
      var i = items.indexOf($('.sr-item.active', sResults));
      if (i > -1) items[i].classList.remove('active');
      i = e.key === 'ArrowDown' ? Math.min(items.length - 1, i + 1) : Math.max(0, i - 1);
      items[i].classList.add('active');
      items[i].focus();
    });
  }

  /* ---------- Notifications ---------- */
  var notifData = null;
  function seenAt() { return parseInt(store('notif_seen') || '0', 10); }
  function renderNotifications() {
    var list = $('#notif-panel .notif-list');
    if (!notifData || !notifData.length) { list.innerHTML = '<p class="muted center pad">' + T('No notifications yet.') + '</p>'; return; }
    var seen = seenAt();
    list.innerHTML = notifData.map(function (n) {
      return '<a class="notif-item ' + n.type + (n.time > seen ? ' unread' : '') + '" href="' + esc(n.url) + '"' + (n.story ? ' data-open-story="' + n.story + '"' : '') + '>' +
        (n.image ? '<img src="' + esc(n.image) + '" alt="" loading="lazy">' : '<span class="ni-ph"></span>') +
        '<span><strong>' + esc(n.title) + '</strong><small>' + esc(n.text) + ' · ' + esc(n.ago) + '</small></span></a>';
    }).join('');
  }
  function updateDot() {
    var dot = $('.notif-dot');
    if (!dot || !notifData) return;
    var seen = seenAt();
    dot.hidden = !notifData.some(function (n) { return n.time > seen; });
  }
  function loadNotifications(render) {
    if (notifData) { if (render) renderNotifications(); return; }
    api('/api/notifications').then(function (j) {
      notifData = j.items;
      if (!store('notif_seen')) {
        // First visit: consider everything older than a day as read.
        store('notif_seen', String(Math.floor(Date.now() / 1000) - 86400));
      }
      updateDot();
      if (render) renderNotifications();
    }).catch(function () { if (render) $('#notif-panel .notif-list').innerHTML = '<p class="muted center pad">' + T('Could not load notifications.') + '</p>'; });
  }
  var markBtn = $('[data-mark-read]');
  if (markBtn) markBtn.addEventListener('click', function () {
    store('notif_seen', String(Math.floor(Date.now() / 1000)));
    renderNotifications(); updateDot();
  });
  doc.addEventListener('click', function (e) {
    var item = e.target.closest('.notif-item');
    if (!item) return;
    if (item.hasAttribute('data-open-story') && $('#stories-data')) {
      e.preventDefault(); close();
      viewer.openById(parseInt(item.getAttribute('data-open-story'), 10));
    }
  });
  if ('requestIdleCallback' in window) requestIdleCallback(function () { loadNotifications(false); }); else setTimeout(function () { loadNotifications(false); }, 1500);

  /* ---------- Comments reply ---------- */
  doc.addEventListener('click', function (e) {
    var r = e.target.closest('[data-reply]');
    var form = $('.comment-form');
    if (r && form) {
      $('[data-reply-parent]', form).value = r.getAttribute('data-reply');
      var rt = $('.reply-to', form);
      rt.hidden = false; $('strong', rt).textContent = r.getAttribute('data-reply-name');
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(function () { $('textarea', form).focus(); }, 300);
    }
    if (e.target.closest('[data-cancel-reply]') && form) {
      $('[data-reply-parent]', form).value = '';
      $('.reply-to', form).hidden = true;
    }
  });
  $$('form').forEach(function (f) {
    f.addEventListener('submit', function () { var b = f.querySelector('button[type=submit]'); if (b) setTimeout(function () { b.disabled = true; }, 0); });
  });

  /* ---------- Stories viewer ---------- */
  var viewer = (function () {
    var el = $('#story-viewer');
    var dataEl = $('#stories-data');
    var stories = [];
    try { stories = dataEl ? JSON.parse(dataEl.textContent) : []; } catch (e) { stories = []; }
    var api_ = { open: false, openById: function () {}, close: function () {} };
    if (!el || !stories.length) return api_;

    var progress = $('.sv-progress', el), media = $('.sv-media', el), title = $('.sv-title', el), time = $('.sv-time', el);
    var link = $('.sv-link', el), pauseBtn = $('.sv-pause', el), soundBtn = $('.sv-sound', el);
    var idx = 0, timer = null, start = 0, elapsed = 0, duration = 6000, paused = false, raf = null, muted = true, current = null;
    var seen = JSON.parse(store('stories_seen') || '[]');

    function markSeen(id) {
      if (seen.indexOf(id) === -1) { seen.push(id); store('stories_seen', JSON.stringify(seen.slice(-300))); }
      var b = $('.story[data-story-id="' + id + '"]'); if (b) b.classList.add('seen');
      api('/api/story/' + id + '/view', { method: 'POST' }).catch(function () {});
    }
    stories.forEach(function (s) { if (seen.indexOf(s.id) > -1) { var b = $('.story[data-story-id="' + s.id + '"]'); if (b) b.classList.add('seen'); } });

    progress.innerHTML = stories.map(function () { return '<span><i></i></span>'; }).join('');
    var bars = $$('span', progress);

    function tick() {
      if (!api_.open) return;
      var now = performance.now();
      var p = paused ? elapsed : elapsed + (now - start);
      if (current && current.tagName === 'VIDEO' && current.duration) {
        p = current.currentTime * 1000; duration = current.duration * 1000;
      }
      var pct = Math.min(100, (p / duration) * 100);
      bars[idx].firstChild.style.width = pct + '%';
      if (pct >= 100 && !paused) { next(); return; }
      raf = requestAnimationFrame(tick);
    }

    function show(i) {
      cancelAnimationFrame(raf);
      if (current && current.tagName === 'VIDEO') current.pause();
      idx = i;
      var s = stories[i];
      bars.forEach(function (b, k) { b.classList.toggle('done', k < i); b.firstChild.style.width = k < i ? '100%' : '0'; });
      title.textContent = s.title; time.textContent = s.created;
      media.innerHTML = '';
      paused = false; elapsed = 0; duration = s.duration * 1000;
      pauseBtn.innerHTML = '<svg class="icon"><use href="#i-pause"></use></svg>';
      if (s.type === 'video') {
        var v = doc.createElement('video');
        v.src = s.src; v.playsInline = true; v.muted = muted; v.autoplay = true; v.preload = 'auto';
        v.setAttribute('playsinline', '');
        v.addEventListener('ended', next);
        media.appendChild(v); current = v;
        soundBtn.hidden = false;
        soundBtn.innerHTML = '<svg class="icon"><use href="#i-' + (muted ? 'mute' : 'volume') + '"></use></svg>';
        var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      } else {
        var img = doc.createElement('img');
        img.src = s.src; img.alt = s.title;
        media.appendChild(img); current = img;
        soundBtn.hidden = true;
      }
      if (s.link) { link.hidden = false; link.href = s.link; $('span', link).textContent = s.link_label; link.target = /^https?:/i.test(s.link) && s.link.indexOf(location.host) === -1 ? '_blank' : '_self'; }
      else link.hidden = true;
      markSeen(s.id);
      // Preload next image
      var n = stories[i + 1]; if (n && n.type === 'image') { var pre = new Image(); pre.src = n.src; }
      start = performance.now();
      raf = requestAnimationFrame(tick);
      history.replaceState(null, '', '#story-' + s.id);
    }
    function next() { if (idx < stories.length - 1) show(idx + 1); else api_.close(); }
    function prev() { if (idx > 0) show(idx - 1); else show(0); }
    function togglePause(force) {
      paused = typeof force === 'boolean' ? force : !paused;
      if (paused) { elapsed += performance.now() - start; if (current && current.tagName === 'VIDEO') current.pause(); }
      else { start = performance.now(); if (current && current.tagName === 'VIDEO') current.play(); }
      pauseBtn.innerHTML = '<svg class="icon"><use href="#i-' + (paused ? 'play' : 'pause') + '"></use></svg>';
      pauseBtn.setAttribute('aria-label', paused ? T('Play') : T('Pause'));
    }

    api_.openAt = function (i) {
      lastFocus = doc.activeElement;
      el.hidden = false; api_.open = true; doc.body.style.overflow = 'hidden';
      show(i);
      $('.sv-close', el).focus();
    };
    api_.openById = function (id) {
      for (var i = 0; i < stories.length; i++) if (stories[i].id === id) return api_.openAt(i);
      api_.openAt(0);
    };
    api_.close = function () {
      api_.open = false; cancelAnimationFrame(raf);
      if (current && current.tagName === 'VIDEO') current.pause();
      media.innerHTML = ''; el.hidden = true; doc.body.style.overflow = '';
      history.replaceState(null, '', location.pathname + location.search);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };

    $$('[data-story-index]').forEach(function (b) {
      b.addEventListener('click', function () { api_.openAt(parseInt(b.getAttribute('data-story-index'), 10)); });
    });
    $('.sv-next', el).addEventListener('click', next);
    $('.sv-prev', el).addEventListener('click', prev);
    $('.sv-close', el).addEventListener('click', api_.close);
    pauseBtn.addEventListener('click', function () { togglePause(); });
    soundBtn.addEventListener('click', function () {
      muted = !muted;
      if (current && current.tagName === 'VIDEO') current.muted = muted;
      soundBtn.innerHTML = '<svg class="icon"><use href="#i-' + (muted ? 'mute' : 'volume') + '"></use></svg>';
    });
    // Hold to pause (touch & mouse)
    var holdTimer;
    media.addEventListener('pointerdown', function () { holdTimer = setTimeout(function () { togglePause(true); media.dataset.held = '1'; }, 180); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      media.addEventListener(ev, function () { clearTimeout(holdTimer); if (media.dataset.held) { delete media.dataset.held; togglePause(false); } });
    });
    // Swipe down to close, left/right to navigate
    var sx = 0, sy = 0;
    el.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (dy > 90 && Math.abs(dx) < 60) api_.close();
      else if (Math.abs(dx) > 60 && Math.abs(dy) < 60) { dx < 0 ? next() : prev(); }
    }, { passive: true });
    doc.addEventListener('keydown', function (e) {
      if (!api_.open) return;
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === ' ') { e.preventDefault(); togglePause(); }
    });
    doc.addEventListener('visibilitychange', function () { if (api_.open && doc.hidden) togglePause(true); });

    var m = location.hash.match(/^#story-(\d+)$/);
    if (m) setTimeout(function () { api_.openById(parseInt(m[1], 10)); }, 50);
    return api_;
  })();
})();
