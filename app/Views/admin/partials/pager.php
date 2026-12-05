<?php if ($pages > 1): $qs = $_GET; ?>
<nav class="pager" aria-label="Pagination">
  <?php if ($page > 1): $qs['page'] = $page - 1; ?><a class="btn btn-light btn-sm" href="?<?= e(http_build_query($qs)) ?>">← Prev</a><?php endif; ?>
  <span class="muted small">Page <?= (int) $page ?> of <?= (int) $pages ?></span>
  <?php if ($page < $pages): $qs['page'] = $page + 1; ?><a class="btn btn-light btn-sm" href="?<?= e(http_build_query($qs)) ?>">Next →</a><?php endif; ?>
</nav>
<?php endif; ?>
