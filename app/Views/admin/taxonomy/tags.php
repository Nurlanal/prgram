<div class="grid-side">
  <section class="panel">
    <h2 class="panel-title"><?= $edit ? __('Edit tag') : __('Add new tag') ?></h2>
    <form method="post" action="<?= e(url('/admin/tags/save')) ?>" class="form">
      <?= csrf_field() ?>
      <input type="hidden" name="id" value="<?= e($edit['id'] ?? '') ?>">
      <label class="field"><?= __('Name') ?><input class="input" name="name" required maxlength="120" value="<?= e($edit['name'] ?? '') ?>" data-slug-source></label>
      <label class="field"><?= __('Slug') ?><input class="input" name="slug" maxlength="150" value="<?= e($edit['slug'] ?? '') ?>" data-slug-target placeholder="<?= __('auto') ?>"></label>
      <label class="field"><?= __('Description') ?><textarea class="input" name="description" rows="3" maxlength="2000"><?= e($edit['description'] ?? '') ?></textarea></label>
      <div class="form-actions">
        <button class="btn btn-primary" type="submit"><?= $edit ? __('Update tag') : __('Add tag') ?></button>
        <?php if ($edit): ?><a class="btn btn-light" href="<?= e(url('/admin/tags')) ?>"><?= __('Cancel') ?></a><?php endif; ?>
      </div>
    </form>
    <p class="muted small"><?= __('Tags can also be created directly in the post editor.') ?></p>
  </section>
  <section class="panel">
    <div class="panel-head"><h2 class="panel-title"><?= __('All tags') ?> <span class="muted small">(<?= count($rows) ?>)</span></h2>
      <form method="get" class="inline"><input class="input input-sm" type="search" name="q" value="<?= e($q) ?>" placeholder="<?= __('Search tags') ?>"></form></div>
    <?php if (!$rows): ?><p class="muted"><?= __('No tags found.') ?></p><?php else: ?>
    <div class="table-wrap"><table class="table">
      <thead><tr><th><?= __('Name') ?></th><th><?= __('Slug') ?></th><th class="num"><?= __('Posts') ?></th><th></th></tr></thead>
      <tbody>
      <?php foreach ($rows as $r): ?>
        <tr>
          <td><strong>#<?= e($r['name']) ?></strong></td>
          <td class="small"><a href="<?= e(url('/tag/' . $r['slug'])) ?>" target="_blank"><?= e($r['slug']) ?></a></td>
          <td class="num"><?= (int) $r['post_count'] ?></td>
          <td class="nowrap">
            <a class="icon-btn sm" href="<?= e(url('/admin/tags/' . (int) $r['id'] . '/edit')) ?>" aria-label="<?= __('Edit') ?>"><?= icon('edit') ?></a>
            <form method="post" action="<?= e(url('/admin/tags/' . (int) $r['id'] . '/delete')) ?>" class="inline"><?= csrf_field() ?><button class="icon-btn sm danger-text" data-confirm="<?= __('Delete this tag?') ?>" aria-label="<?= __('Delete') ?>"><?= icon('trash') ?></button></form>
          </td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table></div>
    <?php endif; ?>
  </section>
</div>
