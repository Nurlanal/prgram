<div class="page-actions">
  <nav class="tabs">
    <?php foreach (['' => 'All', 'pending' => 'Pending', 'approved' => 'Approved', 'spam' => 'Spam'] as $k => $label): ?>
      <a class="<?= $status === $k ? 'active' : '' ?>" href="<?= e(url('/admin/comments', array_filter(['status' => $k, 'q' => $q]))) ?>"><?= e($label) ?> <em><?= (int) $counts[$k === '' ? 'all' : $k] ?></em></a>
    <?php endforeach; ?>
  </nav>
  <form method="get" class="inline"><?php if ($status): ?><input type="hidden" name="status" value="<?= e($status) ?>"><?php endif; ?><input class="input" type="search" name="q" value="<?= e($q) ?>" placeholder="Search comments…"></form>
</div>
<?php if (!$rows): ?>
  <div class="panel empty-sm">No comments here.</div>
<?php else: ?>
<form method="post" action="<?= e(url('/admin/comments/bulk')) ?>" id="bulk-comments"><?= csrf_field() ?>
  <div class="bulk-bar">
    <label class="check"><input type="checkbox" data-check-all> Select all</label>
    <select class="input input-sm" name="bulk_action" required><option value="">Bulk actions</option><option value="approved">Approve</option><option value="pending">Unapprove</option><option value="spam">Mark as spam</option><option value="delete">Delete</option></select>
    <button class="btn btn-light btn-sm" data-confirm-bulk>Apply</button>
  </div>
</form>
<div class="comment-admin-list">
  <?php foreach ($rows as $c): ?>
    <article class="ca-item status-<?= e($c['status']) ?>">
      <input type="checkbox" name="ids[]" value="<?= (int) $c['id'] ?>" form="bulk-comments" aria-label="Select comment">
      <div class="ca-main">
        <div class="ca-head">
          <strong><?= e($c['author_name']) ?></strong><?php if ($c['is_admin']): ?> <span class="badge badge-blue">You</span><?php endif; ?>
          <?php if ($c['author_email']): ?><a class="muted small" href="mailto:<?= e($c['author_email']) ?>"><?= e($c['author_email']) ?></a><?php endif; ?>
          <span class="muted small"><?= e($c['ip_address']) ?> · <?= e(format_date($c['created_at'], 'd M Y H:i')) ?></span>
          <?= status_badge($c['status']) ?>
        </div>
        <p class="ca-post small">On <a href="<?= e(url('/post/' . $c['post_slug'])) ?>#comment-<?= (int) $c['id'] ?>" target="_blank"><?= e($c['post_title']) ?></a><?php if ($c['parent_author']): ?> · reply to <?= e($c['parent_author']) ?><?php endif; ?></p>
        <p class="ca-text"><?= nl2br(e($c['content'])) ?></p>
        <div class="ca-actions">
          <?php foreach (['approved' => 'Approve', 'pending' => 'Unapprove', 'spam' => 'Spam'] as $st => $label): if ($c['status'] === $st) continue; ?>
            <form method="post" action="<?= e(url('/admin/comments/' . (int) $c['id'] . '/status')) ?>" class="inline"><?= csrf_field() ?><input type="hidden" name="status" value="<?= $st ?>"><button class="link"><?= $label ?></button></form>
          <?php endforeach; ?>
          <button type="button" class="link" data-toggle-reply="<?= (int) $c['id'] ?>">Reply</button>
          <form method="post" action="<?= e(url('/admin/comments/' . (int) $c['id'] . '/delete')) ?>" class="inline"><?= csrf_field() ?><button class="link danger-text" data-confirm="Delete this comment permanently?">Delete</button></form>
        </div>
        <form method="post" action="<?= e(url('/admin/comments/' . (int) $c['id'] . '/reply')) ?>" class="ca-reply" id="reply-<?= (int) $c['id'] ?>" hidden>
          <?= csrf_field() ?>
          <textarea class="input" name="content" rows="3" required maxlength="3000" placeholder="Write your reply…"></textarea>
          <button class="btn btn-primary btn-sm">Publish reply</button>
        </form>
      </div>
    </article>
  <?php endforeach; ?>
</div>
<?php require VIEW_PATH . '/admin/partials/pager.php'; ?>
<?php endif; ?>
