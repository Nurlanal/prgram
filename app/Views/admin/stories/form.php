<?php $exp = $story['expires_at'] ? date('Y-m-d\TH:i', strtotime($story['expires_at'])) : ''; ?>
<form method="post" action="<?= e(url('/admin/stories/save')) ?>" enctype="multipart/form-data" class="grid-side">
  <?= csrf_field() ?>
  <input type="hidden" name="id" value="<?= e($story['id']) ?>">
  <section class="panel">
    <h2 class="panel-title"><?= __('Story media') ?></h2>
    <p class="muted small"><?= __('Photo (JPG, PNG, WEBP, GIF) or short video (MP4, WEBM). Vertical 9:16 looks best.') ?></p>
    <?php $name = 'media_id'; $media = $media; $type = ''; $label = __('Choose photo or video'); $valueMode = 'id'; require VIEW_PATH . '/admin/partials/media-field.php'; ?>
    <label class="field"><?= __('…or upload directly') ?><input class="input" type="file" name="upload" accept="<?= e(App\Core\MediaService::accept()) ?>"></label>
  </section>
  <section class="panel">
    <h2 class="panel-title"><?= __('Details') ?></h2>
    <label class="field"><?= __('Title') ?><input class="input" name="title" required maxlength="120" value="<?= e($story['title']) ?>" placeholder="<?= __('Shown under the circle') ?>"></label>
    <div class="field-row">
      <label class="field"><?= __('Link URL') ?> <small class="muted"><?= __('(optional)') ?></small><input class="input" name="link_url" maxlength="500" value="<?= e($story['link_url']) ?>" placeholder="<?= __('https://… or /post/…') ?>"></label>
      <label class="field"><?= __('Link label') ?><input class="input" name="link_label" maxlength="60" value="<?= e($story['link_label']) ?>" placeholder="<?= __('Read more') ?>"></label>
    </div>
    <label class="field"><?= __('Duration for photos (seconds)') ?><input class="input" type="number" name="duration_seconds" min="3" max="60" value="<?= (int) $story['duration_seconds'] ?>"><small class="muted"><?= __('Videos play for their full length.') ?></small></label>
    <fieldset class="field">
      <legend><?= __('Expiration') ?></legend>
      <div class="seg seg-wrap">
        <label><input type="radio" name="expiry" value="24h"> <?= __('24 hours') ?></label>
        <label><input type="radio" name="expiry" value="48h"> <?= __('48 hours') ?></label>
        <label><input type="radio" name="expiry" value="7d"> <?= __('7 days') ?></label>
        <label><input type="radio" name="expiry" value="never"<?= !$story['expires_at'] && $story['id'] ? ' checked' : '' ?>> <?= __('Never') ?></label>
        <label><input type="radio" name="expiry" value="custom"<?= $story['expires_at'] || !$story['id'] ? ' checked' : '' ?>> <?= __('Custom') ?></label>
      </div>
      <input class="input" type="datetime-local" name="expires_at" value="<?= e($exp) ?>" aria-label="<?= __('Custom expiration date') ?>">
    </fieldset>
    <div class="field-row">
      <label class="field"><?= __('Order') ?><input class="input" type="number" name="sort_order" value="<?= (int) $story['sort_order'] ?>"></label>
      <label class="check field-check"><input type="checkbox" name="is_active" value="1"<?= (int) $story['is_active'] ? ' checked' : '' ?>> <?= __('Visible') ?></label>
    </div>
    <div class="form-actions">
      <button type="submit" class="btn btn-primary"><?= $story['id'] ? __('Update story') : __('Publish story') ?></button>
      <a class="btn btn-light" href="<?= e(url('/admin/stories')) ?>"><?= __('Cancel') ?></a>
    </div>
  </section>
</form>
