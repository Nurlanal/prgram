<header class="page-head">
  <span class="eyebrow" lang="en"><?= e($kind) ?></span>
  <h1><?= e($heading) ?></h1>
  <?php if (!empty($subheading)): ?><p><?= e($subheading) ?></p><?php endif; ?>
  <p class="muted small"><?= (int) $total ?> <?= $total === 1 ? 'post' : 'posts' ?></p>
</header>
<?php $emptyIcon = $kind === 'Likes' ? 'heart' : 'file'; require __DIR__ . '/partials/feed.php'; ?>
