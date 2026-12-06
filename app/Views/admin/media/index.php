<div class="dropzone" data-dropzone>
  <?= icon('upload') ?>
  <p><strong><?= __('Drop files here to upload') ?></strong> <?= __('or') ?> <label class="link-like"><?= __('browse') ?><input type="file" multiple accept="<?= e(App\Core\MediaService::accept()) ?>" hidden data-dz-input></label></p>
  <small class="muted"><?= __('JPG, PNG, WEBP, GIF up to :image MB · MP4, WEBM up to :video MB · server limit :server', ['image' => (int) setting('upload_max_image_mb', '10'), 'video' => (int) setting('upload_max_video_mb', '100'), 'server' => e((string) ini_get('upload_max_filesize'))]) ?></small>
  <div class="dz-queue" data-dz-queue></div>
</div>

<form class="filters" method="get">
  <input class="input" type="search" name="q" value="<?= e($_GET['q'] ?? '') ?>" placeholder="<?= __('Search by name, title or alt text…') ?>">
  <select class="input" name="type"><option value=""><?= __('All types') ?></option><option value="image"<?= ($_GET['type'] ?? '') === 'image' ? ' selected' : '' ?>><?= __('Images') ?></option><option value="video"<?= ($_GET['type'] ?? '') === 'video' ? ' selected' : '' ?>><?= __('Videos') ?></option></select>
  <select class="input" name="month"><option value=""><?= __('All dates') ?></option><?php foreach ($months as $m): ?><option value="<?= e($m['m']) ?>"<?= ($_GET['month'] ?? '') === $m['m'] ? ' selected' : '' ?>><?= e(date('F Y', strtotime($m['m'] . '-01'))) ?> (<?= (int) $m['c'] ?>)</option><?php endforeach; ?></select>
  <button class="btn btn-light"><?= __('Filter') ?></button>
  <span class="muted small"><?= __(':n files', ['n' => (int) $usage['n']]) ?> · <?= e(human_bytes((int) $usage['bytes'])) ?></span>
</form>

<?php if (!$rows): ?>
  <div class="panel empty-sm"><?= __('No media found.') ?></div>
<?php else: ?>
<div class="media-grid" data-media-grid>
  <?php foreach ($rows as $m): ?>
    <button type="button" class="media-item" data-media-id="<?= (int) $m['id'] ?>" title="<?= e($m['file_name']) ?>">
      <?php if ($m['media_type'] === 'image'): ?><img src="<?= e(media_src($m, 'thumb')) ?>" alt="<?= e($m['alt_text']) ?>" loading="lazy">
      <?php else: ?><video src="<?= e(media_url($m['file_path'])) ?>#t=0.5" muted preload="metadata"></video><span class="mi-badge"><?= icon('film') ?></span><?php endif; ?>
      <span class="mi-name"><?= e($m['file_name']) ?></span>
    </button>
  <?php endforeach; ?>
</div>
<?php require VIEW_PATH . '/admin/partials/pager.php'; ?>
<?php endif; ?>

<div class="modal" id="media-details" hidden role="dialog" aria-modal="true" aria-labelledby="md-title">
  <div class="modal-box modal-lg">
    <div class="modal-head"><h2 id="md-title"><?= __('File details') ?></h2><button type="button" class="icon-btn" data-modal-close aria-label="<?= __('Close') ?>"><?= icon('close') ?></button></div>
    <div class="md-body">
      <div class="md-preview" data-md-preview></div>
      <form class="md-form form" data-md-form>
        <dl class="md-info" data-md-info></dl>
        <label class="field"><?= __('File name') ?><span class="input-group"><input class="input" name="file_name" data-md-field="file_name"><em data-md-ext></em></span><small class="muted"><?= __('Renaming updates links inside posts and pages automatically.') ?></small></label>
        <label class="field"><?= __('Title') ?><input class="input" name="title" maxlength="190" data-md-field="title"></label>
        <label class="field"><?= __('Alternative text') ?><input class="input" name="alt_text" maxlength="255" data-md-field="alt_text"><small class="muted"><?= __('Describe the image for screen readers and SEO.') ?></small></label>
        <label class="field"><?= __('Caption') ?><textarea class="input" name="caption" rows="2" maxlength="500" data-md-field="caption"></textarea></label>
        <label class="field"><?= __('File URL') ?><span class="input-group"><input class="input" readonly data-md-url><button type="button" class="btn btn-light btn-sm" data-md-copy><?= __('Copy') ?></button></span></label>
        <div class="md-used small muted" data-md-used></div>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary"><?= __('Save changes') ?></button>
          <a class="btn btn-light" data-md-open target="_blank" rel="noopener"><?= icon('external') ?> <?= __('Open') ?></a>
          <button type="button" class="btn btn-danger" data-md-delete><?= icon('trash') ?> <?= __('Delete permanently') ?></button>
        </div>
      </form>
    </div>
  </div>
</div>
