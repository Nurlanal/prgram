/* nurlan.az — lightweight rich text editor (contenteditable, no dependencies) */
(function () {
  'use strict';
  /* Interface translations: window.I18N maps English source strings to the current language. */
  function T(s, r) { var o = (window.I18N && window.I18N[s]) || s; if (r) Object.keys(r).forEach(function (k) { o = o.split(':' + k).join(r[k]); }); return o; }
  var doc = document;
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function esc(s) { var d = doc.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
  function attr(s) { return esc(s).replace(/"/g, '&quot;'); }
  function toast(m, e) { if (window.adminToast) window.adminToast(m, e); }

  function embedUrl(u) {
    var m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (m) return 'https://www.youtube-nocookie.com/embed/' + m[1];
    m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (m) return 'https://player.vimeo.com/video/' + m[1];
    return '';
  }
  function safeHref(u) {
    u = (u || '').trim();
    if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(u)) return u;
    if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(u)) return 'https://' + u;
    return '';
  }

  $$('[data-editor]').forEach(function (ed) {
    var area = $('.ed-area', ed), source = $('.ed-source', ed), value = $('.ed-value', ed);
    var dialog = $('[data-ed-dialog]', ed), words = $('[data-ed-words]', ed), blockSel = $('[data-block]', ed);
    var savedRange = null, sourceMode = false;

    try { doc.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) {}
    area.innerHTML = value.value.trim();
    if (!area.innerHTML.trim()) area.innerHTML = '';

    function sync() {
      if (sourceMode) { value.value = source.value; }
      else {
        var html = area.innerHTML.replace(/<p><br><\/p>$/i, '').replace(/​/g, '');
        if (area.textContent.trim() === '' && !area.querySelector('img,video,iframe,table,hr')) html = '';
        value.value = html;
      }
      var text = sourceMode ? source.value.replace(/<[^>]+>/g, ' ') : area.textContent;
      var n = (text.trim().match(/\S+/g) || []).length;
      words.textContent = (n === 1 ? T('1 word') : T(':n words', { n: n })) + ' · ' + T(':n min read', { n: Math.max(1, Math.ceil(n / 220)) });
      value.dispatchEvent(new Event('input', { bubbles: true }));
    }
    area.addEventListener('input', sync);
    source.addEventListener('input', sync);
    var form = ed.closest('form');
    if (form) form.addEventListener('submit', sync, true);
    sync();

    function saveSel() {
      var s = window.getSelection();
      if (s.rangeCount && area.contains(s.getRangeAt(0).commonAncestorContainer)) savedRange = s.getRangeAt(0).cloneRange();
    }
    function restoreSel() {
      area.focus();
      var s = window.getSelection();
      if (savedRange) { s.removeAllRanges(); s.addRange(savedRange); }
      else { var r = doc.createRange(); r.selectNodeContents(area); r.collapse(false); s.removeAllRanges(); s.addRange(r); }
    }
    function insertHTML(html) {
      restoreSel();
      if (!doc.execCommand('insertHTML', false, html)) {
        var s = window.getSelection(), r = s.getRangeAt(0);
        r.deleteContents();
        var frag = r.createContextualFragment(html);
        r.insertNode(frag);
      }
      sync();
    }
    area.addEventListener('keyup', saveSel);
    area.addEventListener('mouseup', saveSel);
    area.addEventListener('blur', saveSel);

    /* Toolbar state */
    function updateState() {
      if (sourceMode) return;
      ['bold', 'italic', 'underline', 'strikeThrough', 'insertUnorderedList', 'insertOrderedList', 'justifyLeft', 'justifyCenter', 'justifyRight'].forEach(function (c) {
        var b = $('[data-cmd="' + c + '"]', ed); if (!b) return;
        var on = false; try { on = doc.queryCommandState(c); } catch (e) {}
        b.classList.toggle('on', on);
      });
      var block = ''; try { block = (doc.queryCommandValue('formatBlock') || '').toLowerCase().replace(/[<>]/g, ''); } catch (e) {}
      blockSel.value = ['h2', 'h3', 'h4', 'pre'].indexOf(block) > -1 ? block : 'p';
      var bq = $('[data-cmd="blockquote"]', ed); if (bq) bq.classList.toggle('on', block === 'blockquote');
    }
    doc.addEventListener('selectionchange', function () { if (doc.activeElement === area) updateState(); });

    blockSel.addEventListener('change', function () {
      restoreSel();
      doc.execCommand('formatBlock', false, '<' + blockSel.value + '>');
      sync(); area.focus();
    });

    /* Dialog */
    var onOk = null;
    function showDialog(title, body, ok, okLabel) {
      saveSel();
      $('[data-ed-dialog-title]', dialog).textContent = title;
      $('[data-ed-dialog-body]', dialog).innerHTML = body;
      $('[data-ed-ok]', dialog).textContent = okLabel || T('Insert');
      onOk = ok; dialog.hidden = false;
      var first = $('input,select,textarea', dialog); if (first) first.focus();
    }
    function hideDialog() { dialog.hidden = true; onOk = null; }
    $('[data-ed-cancel]', dialog).addEventListener('click', hideDialog);
    $('[data-ed-ok]', dialog).addEventListener('click', function () { if (onOk && onOk($('[data-ed-dialog-body]', dialog)) !== false) hideDialog(); });
    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('[data-ed-ok]', dialog).click(); }
      if (e.key === 'Escape') { e.stopPropagation(); hideDialog(); }
    });

    function linkDialog() {
      saveSel();
      var sel = window.getSelection();
      var text = sel.toString();
      var a = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentNode).closest('a');
      showDialog(a ? T('Edit link') : T('Insert link'),
        '<label class="field">' + T('URL') + '<input class="input" name="url" value="' + attr(a ? a.getAttribute('href') : '') + '" placeholder="https://example.com or /post/slug"></label>' +
        (text || a ? '' : '<label class="field">' + T('Text') + '<input class="input" name="text" placeholder="' + T('Link text') + '"></label>') +
        '<label class="check"><input type="checkbox" name="blank"' + (a && a.target === '_blank' ? ' checked' : '') + '> ' + T('Open in new tab') + '</label>',
        function (b) {
          var href = safeHref($('[name=url]', b).value);
          if (!href) { toast(T('Enter a valid URL'), true); return false; }
          var blank = $('[name=blank]', b).checked;
          if (a) { a.setAttribute('href', href); if (blank) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } else { a.removeAttribute('target'); a.removeAttribute('rel'); } sync(); return; }
          var t = $('[name=text]', b) ? $('[name=text]', b).value || href : null;
          if (t !== null) insertHTML('<a href="' + attr(href) + '"' + (blank ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(t) + '</a>&nbsp;');
          else {
            restoreSel(); doc.execCommand('createLink', false, href);
            var s2 = window.getSelection(); var na = s2.anchorNode && (s2.anchorNode.nodeType === 1 ? s2.anchorNode : s2.anchorNode.parentNode).closest('a');
            if (na && blank) { na.target = '_blank'; na.rel = 'noopener noreferrer'; }
            sync();
          }
        }, a ? T('Update') : T('Insert'));
    }

    function imageHTML(it) {
      var cap = it.caption ? '<figcaption>' + esc(it.caption) + '</figcaption>' : '';
      return '<figure><img src="' + attr(it.large) + '"' + (it.srcset ? ' srcset="' + attr(it.srcset) + '" sizes="(min-width: 900px) 760px, 100vw"' : '') +
        ' alt="' + attr(it.alt || it.title || '') + '"' + (it.width ? ' width="' + it.width + '" height="' + it.height + '"' : '') + ' loading="lazy">' + cap + '</figure><p><br></p>';
    }
    function insertImages() {
      saveSel();
      window.MediaPicker.open({ type: 'image', multiple: true, title: T('Insert images'), button: T('Insert into post'), onSelect: function (items) {
        insertHTML(items.map(imageHTML).join(''));
      } });
    }
    function videoDialog() {
      showDialog(T('Insert video'),
        '<label class="field">' + T('YouTube or Vimeo URL') + '<input class="input" name="url" placeholder="https://youtube.com/watch?v=…"></label>' +
        '<p class="muted small">' + T('…or') + ' <button type="button" class="link" data-lib>' + T('choose / upload a video file') + '</button> (MP4, WEBM).' + '</p>',
        function (b) {
          var u = embedUrl($('[name=url]', b).value.trim());
          if (!u) { toast(T('Paste a valid YouTube or Vimeo link'), true); return false; }
          insertHTML('<iframe src="' + attr(u) + '" title="' + T('Video') + '" loading="lazy" allowfullscreen></iframe><p><br></p>');
        });
      $('[data-lib]', dialog).addEventListener('click', function () {
        hideDialog();
        window.MediaPicker.open({ type: 'video', multiple: false, title: T('Insert video'), button: T('Insert video'), onSelect: function (it) {
          insertHTML('<video src="' + attr(it.url) + '" controls playsinline preload="metadata"></video><p><br></p>');
        } });
      });
    }
    function tableDialog() {
      showDialog(T('Insert table'),
        '<div class="field-row"><label class="field">' + T('Rows') + '<input class="input" type="number" name="rows" value="3" min="1" max="50"></label><label class="field">' + T('Columns') + '<input class="input" type="number" name="cols" value="3" min="1" max="12"></label></div>' +
        '<label class="check"><input type="checkbox" name="head" checked> ' + T('First row is a header') + '</label>',
        function (b) {
          var r = Math.min(50, Math.max(1, +$('[name=rows]', b).value || 3)), c = Math.min(12, Math.max(1, +$('[name=cols]', b).value || 3)), head = $('[name=head]', b).checked;
          var h = '<table>';
          for (var i = 0; i < r; i++) {
            if (i === 0 && head) h += '<thead>';
            if ((i === 1 && head) || (i === 0 && !head)) h += '<tbody>';
            h += '<tr>';
            for (var j = 0; j < c; j++) h += (i === 0 && head) ? '<th>' + T('Header :n', { n: j + 1 }) + '</th>' : '<td>&nbsp;</td>';
            h += '</tr>';
            if (i === 0 && head) h += '</thead>';
          }
          h += (r > (head ? 1 : 0) ? '</tbody>' : '') + '</table><p><br></p>';
          insertHTML(h);
        });
    }
    function buttonDialog() {
      showDialog(T('Insert button'),
        '<label class="field">' + T('Button text') + '<input class="input" name="text" placeholder="' + T('Read more') + '"></label>' +
        '<label class="field">' + T('URL') + '<input class="input" name="url" placeholder="https://…"></label>' +
        '<div class="field-row"><label class="field">' + T('Style') + '<select class="input" name="style"><option value="">' + T('Filled') + '</option><option value="btn-outline">' + T('Outline') + '</option></select></label>' +
        '<label class="field">' + T('Align') + '<select class="input" name="align"><option value="left">' + T('Left') + '</option><option value="center">' + T('Center') + '</option><option value="right">' + T('Right') + '</option></select></label></div>' +
        '<label class="check"><input type="checkbox" name="blank"> ' + T('Open in new tab') + '</label>',
        function (b) {
          var t = $('[name=text]', b).value.trim(), href = safeHref($('[name=url]', b).value);
          if (!t || !href) { toast(T('Enter button text and a valid URL'), true); return false; }
          var cls = 'btn-link' + ($('[name=style]', b).value ? ' ' + $('[name=style]', b).value : '');
          var blank = $('[name=blank]', b).checked;
          insertHTML('<p style="text-align: ' + $('[name=align]', b).value + '"><a class="' + cls + '" href="' + attr(href) + '"' + (blank ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(t) + '</a></p><p><br></p>');
        });
    }
    function toggleCode() {
      restoreSel();
      var s = window.getSelection();
      if (!s.rangeCount) return;
      var node = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode);
      var code = node && node.closest('code');
      if (code && area.contains(code)) { code.replaceWith(doc.createTextNode(code.textContent)); sync(); return; }
      var text = s.toString();
      if (text) insertHTML('<code>' + esc(text) + '</code>');
    }
    function toggleQuote() {
      restoreSel();
      var block = ''; try { block = (doc.queryCommandValue('formatBlock') || '').toLowerCase(); } catch (e) {}
      doc.execCommand('formatBlock', false, block === 'blockquote' ? '<p>' : '<blockquote>');
      sync();
    }
    function toggleSource() {
      sourceMode = !sourceMode;
      if (sourceMode) { source.value = area.innerHTML.replace(/></g, '>\n<'); }
      else { area.innerHTML = source.value; }
      source.hidden = !sourceMode; area.hidden = sourceMode;
      $$('.ed-toolbar button, .ed-toolbar select', ed).forEach(function (b) { if (b.getAttribute('data-cmd') !== 'source' && b.getAttribute('data-cmd') !== 'fullscreen') b.disabled = sourceMode; });
      $('[data-cmd="source"]', ed).classList.toggle('on', sourceMode);
      sync();
    }

    $('.ed-toolbar', ed).addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
    $('.ed-toolbar', ed).addEventListener('click', function (e) {
      var b = e.target.closest('button[data-cmd]'); if (!b) return;
      var cmd = b.getAttribute('data-cmd');
      switch (cmd) {
        case 'link': return linkDialog();
        case 'image': return insertImages();
        case 'video': return videoDialog();
        case 'table': return tableDialog();
        case 'button': return buttonDialog();
        case 'code': return toggleCode();
        case 'blockquote': return toggleQuote();
        case 'source': return toggleSource();
        case 'fullscreen': ed.classList.toggle('fullscreen'); b.classList.toggle('on'); doc.body.style.overflow = ed.classList.contains('fullscreen') ? 'hidden' : ''; return;
        default:
          area.focus();
          doc.execCommand(cmd, false, null);
          sync(); updateState();
      }
    });

    area.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); linkDialog(); }
      if (e.key === 'Escape' && ed.classList.contains('fullscreen')) { ed.classList.remove('fullscreen'); doc.body.style.overflow = ''; }
    });

    /* Clean paste */
    area.addEventListener('paste', function (e) {
      var cd = e.clipboardData; if (!cd) return;
      var files = Array.prototype.filter.call(cd.files || [], function (f) { return /^image\//.test(f.type); });
      if (files.length) { e.preventDefault(); saveSel(); uploadAndInsert(files); return; }
      var html = cd.getData('text/html');
      if (!html) return;
      e.preventDefault();
      var tpl = doc.createElement('template');
      tpl.innerHTML = html;
      $$('script,style,meta,link,title,xml,o\\:p', tpl.content).forEach(function (n) { n.remove(); });
      $$('*', tpl.content).forEach(function (n) {
        var keep = { a: ['href'], img: ['src', 'alt'], td: ['colspan', 'rowspan'], th: ['colspan', 'rowspan'] }[n.tagName.toLowerCase()] || [];
        Array.prototype.slice.call(n.attributes).forEach(function (at) { if (keep.indexOf(at.name) === -1) n.removeAttribute(at.name); });
      });
      $$('span,font', tpl.content).forEach(function (n) { n.replaceWith.apply(n, Array.prototype.slice.call(n.childNodes)); });
      var div = doc.createElement('div'); div.appendChild(tpl.content);
      doc.execCommand('insertHTML', false, div.innerHTML);
      sync();
    });

    /* Drag & drop images into the editor */
    function uploadAndInsert(files) {
      toast(T('Uploading :n image(s)…', { n: files.length }));
      var chain = Promise.resolve();
      files.forEach(function (f) {
        chain = chain.then(function () { return window.adminUpload(f, null, 'image').then(function (it) { insertHTML(imageHTML(it)); }).catch(function (err) { toast(err.message, true); }); });
      });
    }
    area.addEventListener('dragover', function (e) { if (e.dataTransfer && Array.prototype.some.call(e.dataTransfer.types, function (t) { return t === 'Files'; })) e.preventDefault(); });
    area.addEventListener('drop', function (e) {
      var files = Array.prototype.filter.call(e.dataTransfer.files || [], function (f) { return /^image\//.test(f.type); });
      if (!files.length) return;
      e.preventDefault();
      if (doc.caretRangeFromPoint) { var r = doc.caretRangeFromPoint(e.clientX, e.clientY); if (r) savedRange = r; }
      uploadAndInsert(files);
    });

    /* Click image: edit alt text */
    area.addEventListener('dblclick', function (e) {
      var img = e.target.closest('img'); if (!img) return;
      showDialog(T('Image settings'),
        '<label class="field">' + T('Alternative text') + '<input class="input" name="alt" value="' + attr(img.getAttribute('alt') || '') + '"></label>' +
        '<label class="field">' + T('Caption') + '<input class="input" name="cap" value="' + attr(img.closest('figure') && img.closest('figure').querySelector('figcaption') ? img.closest('figure').querySelector('figcaption').textContent : '') + '"></label>' +
        '<label class="check"><input type="checkbox" name="rm"> ' + T('Remove image') + '</label>',
        function (b) {
          var fig = img.closest('figure');
          if ($('[name=rm]', b).checked) { (fig || img).remove(); sync(); return; }
          img.setAttribute('alt', $('[name=alt]', b).value);
          var cap = $('[name=cap]', b).value.trim();
          if (fig) {
            var fc = fig.querySelector('figcaption');
            if (cap) { if (!fc) { fc = doc.createElement('figcaption'); fig.appendChild(fc); } fc.textContent = cap; }
            else if (fc) fc.remove();
          }
          sync();
        }, T('Apply'));
    });
  });
})();
