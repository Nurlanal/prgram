<?php /** Rich text editor. Vars: $editorName, $editorValue */ ?>
<div class="editor" data-editor>
  <div class="ed-toolbar" role="toolbar" aria-label="Formatting">
    <div class="ed-group">
      <select class="ed-block" data-block aria-label="Paragraph style">
        <option value="p">Paragraph</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="h4">Heading 4</option><option value="pre">Code block</option>
      </select>
    </div>
    <div class="ed-group">
      <button type="button" data-cmd="bold" title="Bold (Ctrl+B)"><b>B</b></button>
      <button type="button" data-cmd="italic" title="Italic (Ctrl+I)"><i>I</i></button>
      <button type="button" data-cmd="underline" title="Underline (Ctrl+U)"><u>U</u></button>
      <button type="button" data-cmd="strikeThrough" title="Strikethrough"><s>S</s></button>
      <button type="button" data-cmd="code" title="Inline code">&lt;/&gt;</button>
    </div>
    <div class="ed-group">
      <button type="button" data-cmd="insertUnorderedList" title="Bulleted list">• List</button>
      <button type="button" data-cmd="insertOrderedList" title="Numbered list">1. List</button>
      <button type="button" data-cmd="blockquote" title="Quote">❝</button>
      <button type="button" data-cmd="insertHorizontalRule" title="Divider">—</button>
    </div>
    <div class="ed-group">
      <button type="button" data-cmd="justifyLeft" title="Align left">⟸</button>
      <button type="button" data-cmd="justifyCenter" title="Align center">≡</button>
      <button type="button" data-cmd="justifyRight" title="Align right">⟹</button>
    </div>
    <div class="ed-group">
      <button type="button" data-cmd="link" title="Insert link (Ctrl+K)"><?= icon('link') ?></button>
      <button type="button" data-cmd="unlink" title="Remove link">⊘</button>
      <button type="button" data-cmd="image" title="Insert images"><?= icon('image') ?></button>
      <button type="button" data-cmd="video" title="Insert video"><?= icon('film') ?></button>
      <button type="button" data-cmd="table" title="Insert table">▦</button>
      <button type="button" data-cmd="button" title="Insert button">⬭ Btn</button>
    </div>
    <div class="ed-group">
      <button type="button" data-cmd="undo" title="Undo">↶</button>
      <button type="button" data-cmd="redo" title="Redo">↷</button>
      <button type="button" data-cmd="removeFormat" title="Clear formatting">Tx</button>
      <button type="button" data-cmd="source" title="Edit HTML">HTML</button>
      <button type="button" data-cmd="fullscreen" title="Fullscreen">⛶</button>
    </div>
  </div>
  <div class="ed-area prose" contenteditable="true" spellcheck="true" data-placeholder="Start writing your story…"></div>
  <textarea class="ed-source" hidden spellcheck="false" aria-label="HTML source"></textarea>
  <textarea name="<?= e($editorName) ?>" class="ed-value" hidden><?= e($editorValue) ?></textarea>
  <div class="ed-status"><span data-ed-words>0 words</span><span class="muted">Tip: select text to format · paste images via the image button</span></div>

  <div class="ed-dialog" data-ed-dialog hidden>
    <div class="ed-dialog-box">
      <h3 data-ed-dialog-title></h3>
      <div data-ed-dialog-body></div>
      <div class="ed-dialog-actions"><button type="button" class="btn btn-light" data-ed-cancel>Cancel</button><button type="button" class="btn btn-primary" data-ed-ok>Insert</button></div>
    </div>
  </div>
</div>
