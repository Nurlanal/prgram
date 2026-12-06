<?php $cats = App\Models\Taxonomy::categories(true); ?>
<h1 class="sr-only"><?= e(setting('site_name')) ?></h1>
<?php if (!empty($stories)): ?>
<section class="stories" aria-label="<?= __('Stories') ?>">
  <div class="stories-track">
    <?php foreach ($stories as $i => $s): ?>
      <button type="button" class="story" data-story-index="<?= $i ?>" data-story-id="<?= (int) $s['id'] ?>" aria-label="<?= e(__('View story: :title', ['title' => $s['title']])) ?>">
        <span class="story-ring">
          <?php if ($s['thumb']): ?><img src="<?= e($s['thumb']) ?>" alt="" width="68" height="68" loading="<?= $i < 5 ? 'eager' : 'lazy' ?>">
          <?php else: ?><video src="<?= e($s['src']) ?>#t=0.5" muted playsinline preload="metadata" aria-hidden="true"></video><?php endif; ?>
          <?php if ($s['is_new']): ?><em class="story-badge"><?= __('New') ?></em><?php endif; ?>
        </span>
        <span class="story-name"><?= e($s['title']) ?></span>
      </button>
    <?php endforeach; ?>
  </div>
  <script type="application/json" id="stories-data"><?= json_encode($stories, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
</section>
<?php endif; ?>

<?php if (count($cats) > 1): ?>
<nav class="chips chips-scroll" aria-label="<?= __('Categories') ?>">
  <a class="chip active" href="<?= e(url('/')) ?>"><?= __('All') ?></a>
  <?php foreach ($cats as $c): ?><a class="chip" href="<?= e(url('/category/' . $c['slug'])) ?>"><?= e($c['name']) ?></a><?php endforeach; ?>
</nav>
<?php endif; ?>

<?php $feedQuery = ['home' => 1]; $emptyText = __('Nothing published yet. Check back soon!'); require __DIR__ . '/partials/feed.php'; ?>
