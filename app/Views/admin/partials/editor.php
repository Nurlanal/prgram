<?php /** Rich text editor. Vars: $editorName, $editorValue */ ?>
<div class="editor" data-editor>
  <div class="ed-toolbar" role="toolbar" aria-label="<?= __('Formatting') ?>">
    <div class="ed-group">
      <select class="ed-block" data-block aria-label="<?= __('Paragraph style') ?>">
        <option value="p"><?= __('Paragraph') ?></option><option value="h2"><?= __('Heading 2') ?></option><option value="h3"><?= __('Heading 3') ?></option><option value="h4"><?= __('Heading 4') ?></option><option value="pre"><?= __('Code block') ?></option>
      </select>
    </div>
    <div class="ed-group">
      <button type="button" data-cmd="bold" title="<?= __('Bold (Ctrl+B)') ?>"><b>B</b></button>
      <button type="button" data-cmd="italic" title="<?= __('Italic (Ctrl+I)') ?>"><i>I</i></button>
      <button type="button" data-cmd="underline" title="<?= __('Underline (Ctrl+U)') ?>"><u>U</u></button>
      <button type="button" data-cmd="strikeThrough" title="<?= __('Strikethrough') ?>"><s>S</s></button>
      <button type="button" data-cmd="code" title="<?= __('Inline code') ?>">&lt;/&gt;</button>
    </div>
    <div class="ed-group">
      <button type="button" data-cmd="insertUnorderedList" title="<?= __('Bulleted list') ?>"><?= __('• List') ?></button>
      <button type="button" data-cmd="insertOrderedList" title="<?= __('Numbered list') ?>"><?= __('1. List') ?></button>
      <button type="button" data-cmd="blockquote" title="<?= __('Quote') ?>">❝</button>
      <button type="button" data-cmd="insertHorizontalRule" title="<?= __('Divider') ?>">—</button>
    </div>
    <div class="ed-group">
      <button type="button" data-cmd="justifyLeft" title="<?= __('Align left') ?>">⟸</button>
      <button type="button" data-cmd="justifyCenter" title="<?= __('Align center') ?>">≡</button>
      <button type="button" data-cmd="justifyRight" title="<?= __('Align right') ?>">⟹</button>
    </div>
    <div class="ed-group">
      <button type="button" data-cmd="link" title="<?= __('Insert link (Ctrl+K)') ?>"><?= icon('link') ?></button>
      <button type="button" data-cmd="unlink" title="<?= __('Remove link') ?>">⊘</button>
      <button type="button" data-cmd="image" title="<?= __('Insert images') ?>"><?= icon('image') ?></button>
      <button type="button" data-cmd="video" title="<?= __('Insert video') ?>"><?= icon('film') ?></button>
      <button type="button" data-cmd="table" title="<?= __('Insert table') ?>">▦</button>
      <button type="button" data-cmd="button" title="<?= __('Insert button') ?>"><?= __('⬭ Btn') ?></button>
    </div>
    <div class="ed-group">
      <button type="button" data-cmd="undo" title="<?= __('Undo') ?>">↶</button>
      <button type="button" data-cmd="redo" title="<?= __('Redo') ?>">↷</button>
      <button type="button" data-cmd="removeFormat" title="<?= __('Clear formatting') ?>"><?= __('Tx') ?></button>
      <button type="button" data-cmd="source" title="<?= __('Edit HTML') ?>"><?= __('HTML') ?></button>
      <button type="button" data-cmd="fullscreen" title="<?= __('Fullscreen') ?>">⛶</button>
    </div>
  </div>
  <div class="ed-area prose" contenteditable="true" spellcheck="true" data-placeholder="Start writing your story…"></div>
  <textarea class="ed-source" hidden spellcheck="false" aria-label="<?= __('HTML source') ?>"></textarea>
  <textarea name="<?= e($editorName) ?>" class="ed-value" hidden><?= e($editorValue) ?></textarea>
  <div class="ed-status"><span data-ed-words><?= __('0 words') ?></span><span class="muted"><?= __('Tip: select text to format · paste images via the image button') ?></span></div>

  <div class="ed-dialog" data-ed-dialog hidden>
    <div class="ed-dialog-box">
      <h3 data-ed-dialog-title></h3>
      <div data-ed-dialog-body></div>
      <div class="ed-dialog-actions"><button type="button" class="btn btn-light" data-ed-cancel><?= __('Cancel') ?></button><button type="button" class="btn btn-primary" data-ed-ok><?= __('Insert') ?></button></div>
    </div>
  </div>
</div>
