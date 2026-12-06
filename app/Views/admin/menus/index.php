<div class="grid-side">
  <section class="panel">
    <h2 class="panel-title"><?= $edit ? __('Edit menu item') : __('Add menu item') ?></h2>
    <form method="post" action="<?= e(url('/admin/menus/save')) ?>" class="form" data-menu-form>
      <?= csrf_field() ?>
      <input type="hidden" name="id" value="<?= e($edit['id'] ?? '') ?>">
      <label class="field"><?= __('Location') ?><select class="input" name="location"><?php foreach ($locations as $k => $l): ?><option value="<?= e($k) ?>"<?= ($edit['location'] ?? '') === $k ? ' selected' : '' ?>><?= e(__($l)) ?></option><?php endforeach; ?></select></label>
      <label class="field"><?= __('Label') ?><input class="input" name="label" required maxlength="120" value="<?= e($edit['label'] ?? '') ?>"></label>
      <label class="field"><?= __('URL') ?><input class="input" name="url" required maxlength="500" value="<?= e($edit['url'] ?? '') ?>" placeholder="<?= __('/about or https://…') ?>" data-menu-url></label>
      <label class="field"><?= __('Quick pick') ?>
        <select class="input" data-menu-pick>
          <option value=""><?= __('— Choose a page or section —') ?></option>
          <optgroup label="Sections"><option value="/|Home"><?= __('Home') ?></option><option value="/explore|Explore"><?= __('Explore') ?></option><option value="/likes|Likes"><?= __('Likes') ?></option><option value="/profile|Profile"><?= __('Profile') ?></option><option value="/search|Search"><?= __('Search') ?></option><option value="/feed|RSS"><?= __('RSS feed') ?></option><option value="/sitemap.xml|Sitemap"><?= __('Sitemap') ?></option></optgroup>
          <?php if ($pages): ?><optgroup label="Pages"><?php foreach ($pages as $p): ?><option value="/<?= e($p['slug']) ?>|<?= e($p['title']) ?>"><?= e($p['title']) ?></option><?php endforeach; ?></optgroup><?php endif; ?>
          <?php if ($categories): ?><optgroup label="Categories"><?php foreach ($categories as $c): ?><option value="/category/<?= e($c['slug']) ?>|<?= e($c['name']) ?>"><?= e($c['name']) ?></option><?php endforeach; ?></optgroup><?php endif; ?>
        </select>
      </label>
      <label class="check"><input type="checkbox" name="new_tab" value="1"<?= ($edit['target'] ?? '') === '_blank' ? ' checked' : '' ?>> <?= __('Open in new tab') ?></label>
      <div class="form-actions"><button class="btn btn-primary"><?= $edit ? __('Update item') : __('Add to menu') ?></button><?php if ($edit): ?><a class="btn btn-light" href="<?= e(url('/admin/menus')) ?>"><?= __('Cancel') ?></a><?php endif; ?></div>
    </form>
  </section>
  <div>
    <?php foreach ($locations as $loc => $label): ?>
      <section class="panel">
        <h2 class="panel-title"><?= e(__($label)) ?></h2>
        <?php if (!$items[$loc]): ?><p class="muted small"><?= __('No items.') ?></p><?php else: ?>
        <ul class="menu-list">
          <?php foreach ($items[$loc] as $i => $m): ?>
            <li>
              <span><strong><?= e($m['label']) ?></strong> <small class="muted"><?= e($m['url']) ?><?= $m['target'] === '_blank' ? ' ↗' : '' ?></small></span>
              <span class="nowrap">
                <form method="post" action="<?= e(url('/admin/menus/' . (int) $m['id'] . '/move')) ?>" class="inline"><?= csrf_field() ?><input type="hidden" name="dir" value="up"><button class="icon-btn sm" aria-label="<?= __('Move up') ?>"<?= $i === 0 ? ' disabled' : '' ?>>↑</button></form>
                <form method="post" action="<?= e(url('/admin/menus/' . (int) $m['id'] . '/move')) ?>" class="inline"><?= csrf_field() ?><input type="hidden" name="dir" value="down"><button class="icon-btn sm" aria-label="<?= __('Move down') ?>"<?= $i === count($items[$loc]) - 1 ? ' disabled' : '' ?>>↓</button></form>
                <a class="icon-btn sm" href="<?= e(url('/admin/menus', ['edit' => $m['id']])) ?>" aria-label="<?= __('Edit') ?>"><?= icon('edit') ?></a>
                <form method="post" action="<?= e(url('/admin/menus/' . (int) $m['id'] . '/delete')) ?>" class="inline"><?= csrf_field() ?><button class="icon-btn sm danger-text" data-confirm="<?= __('Remove this menu item?') ?>" aria-label="<?= __('Delete') ?>"><?= icon('trash') ?></button></form>
              </span>
            </li>
          <?php endforeach; ?>
        </ul>
        <?php endif; ?>
      </section>
    <?php endforeach; ?>
    <p class="muted small"><?= __('The bottom navigation (Home, Explore, Likes, Profile) is fixed for a consistent mobile experience.') ?></p>
  </div>
</div>
