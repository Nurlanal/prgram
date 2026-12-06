<div class="page-actions">
  <nav class="tabs">
    <?php foreach (['' => __('All'), 'published' => __('Published'), 'draft' => __('Drafts'), 'scheduled' => __('Scheduled')] as $k => $label): ?>
      <a class="<?= $status === $k ? 'active' : '' ?>" href="<?= e(url('/admin/posts', array_filter(['status' => $k, 'q' => $q, 'category' => $cat ?: null]))) ?>"><?= e($label) ?> <em><?= (int) $counts[$k === '' ? 'all' : $k] ?></em></a>
    <?php endforeach; ?>
  </nav>
  <a class="btn btn-primary" href="<?= e(url('/admin/posts/new')) ?>"><?= icon('plus') ?> <?= __('Add new post') ?></a>
</div>
<form class="filters" method="get" action="<?= e(url('/admin/posts')) ?>">
  <?php if ($status): ?><input type="hidden" name="status" value="<?= e($status) ?>"><?php endif; ?>
  <input class="input" type="search" name="q" value="<?= e($q) ?>" placeholder="<?= __('Search posts…') ?>">
  <select class="input" name="category"><option value=""><?= __('All categories') ?></option><?php foreach ($categories as $c): ?><option value="<?= (int) $c['id'] ?>"<?= $cat == $c['id'] ? ' selected' : '' ?>><?= e($c['name']) ?></option><?php endforeach; ?></select>
  <select class="input" name="sort">
    <?php foreach (['' => __('Last modified'), 'date' => __('Publish date'), 'views' => __('Most viewed'), 'likes' => __('Most liked'), 'title' => __('Title A–Z')] as $k => $label): ?><option value="<?= e($k) ?>"<?= ($_GET['sort'] ?? '') === $k ? ' selected' : '' ?>><?= e($label) ?></option><?php endforeach; ?>
  </select>
  <button class="btn btn-light" type="submit"><?= __('Filter') ?></button>
</form>

<?php if (!$posts): ?>
  <div class="panel empty-sm"><?= $q || $status || $cat ? __('No posts match your filters.') : __('No posts yet.') ?> <a href="<?= e(url('/admin/posts/new')) ?>"><?= __('Write a post →') ?></a></div>
<?php else: ?>
<form method="post" action="<?= e(url('/admin/posts/bulk')) ?>" data-bulk-form>
  <?= csrf_field() ?>
  <div class="bulk-bar">
    <select class="input input-sm" name="bulk_action" required>
      <option value=""><?= __('Bulk actions') ?></option><option value="publish"><?= __('Publish') ?></option><option value="draft"><?= __('Move to drafts') ?></option><option value="delete"><?= __('Delete') ?></option>
    </select>
    <button class="btn btn-light btn-sm" type="submit" data-confirm-bulk><?= __('Apply') ?></button>
    <span class="muted small"><?= __(':n posts', ['n' => (int) $total]) ?></span>
  </div>
  <div class="table-wrap">
  <table class="table">
    <thead><tr><th class="w-check"><input type="checkbox" data-check-all aria-label="<?= __('Select all') ?>"></th><th><?= __('Title') ?></th><th class="hide-sm"><?= __('Category') ?></th><th class="hide-sm"><?= __('Tags') ?></th><th><?= __('Status') ?></th><th class="hide-sm num"><?= __('Stats') ?></th><th class="hide-sm"><?= __('Date') ?></th><th></th></tr></thead>
    <tbody>
    <?php foreach ($posts as $p): $thumb = $p['fm_file_path'] ? media_src(['file_path' => $p['fm_file_path'], 'sizes' => $p['fm_sizes']], 'thumb') : ''; ?>
      <tr>
        <td><input type="checkbox" name="ids[]" value="<?= (int) $p['id'] ?>" aria-label="<?= __('Select') ?>"></td>
        <td>
          <div class="cell-title">
            <?php if ($thumb): ?><img src="<?= e($thumb) ?>" alt="" width="44" height="44" loading="lazy"><?php else: ?><span class="thumb-ph"><?= icon($p['post_format'] === 'video' ? 'film' : 'file') ?></span><?php endif; ?>
            <span>
              <a href="<?= e(url('/admin/posts/' . (int) $p['id'] . '/edit')) ?>" class="strong"><?= e($p['title']) ?></a><?php if ($p['is_pinned']): ?> <span class="badge badge-blue"><?= __('Pinned') ?></span><?php endif; ?>
              <span class="row-actions">
                <a href="<?= e(url('/admin/posts/' . (int) $p['id'] . '/edit')) ?>"><?= __('Edit') ?></a>
                <a href="<?= e(url('/admin/posts/' . (int) $p['id'] . '/preview')) ?>" target="_blank"><?= __('Preview') ?></a>
                <?php if ($p['status'] === 'published'): ?><a href="<?= e(url('/post/' . $p['slug'])) ?>" target="_blank"><?= __('View') ?></a><?php endif; ?>
                <button type="submit" form="dup-<?= (int) $p['id'] ?>" class="link"><?= __('Duplicate') ?></button>
                <button type="submit" form="del-<?= (int) $p['id'] ?>" class="link danger-text" data-confirm="<?= __('Delete this post permanently?') ?>"><?= __('Delete') ?></button>
              </span>
            </span>
          </div>
        </td>
        <td class="hide-sm"><?= e($p['category_name'] ?? '—') ?></td>
        <td class="hide-sm small"><?= e(implode(', ', array_column($tagsMap[(int) $p['id']] ?? [], 'name')) ?: '—') ?></td>
        <td><?= status_badge($p['status']) ?></td>
        <td class="hide-sm num small nowrap"><?= icon('eye') ?> <?= number_short($p['views_count']) ?> <?= icon('heart') ?> <?= number_short($p['likes_count']) ?> <?= icon('message') ?> <?= number_short($p['comments_count']) ?></td>
        <td class="hide-sm small nowrap"><?= $p['published_at'] ? e(format_date($p['published_at'], 'd M Y H:i')) : '<span class="muted">' . e(time_ago($p['updated_at'])) . '</span>' ?></td>
        <td class="nowrap"><a class="icon-btn sm" href="<?= e(url('/admin/posts/' . (int) $p['id'] . '/edit')) ?>" aria-label="<?= __('Edit') ?>"><?= icon('edit') ?></a></td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table>
  </div>
</form>
<?php foreach ($posts as $p): ?>
  <form id="del-<?= (int) $p['id'] ?>" method="post" action="<?= e(url('/admin/posts/' . (int) $p['id'] . '/delete')) ?>" hidden><?= csrf_field() ?></form>
  <form id="dup-<?= (int) $p['id'] ?>" method="post" action="<?= e(url('/admin/posts/' . (int) $p['id'] . '/duplicate')) ?>" hidden><?= csrf_field() ?></form>
<?php endforeach; ?>
<?php require VIEW_PATH . '/admin/partials/pager.php'; ?>
<?php endif; ?>
