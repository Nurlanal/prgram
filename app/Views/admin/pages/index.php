<div class="page-actions"><p class="muted"><?= __('Static pages such as About or Contact. Add them to a menu under Navigation Menus.') ?></p><a class="btn btn-primary" href="<?= e(url('/admin/pages/new')) ?>"><?= icon('plus') ?> <?= __('New page') ?></a></div>
<?php if (!$rows): ?><div class="panel empty-sm"><?= __('No pages yet.') ?> <a href="<?= e(url('/admin/pages/new')) ?>"><?= __('Create a page →') ?></a></div><?php else: ?>
<div class="table-wrap panel-flat"><table class="table">
  <thead><tr><th><?= __('Title') ?></th><th><?= __('URL') ?></th><th><?= __('Status') ?></th><th class="hide-sm"><?= __('Updated') ?></th><th></th></tr></thead>
  <tbody>
  <?php foreach ($rows as $p): ?>
    <tr>
      <td><a class="strong" href="<?= e(url('/admin/pages/' . (int) $p['id'] . '/edit')) ?>"><?= e($p['title']) ?></a></td>
      <td class="small"><a href="<?= e(url('/' . $p['slug'])) ?>" target="_blank">/<?= e($p['slug']) ?></a></td>
      <td><?= status_badge($p['status']) ?></td>
      <td class="hide-sm small"><?= e(time_ago($p['updated_at'])) ?></td>
      <td class="nowrap">
        <a class="icon-btn sm" href="<?= e(url('/admin/pages/' . (int) $p['id'] . '/edit')) ?>" aria-label="<?= __('Edit') ?>"><?= icon('edit') ?></a>
        <form method="post" action="<?= e(url('/admin/pages/' . (int) $p['id'] . '/delete')) ?>" class="inline"><?= csrf_field() ?><button class="icon-btn sm danger-text" data-confirm="<?= __('Delete this page?') ?>" aria-label="<?= __('Delete') ?>"><?= icon('trash') ?></button></form>
      </td>
    </tr>
  <?php endforeach; ?>
  </tbody>
</table></div>
<?php endif; ?>
