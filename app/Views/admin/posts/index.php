<div class="page-actions">
  <nav class="tabs">
    <?php foreach (['' => 'All', 'published' => 'Published', 'draft' => 'Drafts', 'scheduled' => 'Scheduled'] as $k => $label): ?>
      <a class="<?= $status === $k ? 'active' : '' ?>" href="<?= e(url('/admin/posts', array_filter(['status' => $k, 'q' => $q, 'category' => $cat ?: null]))) ?>"><?= e($label) ?> <em><?= (int) $counts[$k === '' ? 'all' : $k] ?></em></a>
    <?php endforeach; ?>
  </nav>
  <a class="btn btn-primary" href="<?= e(url('/admin/posts/new')) ?>"><?= icon('plus') ?> Add new post</a>
</div>
<form class="filters" method="get" action="<?= e(url('/admin/posts')) ?>">
  <?php if ($status): ?><input type="hidden" name="status" value="<?= e($status) ?>"><?php endif; ?>
  <input class="input" type="search" name="q" value="<?= e($q) ?>" placeholder="Search posts…">
  <select class="input" name="category"><option value="">All categories</option><?php foreach ($categories as $c): ?><option value="<?= (int) $c['id'] ?>"<?= $cat == $c['id'] ? ' selected' : '' ?>><?= e($c['name']) ?></option><?php endforeach; ?></select>
  <select class="input" name="sort">
    <?php foreach (['' => 'Last modified', 'date' => 'Publish date', 'views' => 'Most viewed', 'likes' => 'Most liked', 'title' => 'Title A–Z'] as $k => $label): ?><option value="<?= e($k) ?>"<?= ($_GET['sort'] ?? '') === $k ? ' selected' : '' ?>><?= e($label) ?></option><?php endforeach; ?>
  </select>
  <button class="btn btn-light" type="submit">Filter</button>
</form>

<?php if (!$posts): ?>
  <div class="panel empty-sm"><?= $q || $status || $cat ? 'No posts match your filters.' : 'No posts yet.' ?> <a href="<?= e(url('/admin/posts/new')) ?>">Write a post →</a></div>
<?php else: ?>
<form method="post" action="<?= e(url('/admin/posts/bulk')) ?>" data-bulk-form>
  <?= csrf_field() ?>
  <div class="bulk-bar">
    <select class="input input-sm" name="bulk_action" required>
      <option value="">Bulk actions</option><option value="publish">Publish</option><option value="draft">Move to drafts</option><option value="delete">Delete</option>
    </select>
    <button class="btn btn-light btn-sm" type="submit" data-confirm-bulk>Apply</button>
    <span class="muted small"><?= (int) $total ?> posts</span>
  </div>
  <div class="table-wrap">
  <table class="table">
    <thead><tr><th class="w-check"><input type="checkbox" data-check-all aria-label="Select all"></th><th>Title</th><th class="hide-sm">Category</th><th class="hide-sm">Tags</th><th>Status</th><th class="hide-sm num">Stats</th><th class="hide-sm">Date</th><th></th></tr></thead>
    <tbody>
    <?php foreach ($posts as $p): $thumb = $p['fm_file_path'] ? media_src(['file_path' => $p['fm_file_path'], 'sizes' => $p['fm_sizes']], 'thumb') : ''; ?>
      <tr>
        <td><input type="checkbox" name="ids[]" value="<?= (int) $p['id'] ?>" aria-label="Select"></td>
        <td>
          <div class="cell-title">
            <?php if ($thumb): ?><img src="<?= e($thumb) ?>" alt="" width="44" height="44" loading="lazy"><?php else: ?><span class="thumb-ph"><?= icon($p['post_format'] === 'video' ? 'film' : 'file') ?></span><?php endif; ?>
            <span>
              <a href="<?= e(url('/admin/posts/' . (int) $p['id'] . '/edit')) ?>" class="strong"><?= e($p['title']) ?></a><?php if ($p['is_pinned']): ?> <span class="badge badge-blue">Pinned</span><?php endif; ?>
              <span class="row-actions">
                <a href="<?= e(url('/admin/posts/' . (int) $p['id'] . '/edit')) ?>">Edit</a>
                <a href="<?= e(url('/admin/posts/' . (int) $p['id'] . '/preview')) ?>" target="_blank">Preview</a>
                <?php if ($p['status'] === 'published'): ?><a href="<?= e(url('/post/' . $p['slug'])) ?>" target="_blank">View</a><?php endif; ?>
                <button type="submit" form="dup-<?= (int) $p['id'] ?>" class="link">Duplicate</button>
                <button type="submit" form="del-<?= (int) $p['id'] ?>" class="link danger-text" data-confirm="Delete this post permanently?">Delete</button>
              </span>
            </span>
          </div>
        </td>
        <td class="hide-sm"><?= e($p['category_name'] ?? '—') ?></td>
        <td class="hide-sm small"><?= e(implode(', ', array_column($tagsMap[(int) $p['id']] ?? [], 'name')) ?: '—') ?></td>
        <td><?= status_badge($p['status']) ?></td>
        <td class="hide-sm num small nowrap"><?= icon('eye') ?> <?= number_short($p['views_count']) ?> <?= icon('heart') ?> <?= number_short($p['likes_count']) ?> <?= icon('message') ?> <?= number_short($p['comments_count']) ?></td>
        <td class="hide-sm small nowrap"><?= $p['published_at'] ? e(format_date($p['published_at'], 'd M Y H:i')) : '<span class="muted">' . e(time_ago($p['updated_at'])) . '</span>' ?></td>
        <td class="nowrap"><a class="icon-btn sm" href="<?= e(url('/admin/posts/' . (int) $p['id'] . '/edit')) ?>" aria-label="Edit"><?= icon('edit') ?></a></td>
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
