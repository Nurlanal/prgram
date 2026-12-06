<?php if ($pages > 1): $qs = $_GET; ?>
<nav class="pager" aria-label="<?= __('Pagination') ?>">
  <?php if ($page > 1): $qs['page'] = $page - 1; ?><a class="btn btn-light btn-sm" href="?<?= e(http_build_query($qs)) ?>"><?= __('← Prev') ?></a><?php endif; ?>
  <span class="muted small"><?= __('Page :page of :pages', ['page' => (int) $page, 'pages' => (int) $pages]) ?></span>
  <?php if ($page < $pages): $qs['page'] = $page + 1; ?><a class="btn btn-light btn-sm" href="?<?= e(http_build_query($qs)) ?>"><?= __('Next →') ?></a><?php endif; ?>
</nav>
<?php endif; ?>
