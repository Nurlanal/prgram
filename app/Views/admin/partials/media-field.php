<?php
/** Reusable media selector. Vars: $name, $media (row|null), $type ('image'|'video'|''), $label, $valueMode ('id'|'path') */
$valueMode = $valueMode ?? 'id';
$value = $media ? ($valueMode === 'path' ? $media['file_path'] : (string) $media['id']) : '';
$previewUrl = $media ? ($media['media_type'] === 'image' ? media_src($media, 'medium') : media_url($media['file_path'])) : '';
?>
<div class="media-field" data-media-field data-type="<?= e($type ?? '') ?>" data-mode="<?= e($valueMode) ?>">
  <input type="hidden" name="<?= e($name) ?>" value="<?= e($value) ?>" data-mf-value>
  <div class="mf-preview<?= $media ? ' has' : '' ?>" data-mf-preview>
    <?php if ($media && $media['media_type'] === 'video'): ?><video src="<?= e($previewUrl) ?>" muted preload="metadata"></video>
    <?php elseif ($media): ?><img src="<?= e($previewUrl) ?>" alt=""><?php endif; ?>
    <span class="mf-empty"><?= icon(($type ?? '') === 'video' ? 'film' : 'image') ?><?= e($label ?? __('Select file')) ?></span>
  </div>
  <div class="mf-actions">
    <button type="button" class="btn btn-light btn-sm" data-mf-choose><?= icon('image') ?> <?= $media ? __('Change') : __('Choose') ?></button>
    <button type="button" class="btn btn-light btn-sm danger-text" data-mf-remove<?= $media ? '' : ' hidden' ?>><?= icon('trash') ?> <?= __('Remove') ?></button>
  </div>
</div>
