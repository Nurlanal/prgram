<?php if (!$posts): ?>
  <div class="empty">
    <div class="empty-ico"><?= icon($emptyIcon ?? 'file') ?></div>
    <p><?= e($emptyText ?? __('No posts yet.')) ?></p>
    <?php if (is_admin()): ?><a class="btn btn-dark" href="<?= e(url('/admin/posts/new')) ?>"><?= icon('plus') ?> <?= __('Write a post') ?></a><?php endif; ?>
  </div>
<?php else: ?>
  <div class="feed" id="feed">
    <?php foreach ($posts as $i => $post): ?>
      <?= App\Core\View::fetch('front/partials/card', ['post' => $post, 'tags' => $tagsMap[(int) $post['id']] ?? [], 'liked' => in_array((int) $post['id'], $likedIds, true), 'eager' => $i === 0 && $page === 1]) ?>
    <?php endforeach; ?>
  </div>
  <?php require __DIR__ . '/pagination.php'; ?>
<?php endif; ?>
