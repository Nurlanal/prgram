<?php if ($page['status'] !== 'published'): ?><div class="preview-bar">Preview — this page is a <strong>draft</strong>. <a href="<?= e(url('/admin/pages/' . (int) $page['id'] . '/edit')) ?>">Edit</a></div><?php endif; ?>
<article class="article">
  <header class="article-head"><h1><?= e($page['title']) ?></h1></header>
  <?php if ($featured): ?><figure class="article-hero"><?= img_tag($featured, '(min-width: 900px) 760px, 100vw', '', true) ?></figure><?php endif; ?>
  <div class="prose"><?= $page['content'] ?></div>
  <?php if (is_admin()): ?><p><a class="btn btn-soft btn-sm" href="<?= e(url('/admin/pages/' . (int) $page['id'] . '/edit')) ?>"><?= icon('edit') ?> Edit page</a></p><?php endif; ?>
</article>
