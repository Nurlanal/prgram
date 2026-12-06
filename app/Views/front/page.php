<?php if ($page['status'] !== 'published'): ?><div class="preview-bar"><?= __('Preview — this page is a :status.', ['status' => '<strong>' . __('draft') . '</strong>']) ?> <a href="<?= e(url('/admin/pages/' . (int) $page['id'] . '/edit')) ?>"><?= __('Edit') ?></a></div><?php endif; ?>
<article class="article">
  <header class="article-head"><h1><?= e($page['title']) ?></h1></header>
  <?php if ($featured): ?><figure class="article-hero"><?= img_tag($featured, '(min-width: 900px) 760px, 100vw', '', true) ?></figure><?php endif; ?>
  <div class="prose"><?= $page['content'] ?></div>
  <?php if (is_admin()): ?><p><a class="btn btn-soft btn-sm" href="<?= e(url('/admin/pages/' . (int) $page['id'] . '/edit')) ?>"><?= icon('edit') ?> <?= __('Edit page') ?></a></p><?php endif; ?>
</article>
