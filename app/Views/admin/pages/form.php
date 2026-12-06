<form method="post" action="<?= e(url('/admin/pages/save')) ?>" data-unsaved-guard>
  <?= csrf_field() ?>
  <input type="hidden" name="id" value="<?= e($page['id']) ?>">
  <div class="editor-layout">
    <div class="editor-main">
      <input class="title-input" name="title" value="<?= e($page['title']) ?>" placeholder="<?= __('Page title') ?>" required maxlength="255" data-slug-source aria-label="<?= __('Title') ?>">
      <div class="slug-row"><span class="muted small"><?= e(rtrim(abs_url('/'), '/')) ?>/</span><input class="slug-input" name="slug" value="<?= e($page['slug']) ?>" placeholder="<?= __('auto') ?>" maxlength="200" data-slug-target aria-label="<?= __('Slug') ?>"></div>
      <?php $editorName = 'content'; $editorValue = $page['content']; require VIEW_PATH . '/admin/partials/editor.php'; ?>
      <section class="panel">
        <h3 class="panel-title"><?= __('SEO') ?></h3>
        <label class="field"><?= __('SEO title') ?><input class="input" name="seo_title" maxlength="190" value="<?= e($page['seo_title']) ?>" data-counter="60"></label>
        <label class="field"><?= __('SEO description') ?><textarea class="input" name="seo_description" rows="2" maxlength="320" data-counter="160"><?= e($page['seo_description']) ?></textarea></label>
      </section>
    </div>
    <aside class="editor-side">
      <section class="panel">
        <h3 class="panel-title"><?= __('Publish') ?></h3>
        <label class="field"><?= __('Status') ?><select class="input" name="status"><option value="draft"<?= $page['status'] === 'draft' ? ' selected' : '' ?>><?= __('Draft') ?></option><option value="published"<?= $page['status'] === 'published' ? ' selected' : '' ?>><?= __('Published') ?></option></select></label>
        <button class="btn btn-primary btn-block" type="submit"><?= __('Save page') ?></button>
        <?php if ($page['id']): ?><a class="btn btn-light btn-block mt-8" href="<?= e(url('/' . $page['slug'])) ?>" target="_blank"><?= icon('eye') ?> <?= $page['status'] === 'published' ? __('View') : __('Preview') ?></a><?php endif; ?>
      </section>
      <section class="panel">
        <h3 class="panel-title"><?= __('Featured image') ?></h3>
        <?php $name = 'featured_media_id'; $media = $featured; $type = 'image'; $label = __('Set featured image'); $valueMode = 'id'; require VIEW_PATH . '/admin/partials/media-field.php'; ?>
      </section>
      <?php if ($page['id']): ?>
      <section class="panel"><button type="submit" form="del-page" class="btn btn-danger btn-block" data-confirm="<?= __('Delete this page?') ?>"><?= icon('trash') ?> <?= __('Delete page') ?></button></section>
      <?php endif; ?>
    </aside>
  </div>
</form>
<?php if ($page['id']): ?><form id="del-page" method="post" action="<?= e(url('/admin/pages/' . (int) $page['id'] . '/delete')) ?>" hidden><?= csrf_field() ?></form><?php endif; ?>
