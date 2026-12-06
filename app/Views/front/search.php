<header class="page-head">
  <span class="eyebrow"><?= __('Search') ?></span>
  <h1><?= $q !== '' ? __('Results for “:q”', ['q' => e($q)]) : __('Search posts') ?></h1>
</header>
<form class="search-form" action="<?= e(url('/search')) ?>" method="get" role="search">
  <div class="search-field"><?= icon('search') ?><input type="search" name="q" value="<?= e($q) ?>" placeholder="<?= __('Search…') ?>" maxlength="100" aria-label="<?= __('Search query') ?>"></div>
  <div class="search-filters">
    <label><span class="sr-only"><?= __('Search in') ?></span>
      <select name="in">
        <option value="all"<?= $in === 'all' ? ' selected' : '' ?>><?= __('Title &amp; content') ?></option>
        <option value="title"<?= $in === 'title' ? ' selected' : '' ?>><?= __('Title only') ?></option>
        <option value="content"<?= $in === 'content' ? ' selected' : '' ?>><?= __('Content only') ?></option>
      </select>
    </label>
    <label><span class="sr-only"><?= __('Category') ?></span>
      <select name="category">
        <option value=""><?= __('All categories') ?></option>
        <?php foreach ($categories as $c): ?><option value="<?= e($c['slug']) ?>"<?= $category && $category['id'] == $c['id'] ? ' selected' : '' ?>><?= e($c['name']) ?></option><?php endforeach; ?>
      </select>
    </label>
    <?php if ($tag): ?><input type="hidden" name="tag" value="<?= e($tag['slug']) ?>"><span class="chip active">#<?= e($tag['name']) ?> <a href="<?= e(url('/search', array_filter(['q' => $q, 'in' => $in, 'category' => $category['slug'] ?? '']))) ?>" aria-label="<?= __('Remove tag filter') ?>">×</a></span><?php endif; ?>
    <button class="btn btn-dark" type="submit"><?= __('Search') ?></button>
  </div>
</form>
<?php if ($q !== '' || $category || $tag): ?><p class="muted small result-count"><?= e($total === 1 ? __('1 result') : __(':n results', ['n' => (int) $total])) ?></p><?php endif; ?>
<?php $emptyIcon = 'search'; $emptyText = $q !== '' ? __('No posts matched your search. Try different keywords.') : __('Type something to search.'); require __DIR__ . '/partials/feed.php'; ?>
