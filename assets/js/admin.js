/* nurlan.az — admin panel interactions (no dependencies) */
(function () {
  'use strict';
  /* Interface translations: window.I18N maps English source strings to the current language. */
  function T(s, r) { var o = (window.I18N && window.I18N[s]) || s; if (r) Object.keys(r).forEach(function (k) { o = o.split(':' + k).join(r[k]); }); return o; }
  var A = window.ADMIN || { base: '', csrf: '' };
  var doc = document;
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function url(p) { return A.base + p; }
  function esc(s) { var d = doc.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }

  var toastT;
  function toast(msg, err) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.className = 'toast' + (err ? ' err' : ''); t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2600);
  }
  window.adminToast = toast;

  function getJSON(path) {
    return fetch(url(path), { credentials: 'same-origin', headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
      .then(function (r) { return r.json(); });
  }
  function postForm(path, fd) {
    fd.append('_csrf', A.csrf);
    return fetch(url(path), { method: 'POST', body: fd, credentials: 'same-origin', headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
      .then(function (r) { return r.json().then(function (j) { if (!j.ok) throw new Error(j.error || T('Request failed')); return j; }); });
  }

  /** Uploads a file with progress. Resolves with media item. */
  function upload(file, onProgress, only) {
    return new Promise(function (resolve, reject) {
      if (A.maxUpload && file.size > A.maxUpload) { reject(new Error(T(':name: larger than the server upload limit.', { name: file.name }))); return; }
      var fd = new FormData();
      fd.append('file', file); fd.append('_csrf', A.csrf);
      if (only) fd.append('only', only);
      var xhr = new XMLHttpRequest();
      xhr.open('POST', url('/admin/media/upload'));
      xhr.setRequestHeader('Accept', 'application/json');
      xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
      xhr.upload.onprogress = function (e) { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
      xhr.onload = function () {
        var j; try { j = JSON.parse(xhr.responseText); } catch (e) { j = { ok: false, error: T('Upload failed (:status). The file may be too large for the server.', { status: xhr.status }) }; }
        if (j.ok) resolve(j.item); else reject(new Error(j.error || T('Upload failed')));
      };
      xhr.onerror = function () { reject(new Error(T('Network error during upload'))); };
      xhr.send(fd);
    });
  }
  window.adminUpload = upload;

  /* ---------- Sidebar ---------- */
  doc.addEventListener('click', function (e) {
    if (e.target.closest('[data-sb-toggle]')) doc.body.classList.toggle('sb-open');
    if (e.target.closest('[data-sb-close]')) doc.body.classList.remove('sb-open');
    var x = e.target.closest('.alert-x'); if (x) x.parentNode.remove();
  });

  /* ---------- Confirm dialogs ---------- */
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-confirm]');
    if (b && !confirm(b.getAttribute('data-confirm'))) { e.preventDefault(); e.stopPropagation(); return; }
    var bb = e.target.closest('[data-confirm-bulk]');
    if (bb) {
      var form = bb.form;
      var action = form && form.querySelector('[name=bulk_action]');
      var count = $$('input[name="ids[]"]:checked').filter(function (i) { return i.form === form; }).length;
      if (!count) { e.preventDefault(); toast(T('Select at least one item.'), true); return; }
      if (action && action.value === 'delete' && !confirm(T('Delete :n selected item(s) permanently?', { n: count }))) e.preventDefault();
    }
  }, true);

  /* ---------- Select all ---------- */
  doc.addEventListener('change', function (e) {
    if (!e.target.matches('[data-check-all]')) return;
    var form = e.target.form;
    $$('input[name="ids[]"]').forEach(function (c) { if (!form || c.form === form) c.checked = e.target.checked; });
  });

  /* ---------- Slugs ---------- */
  var map = { 'ə': 'e', 'Ə': 'e', 'ı': 'i', 'İ': 'i', 'ğ': 'g', 'Ğ': 'g', 'ş': 's', 'Ş': 's', 'ç': 'c', 'Ç': 'c', 'ö': 'o', 'Ö': 'o', 'ü': 'u', 'Ü': 'u' };
  function slugify(s) {
    s = s.replace(/[əƏıİğĞşŞçÇöÖüÜ]/g, function (c) { return map[c]; });
    if (s.normalize) s = s.normalize('NFKD').replace(/[̀-ͯ]/g, '');
    return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 180);
  }
  $$('[data-slug-source]').forEach(function (src) {
    var form = src.form || doc;
    var target = $('[data-slug-target]', form);
    if (!target) return;
    var manual = target.value !== '';
    target.addEventListener('input', function () { manual = target.value !== ''; updateSerp(); });
    src.addEventListener('input', function () { if (!manual) { target.placeholder = slugify(src.value) || 'auto'; } updateSerp(); });
    target.addEventListener('blur', function () { if (target.value) target.value = slugify(target.value); });
  });

  /* ---------- Counters & SERP preview ---------- */
  $$('[data-counter]').forEach(function (el) {
    var max = parseInt(el.getAttribute('data-counter'), 10);
    var c = doc.createElement('span'); c.className = 'counter';
    var label = el.closest('label') || el.parentNode;
    label.insertBefore(c, label.firstChild);
    function upd() { c.textContent = el.value.length + ' / ' + max; c.classList.toggle('over', el.value.length > max); }
    el.addEventListener('input', upd); upd();
  });
  function updateSerp() {
    var serp = $('[data-serp]'); if (!serp) return;
    var f = serp.closest('form');
    var title = ($('[name=seo_title]', f).value || $('[name=title]', f).value || T('Post title'));
    var desc = ($('[name=seo_description]', f).value || $('[name=excerpt]', f).value || T('Meta description…'));
    var slugEl = $('[name=slug]', f);
    $('[data-serp-title]', serp).textContent = title;
    $('[data-serp-desc]', serp).textContent = desc.slice(0, 170);
    $('[data-serp-slug]', serp).textContent = slugEl.value || slugEl.placeholder || '';
  }
  ['seo_title', 'seo_description', 'excerpt'].forEach(function (n) { var el = $('[name=' + n + ']'); if (el) el.addEventListener('input', updateSerp); });

  /* ---------- Post form specifics ---------- */
  $$('[data-format]').forEach(function (r) {
    r.addEventListener('change', function () { var v = $('[data-video-fields]'); if (v) v.hidden = r.value !== 'video' || !r.checked; });
  });
  var pubBtn = $('[data-publish-btn]');
  var pubDate = $('[name=published_at]');
  var statusSel = $('[data-status]');
  function updPublish() {
    if (!pubBtn) return;
    var future = pubDate && pubDate.value && new Date(pubDate.value) > new Date();
    pubBtn.textContent = future ? T('Schedule') : (statusSel && statusSel.getAttribute('data-initial') === 'published' ? T('Update') : T('Publish'));
  }
  if (statusSel) statusSel.setAttribute('data-initial', statusSel.value);
  if (pubDate) pubDate.addEventListener('input', updPublish);
  updPublish();

  /* ---------- Tags input ---------- */
  $$('[data-tag-input]').forEach(function (box) {
    var chips = $('[data-tag-chips]', box), entry = $('[data-tag-entry]', box), hidden = $('[data-tag-value]', box), list = $('datalist', box);
    var tags = hidden.value.split(',').map(function (t) { return t.trim(); }).filter(Boolean);
    function render() {
      chips.innerHTML = tags.map(function (t, i) { return '<span class="tag-chip">' + esc(t) + '<button type="button" data-i="' + i + '" aria-label="' + T('Remove') + ' ' + esc(t) + '">×</button></span>'; }).join('');
      hidden.value = tags.join(', ');
    }
    function add(v) {
      v.split(',').forEach(function (t) {
        t = t.trim().slice(0, 60);
        if (t && tags.map(function (x) { return x.toLowerCase(); }).indexOf(t.toLowerCase()) === -1) tags.push(t);
      });
      render();
    }
    chips.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { tags.splice(+b.getAttribute('data-i'), 1); render(); } });
    entry.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(entry.value); entry.value = ''; }
      if (e.key === 'Backspace' && !entry.value && tags.length) { tags.pop(); render(); }
    });
    entry.addEventListener('change', function () { if (entry.value && list.querySelector('option[value="' + CSS.escape(entry.value) + '"]')) { add(entry.value); entry.value = ''; } });
    entry.addEventListener('blur', function () { if (entry.value) { add(entry.value); entry.value = ''; } });
    var t;
    entry.addEventListener('input', function () {
      clearTimeout(t);
      var q = entry.value.trim(); if (q.length < 1) return;
      t = setTimeout(function () {
        getJSON('/admin/tags/json?q=' + encodeURIComponent(q)).then(function (j) {
          list.innerHTML = (j.tags || []).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('');
        });
      }, 200);
    });
    var form = box.closest('form');
    if (form) form.addEventListener('submit', function () { if (entry.value) { add(entry.value); entry.value = ''; } });
    render();
  });

  /* ---------- Unsaved changes guard ---------- */
  $$('[data-unsaved-guard]').forEach(function (form) {
    var dirty = false, touched = false;
    // Programmatic events fired while the page initialises must not count as edits.
    var mark = function (e) { if (e.isTrusted || touched) dirty = true; };
    form.addEventListener('pointerdown', function () { touched = true; });
    form.addEventListener('keydown', function () { touched = true; });
    form.addEventListener('input', mark);
    form.addEventListener('change', mark);
    form.addEventListener('submit', function (e) { if (!(e.submitter && e.submitter.hasAttribute('data-no-guard'))) dirty = false; });
    window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  });

  /* ---------- Generic modal helpers ---------- */
  function openModal(m) { m.hidden = false; doc.body.style.overflow = 'hidden'; }
  function closeModal(m) { m.hidden = true; doc.body.style.overflow = ''; }
  doc.addEventListener('click', function (e) {
    var c = e.target.closest('[data-modal-close]');
    if (c) closeModal(c.closest('.modal'));
    if (e.target.classList && e.target.classList.contains('modal')) closeModal(e.target);
  });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') $$('.modal:not([hidden])').forEach(closeModal); });

  /* ---------- Media picker ---------- */
  var picker = (function () {
    var m = $('#media-modal');
    if (!m) return { open: function () {} };
    var grid = $('[data-mm-grid]', m), search = $('[data-mm-search]', m), typeSel = $('[data-mm-type]', m), more = $('[data-mm-more]', m);
    var insertBtn = $('[data-mm-insert]', m), selLabel = $('[data-mm-selected]', m), fileInput = $('[data-mm-file]', m), prog = $('.mm-progress', m);
    var opts = {}, items = {}, selected = [], page = 1, timer;

    function tile(it) {
      items[it.id] = it;
      var inner = it.type === 'image' ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy">' : '<video src="' + esc(it.url) + '#t=0.5" muted preload="metadata"></video><span class="mi-badge"><svg class="icon"><use href="#i-film"></use></svg></span>';
      return '<button type="button" class="media-item" data-id="' + it.id + '" title="' + esc(it.name) + '">' + inner + '<span class="mi-name">' + esc(it.name) + '</span></button>';
    }
    function load(reset) {
      if (reset) { page = 1; grid.innerHTML = '<p class="muted">' + T('Loading…') + '</p>'; }
      var q = '/admin/media/json?page=' + page + '&q=' + encodeURIComponent(search.value) + '&type=' + encodeURIComponent(typeSel.value);
      getJSON(q).then(function (j) {
        if (reset) grid.innerHTML = '';
        grid.insertAdjacentHTML('beforeend', j.items.map(tile).join(''));
        if (!j.items.length && reset) grid.innerHTML = '<p class="muted">' + T('No files yet. Upload something!') + '</p>';
        more.hidden = !j.next; if (j.next) page = j.next;
        refreshSel();
      });
    }
    function refreshSel() {
      $$('.media-item', grid).forEach(function (b) { b.classList.toggle('selected', selected.indexOf(+b.getAttribute('data-id')) > -1); });
      insertBtn.disabled = !selected.length;
      selLabel.textContent = selected.length ? T(':n selected', { n: selected.length }) : T('No file selected');
    }
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.media-item'); if (!b) return;
      var id = +b.getAttribute('data-id');
      var it = items[id];
      if (opts.type && it.type !== opts.type) { toast(opts.type === 'image' ? T('Please choose an image.') : T('Please choose a video.'), true); return; }
      var i = selected.indexOf(id);
      if (i > -1) selected.splice(i, 1);
      else if (opts.multiple) selected.push(id);
      else selected = [id];
      refreshSel();
    });
    grid.addEventListener('dblclick', function (e) { if (e.target.closest('.media-item') && !opts.multiple && selected.length) insertBtn.click(); });
    search.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { load(true); }, 250); });
    typeSel.addEventListener('change', function () { load(true); });
    more.addEventListener('click', function () { load(false); });
    insertBtn.addEventListener('click', function () {
      var chosen = selected.map(function (id) { return items[id]; });
      closeModal(m);
      if (opts.onSelect) opts.onSelect(opts.multiple ? chosen : chosen[0]);
    });
    fileInput.addEventListener('change', function () {
      var files = Array.prototype.slice.call(fileInput.files);
      fileInput.value = '';
      var done = 0;
      prog.hidden = false;
      var chain = Promise.resolve();
      files.forEach(function (f) {
        chain = chain.then(function () {
          return upload(f, function (p) { prog.firstElementChild.style.width = ((done + p) / files.length * 100) + '%'; }, opts.type || '')
            .then(function (it) {
              done++;
              if (grid.querySelector('p')) grid.innerHTML = '';
              grid.insertAdjacentHTML('afterbegin', tile(it));
              if (opts.multiple) selected.push(it.id); else selected = [it.id];
              refreshSel();
            }).catch(function (err) { done++; toast(err.message, true); });
        });
      });
      chain.then(function () { prog.hidden = true; prog.firstElementChild.style.width = '0'; });
    });
    return {
      open: function (o) {
        opts = o || {}; selected = [];
        typeSel.value = opts.type || ''; typeSel.disabled = !!opts.type;
        fileInput.setAttribute('accept', opts.type === 'image' ? '.jpg,.jpeg,.png,.webp,.gif' : opts.type === 'video' ? '.mp4,.webm' : '.jpg,.jpeg,.png,.webp,.gif,.mp4,.webm');
        $('#mm-title').textContent = opts.title || T('Media library');
        insertBtn.textContent = opts.button || T('Select');
        openModal(m); load(true); search.focus();
      }
    };
  })();
  window.MediaPicker = picker;

  /* ---------- Media fields ---------- */
  $$('[data-media-field]').forEach(function (f) {
    var val = $('[data-mf-value]', f), prev = $('[data-mf-preview]', f), rm = $('[data-mf-remove]', f), choose = $('[data-mf-choose]', f);
    var type = f.getAttribute('data-type') || '', mode = f.getAttribute('data-mode');
    function set(it) {
      val.value = it ? (mode === 'path' ? it.path : it.id) : '';
      $$('img,video', prev).forEach(function (n) { n.remove(); });
      if (it) {
        var el = doc.createElement(it.type === 'video' ? 'video' : 'img');
        el.src = it.type === 'video' ? it.url : it.large; if (it.type === 'video') { el.muted = true; el.preload = 'metadata'; }
        prev.insertBefore(el, prev.firstChild);
      }
      prev.classList.toggle('has', !!it); rm.hidden = !it;
      choose.lastChild.textContent = ' ' + (it ? T('Change') : T('Choose'));
      val.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function pick() { picker.open({ type: type, multiple: false, title: type === 'image' ? T('Select image') : type === 'video' ? T('Select video') : T('Select file'), onSelect: set }); }
    choose.addEventListener('click', pick);
    prev.addEventListener('click', pick);
    rm.addEventListener('click', function () { set(null); });
  });

  /* ---------- Media library page ---------- */
  var dz = $('[data-dropzone]');
  if (dz) {
    var dzInput = $('[data-dz-input]', dz), queue = $('[data-dz-queue]', dz);
    var handle = function (files) {
      var chain = Promise.resolve(), okCount = 0;
      Array.prototype.forEach.call(files, function (f) {
        var row = doc.createElement('div');
        row.className = 'dz-item';
        row.innerHTML = '<span>' + esc(f.name) + '</span><span class="dz-st">' + T('Waiting…') + '</span><span class="dz-bar"><i></i></span>';
        queue.appendChild(row);
        chain = chain.then(function () {
          $('.dz-st', row).textContent = T('Uploading…');
          return upload(f, function (p) { $('.dz-bar i', row).style.width = (p * 100) + '%'; })
            .then(function () { okCount++; row.classList.add('ok'); $('.dz-st', row).textContent = T('Done'); $('.dz-bar i', row).style.width = '100%'; })
            .catch(function (err) { row.classList.add('err'); $('.dz-st', row).textContent = err.message; });
        });
      });
      chain.then(function () { if (okCount) { toast(T(':n file(s) uploaded', { n: okCount })); setTimeout(function () { location.href = url('/admin/media'); }, 900); } });
    };
    dzInput.addEventListener('change', function () { handle(dzInput.files); dzInput.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('over'); }); });
    dz.addEventListener('drop', function (e) { if (e.dataTransfer.files.length) handle(e.dataTransfer.files); });
  }

  var details = $('#media-details');
  if (details) {
    var form = $('[data-md-form]', details), current = null;
    function fill(it) {
      current = it;
      $('[data-md-preview]', details).innerHTML = it.type === 'image' ? '<img src="' + esc(it.large) + '" alt="">' : '<video src="' + esc(it.url) + '" controls preload="metadata"></video>';
      var ext = it.name.split('.').pop();
      $('[data-md-field=file_name]', details).value = it.name.replace(/\.[^.]+$/, '');
      $('[data-md-ext]', details).textContent = '.' + ext;
      ['title', 'alt_text', 'caption'].forEach(function (k) { $('[data-md-field=' + k + ']', details).value = it[k === 'alt_text' ? 'alt' : k] || ''; });
      $('[data-md-url]', details).value = location.origin + it.url;
      $('[data-md-open]', details).href = it.url;
      $('[data-md-field=alt_text]', details).closest('label').hidden = it.type !== 'image';
      $('[data-md-info]', details).innerHTML =
        '<dt>' + T('Uploaded') + '</dt><dd>' + esc(it.date) + '</dd><dt>' + T('Original') + '</dt><dd>' + esc(it.original) + '</dd><dt>' + T('Type') + '</dt><dd>' + esc(it.mime) + '</dd><dt>' + T('Size') + '</dt><dd>' + esc(it.size) + '</dd>' +
        (it.width ? '<dt>' + T('Dimensions') + '</dt><dd>' + it.width + ' × ' + it.height + ' px</dd>' : '');
      var used = it.used_in || [];
      $('[data-md-used]', details).innerHTML = (used.length ? T('Used in:') + ' ' + used.map(function (u) { return '<a href="' + esc(u.url) + '">' + esc(u.title) + '</a>'; }).join(', ') : T('Not used in any post.')) + (it.stories ? ' · ' + T('Used in :n story(ies).', { n: it.stories }) : '');
    }
    doc.addEventListener('click', function (e) {
      var b = e.target.closest('[data-media-grid] .media-item');
      if (!b) return;
      getJSON('/admin/media/' + b.getAttribute('data-media-id')).then(function (j) { if (j.ok) { fill(j.item); openModal(details); } });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      postForm('/admin/media/' + current.id + '/update', fd).then(function (j) {
        toast(T('Saved')); fill(Object.assign(j.item, { used_in: current.used_in, stories: current.stories }));
        var tileEl = $('[data-media-id="' + current.id + '"]');
        if (tileEl) { $('.mi-name', tileEl).textContent = j.item.name; tileEl.title = j.item.name; }
      }).catch(function (err) { toast(err.message, true); });
    });
    $('[data-md-copy]', details).addEventListener('click', function () {
      var inp = $('[data-md-url]', details); inp.select();
      (navigator.clipboard ? navigator.clipboard.writeText(inp.value) : Promise.reject()).then(function () { toast(T('URL copied')); }, function () { doc.execCommand('copy'); toast(T('URL copied')); });
    });
    $('[data-md-delete]', details).addEventListener('click', function () {
      if (!confirm(T('Delete this file permanently? Posts using it will lose the image.'))) return;
      postForm('/admin/media/' + current.id + '/delete', new FormData()).then(function () {
        var tileEl = $('[data-media-id="' + current.id + '"]'); if (tileEl) tileEl.remove();
        closeModal(details); toast(T('File deleted'));
      }).catch(function (err) { toast(err.message, true); });
    });
  }

  /* ---------- Comments ---------- */
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-toggle-reply]');
    if (!b) return;
    var f = $('#reply-' + b.getAttribute('data-toggle-reply'));
    f.hidden = !f.hidden; if (!f.hidden) $('textarea', f).focus();
  });

  /* ---------- Menus quick pick ---------- */
  var pickSel = $('[data-menu-pick]');
  if (pickSel) pickSel.addEventListener('change', function () {
    if (!pickSel.value) return;
    var parts = pickSel.value.split('|');
    var form = pickSel.form;
    $('[name=url]', form).value = parts[0];
    if (!$('[name=label]', form).value) $('[name=label]', form).value = parts.slice(1).join('|');
  });

  /* ---------- Appearance live preview ---------- */
  var ap = $('[data-ap-preview]');
  if (ap) {
    $$('[data-color-preview]').forEach(function (inp) {
      inp.addEventListener('input', function () { ap.style.setProperty(inp.getAttribute('data-color-preview'), inp.value); inp.nextElementSibling.textContent = inp.value; });
    });
    var r = $('[data-radius]');
    if (r) r.addEventListener('input', function () { ap.style.setProperty('--r', r.value + 'px'); $('[data-radius-out]').textContent = r.value + 'px'; });
  }

  /* ---------- Prevent double submit ---------- */
  doc.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.target === '_blank' || (e.submitter && e.submitter.getAttribute('formtarget') === '_blank')) return;
    setTimeout(function () { $$('button[type=submit], button:not([type])', f).forEach(function (b) { if (!b.disabled) { b.disabled = true; b.setAttribute('data-auto-disabled', ''); } }); }, 0);
  });
  window.addEventListener('pageshow', function () { $$('[data-auto-disabled]').forEach(function (b) { b.disabled = false; b.removeAttribute('data-auto-disabled'); }); });
})();
