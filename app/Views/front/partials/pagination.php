<?php
/** Progressive "load more" + numeric pagination fallback. */
$query = $feedQuery ?? [];
$layoutType = $layoutType ?? 'card';
$target = $target ?? '#feed';
if ($pages > 1):
    $qs = $_GET;
    unset($qs['page']);
    $hrefBase = $hrefBase ?? '';
?>
<nav class="pager" aria-label="Pagination">
  <?php if ($page < $pages): ?>
    <a class="btn btn-soft load-more" href="<?= e($hrefBase) ?>?<?= e(http_build_query($qs + ['page' => $page + 1])) ?>" data-load-more data-target="<?= e($target) ?>" data-query="<?= e(http_build_query($query + ['layout' => $layoutType])) ?>" data-next="<?= $page + 1 ?>">Load more</a>
  <?php endif; ?>
  <div class="pager-links">
    <?php if ($page > 1): ?><a href="<?= e($hrefBase) ?>?<?= e(http_build_query($qs + ['page' => $page - 1])) ?>" rel="prev" aria-label="Previous page"><?= icon('chev-left') ?></a><?php endif; ?>
    <span>Page <?= (int) $page ?> of <?= (int) $pages ?></span>
    <?php if ($page < $pages): ?><a href="<?= e($hrefBase) ?>?<?= e(http_build_query($qs + ['page' => $page + 1])) ?>" rel="next" aria-label="Next page"><?= icon('chev-right') ?></a><?php endif; ?>
  </div>
</nav>
<?php endif; ?>
