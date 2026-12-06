<div class="grid-side">
  <section class="panel">
    <h2 class="panel-title"><?= $edit ? __('Edit category') : __('Add new category') ?></h2>
    <form method="post" action="<?= e(url('/admin/categories/save')) ?>" class="form">
      <?= csrf_field() ?>
      <input type="hidden" name="id" value="<?= e($edit['id'] ?? '') ?>">
      <label class="field"><?= __('Name') ?><input class="input" name="name" required maxlength="120" value="<?= e($edit['name'] ?? '') ?>" data-slug-source></label>
      <label class="field"><?= __('Slug (URL)') ?><input class="input" name="slug" maxlength="150" value="<?= e($edit['slug'] ?? '') ?>" data-slug-target placeholder="<?= __('auto') ?>"><small class="muted"><?= e(abs_url('/category/')) ?>…</small></label>
      <label class="field"><?= __('Parent') ?>
        <select class="input" name="parent_id"><option value=""><?= __('— None —') ?></option>
          <?php foreach ($rows as $r): if ($edit && $r['id'] == $edit['id']) continue; ?><option value="<?= (int) $r['id'] ?>"<?= ($edit['parent_id'] ?? null) == $r['id'] ? ' selected' : '' ?>><?= e($r['name']) ?></option><?php endforeach; ?>
        </select>
      </label>
      <label class="field"><?= __('Description') ?><textarea class="input" name="description" rows="3" maxlength="2000"><?= e($edit['description'] ?? '') ?></textarea></label>
      <label class="field"><?= __('Order') ?><input class="input" type="number" name="sort_order" value="<?= (int) ($edit['sort_order'] ?? 0) ?>"></label>
      <details class="details"><summary><?= __('SEO') ?></summary>
        <label class="field"><?= __('SEO title') ?><input class="input" name="seo_title" maxlength="190" value="<?= e($edit['seo_title'] ?? '') ?>"></label>
        <label class="field"><?= __('SEO description') ?><textarea class="input" name="seo_description" rows="2" maxlength="320"><?= e($edit['seo_description'] ?? '') ?></textarea></label>
      </details>
      <div class="form-actions">
        <button class="btn btn-primary" type="submit"><?= $edit ? __('Update category') : __('Add category') ?></button>
        <?php if ($edit): ?><a class="btn btn-light" href="<?= e(url('/admin/categories')) ?>"><?= __('Cancel') ?></a><?php endif; ?>
      </div>
    </form>
  </section>
  <section class="panel">
    <h2 class="panel-title"><?= __('All categories') ?> <span class="muted small">(<?= count($rows) ?>)</span></h2>
    <?php if (!$rows): ?><p class="muted"><?= __('No categories yet.') ?></p><?php else: ?>
    <div class="table-wrap"><table class="table">
      <thead><tr><th><?= __('Name') ?></th><th><?= __('Slug') ?></th><th class="num"><?= __('Posts') ?></th><th></th></tr></thead>
      <tbody>
      <?php foreach ($rows as $r): ?>
        <tr>
          <td><strong><?= e($r['name']) ?></strong><?php if ($r['parent_name']): ?><br><small class="muted">↳ <?= e($r['parent_name']) ?></small><?php endif; ?><?php if ($r['description']): ?><br><small class="muted"><?= e(text_excerpt($r['description'], 80)) ?></small><?php endif; ?></td>
          <td class="small"><a href="<?= e(url('/category/' . $r['slug'])) ?>" target="_blank"><?= e($r['slug']) ?></a></td>
          <td class="num"><a href="<?= e(url('/admin/posts', ['category' => $r['id']])) ?>"><?= (int) $r['post_count'] ?></a></td>
          <td class="nowrap">
            <a class="icon-btn sm" href="<?= e(url('/admin/categories/' . (int) $r['id'] . '/edit')) ?>" aria-label="<?= __('Edit') ?>"><?= icon('edit') ?></a>
            <form method="post" action="<?= e(url('/admin/categories/' . (int) $r['id'] . '/delete')) ?>" class="inline"><?= csrf_field() ?><button class="icon-btn sm danger-text" data-confirm="<?= __('Delete this category? Posts will become uncategorized.') ?>" aria-label="<?= __('Delete') ?>"><?= icon('trash') ?></button></form>
          </td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table></div>
    <?php endif; ?>
  </section>
</div>
