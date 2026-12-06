<header class="page-head">
  <span class="eyebrow"><?= e(__($kind)) ?></span>
  <h1><?= e($heading) ?></h1>
  <?php if (!empty($subheading)): ?><p><?= e($subheading) ?></p><?php endif; ?>
  <p class="muted small"><?= $total === 1 ? __('1 post') : __(':n posts', ['n' => (int) $total]) ?></p>
</header>
<?php $emptyIcon = $kind === 'Likes' ? 'heart' : 'file'; require __DIR__ . '/partials/feed.php'; ?>
