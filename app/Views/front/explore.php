<header class="page-head">
  <span class="eyebrow"><?= __('Discover') ?></span>
  <h1><?= $activeCategory ? e($activeCategory['name']) : __('Explore') ?></h1>
</header>
<form class="search-field search-field-lg" action="<?= e(url('/search')) ?>" method="get" role="search">
  <?= icon('search') ?><input type="search" name="q" placeholder="<?= __('Search posts, topics, tags…') ?>" maxlength="100" aria-label="<?= __('Search') ?>">
</form>
<?php if ($categories): ?>
<nav class="chips chips-scroll" aria-label="<?= __('Filter by category') ?>">
  <a class="chip<?= !$activeCategory ? ' active' : '' ?>" href="<?= e(url('/explore')) ?>"><?= __('All') ?></a>
  <?php foreach ($categories as $c): ?><a class="chip<?= $activeCategory && $activeCategory['id'] == $c['id'] ? ' active' : '' ?>" href="<?= e(url('/explore', ['category' => $c['slug']])) ?>"><?= e($c['name']) ?> <small><?= (int) $c['post_count'] ?></small></a><?php endforeach; ?>
</nav>
<?php endif; ?>

<?php if ($popular): ?>
<section class="section">
  <div class="section-head"><h2><?= icon('trend') ?> <?= __('Popular') ?></h2></div>
  <div class="popular-list">
    <?php foreach ($popular as $i => $p): ?>
      <a class="pop-item" href="<?= e(post_url($p)) ?>">
        <span class="pop-rank"><?= $i + 1 ?></span>
        <?php if ($p['featured']): ?><img src="<?= e(media_src($p['featured'], 'thumb')) ?>" alt="" width="64" height="64" loading="lazy"><?php endif; ?>
        <span class="pop-text"><strong><?= e($p['title']) ?></strong><small><?= icon('eye') ?> <?= number_short($p['views_count']) ?> · <?= icon('heart') ?> <?= number_short($p['likes_count']) ?> · <?= e(time_ago($p['published_at'])) ?></small></span>
      </a>
    <?php endforeach; ?>
  </div>
</section>
<?php endif; ?>

<?php if ($videos): ?>
<section class="section">
  <div class="section-head"><h2><?= icon('film') ?> <?= __('Videos') ?></h2></div>
  <div class="tiles tiles-scroll"><?php foreach ($videos as $post): ?><?php require __DIR__ . '/partials/tile.php'; ?><?php endforeach; ?></div>
</section>
<?php endif; ?>

<?php if ($tags): ?>
<section class="section">
  <div class="section-head"><h2><?= icon('hash') ?> <?= __('Tags') ?></h2></div>
  <div class="chips"><?php foreach ($tags as $t): ?><a class="chip" href="<?= e(url('/tag/' . $t['slug'])) ?>">#<?= e($t['name']) ?> <small><?= (int) $t['post_count'] ?></small></a><?php endforeach; ?></div>
</section>
<?php endif; ?>

<section class="section">
  <div class="section-head"><h2><?= icon('sparkle') ?> <?= __('Latest') ?></h2></div>
  <?php if ($latest): ?>
    <div class="tiles" id="explore-grid"><?php foreach ($latest as $post): ?><?php require __DIR__ . '/partials/tile.php'; ?><?php endforeach; ?></div>
    <?php $page = 1; $pages = (int) ceil($latestTotal / 12); $layoutType = 'tile'; $target = '#explore-grid'; $feedQuery = $activeCategory ? ['category' => $activeCategory['slug']] : []; $hrefBase = url('/search'); $_GET = $activeCategory ? ['category' => $activeCategory['slug']] : []; require __DIR__ . '/partials/pagination.php'; ?>
  <?php else: ?>
    <div class="empty"><div class="empty-ico"><?= icon('compass') ?></div><p><?= __('No posts to explore yet.') ?></p></div>
  <?php endif; ?>
</section>
