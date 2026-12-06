<div class="page-actions">
  <p class="muted"><?= __('Stories appear as circles at the top of the homepage and disappear automatically when they expire.') ?></p>
  <div class="row-gap">
    <form method="post" action="<?= e(url('/admin/stories/purge')) ?>" class="inline"><?= csrf_field() ?><button class="btn btn-light" data-confirm="<?= __('Delete all expired stories?') ?>"><?= icon('trash') ?> <?= __('Remove expired') ?></button></form>
    <a class="btn btn-primary" href="<?= e(url('/admin/stories/new')) ?>"><?= icon('plus') ?> <?= __('Add story') ?></a>
  </div>
</div>
<?php if (!$rows): ?>
  <div class="panel empty-sm"><?= __('No stories yet.') ?> <a href="<?= e(url('/admin/stories/new')) ?>"><?= __('Create your first story →') ?></a></div>
<?php else: ?>
<div class="story-grid">
  <?php foreach ($rows as $s): ?>
    <div class="story-card state-<?= e($s['state']) ?>">
      <div class="sc-media">
        <?php if ($s['media_type'] === 'video'): ?><video src="<?= e(media_url($s['file_path'])) ?>#t=0.5" muted preload="metadata"></video><span class="sc-type"><?= icon('film') ?></span>
        <?php elseif ($s['file_path']): ?><img src="<?= e(media_src($s, 'medium')) ?>" alt="" loading="lazy">
        <?php else: ?><span class="sc-missing"><?= __('Media removed') ?></span><?php endif; ?>
        <?= status_badge($s['state']) ?>
      </div>
      <div class="sc-body">
        <strong><?= e($s['title']) ?></strong>
        <small class="muted"><?= $s['expires_at'] ? __($s['state'] === 'expired' ? 'Expired :date' : 'Expires :date', ['date' => e(format_date($s['expires_at'], 'd M, H:i'))]) : __('Never expires') ?> · <?= icon('eye') ?> <?= (int) $s['views_count'] ?></small>
        <?php if ($s['link_url']): ?><small class="muted ellipsis"><?= icon('link') ?> <?= e($s['link_url']) ?></small><?php endif; ?>
        <div class="sc-actions">
          <a class="btn btn-light btn-sm" href="<?= e(url('/admin/stories/' . (int) $s['id'] . '/edit')) ?>"><?= icon('edit') ?> <?= __('Edit') ?></a>
          <form method="post" action="<?= e(url('/admin/stories/' . (int) $s['id'] . '/toggle')) ?>" class="inline"><?= csrf_field() ?><button class="btn btn-light btn-sm"><?= $s['is_active'] ? __('Hide') : __('Show') ?></button></form>
          <form method="post" action="<?= e(url('/admin/stories/' . (int) $s['id'] . '/delete')) ?>" class="inline"><?= csrf_field() ?><button class="icon-btn sm danger-text" data-confirm="<?= __('Delete this story?') ?>" aria-label="<?= __('Delete') ?>"><?= icon('trash') ?></button></form>
        </div>
      </div>
    </div>
  <?php endforeach; ?>
</div>
<?php endif; ?>
