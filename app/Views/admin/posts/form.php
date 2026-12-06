<?php
$isNew = !$post['id'];
$pubVal = $post['published_at'] ? date('Y-m-d\TH:i', strtotime($post['published_at'])) : '';
?>
<form method="post" action="<?= e(url('/admin/posts/save')) ?>" class="post-form" id="post-form" data-unsaved-guard>
  <?= csrf_field() ?>
  <input type="hidden" name="id" value="<?= e($post['id']) ?>">
  <div class="editor-layout">
    <div class="editor-main">
      <input class="title-input" name="title" value="<?= e($post['title']) ?>" placeholder="<?= __('Add title') ?>" required maxlength="255" data-slug-source aria-label="<?= __('Title') ?>">
      <div class="slug-row">
        <span class="muted small"><?= e(rtrim(abs_url('/post/'), '/')) ?>/</span>
        <input class="slug-input" name="slug" value="<?= e($post['slug']) ?>" placeholder="<?= __('auto-generated') ?>" maxlength="200" data-slug-target aria-label="<?= __('Slug') ?>">
        <?php if (!$isNew && $post['status'] === 'published'): ?><a class="small" href="<?= e(url('/post/' . $post['slug'])) ?>" target="_blank"><?= __('View ↗') ?></a><?php endif; ?>
      </div>

      <?php $editorName = 'content'; $editorValue = $post['content']; require VIEW_PATH . '/admin/partials/editor.php'; ?>

      <section class="panel">
        <h3 class="panel-title"><?= __('Short description') ?> <small class="muted"><?= __('(excerpt, shown on cards)') ?></small></h3>
        <textarea class="input" name="excerpt" rows="3" maxlength="1000" placeholder="<?= __('A short summary of the post…') ?>" data-counter="300"><?= e($post['excerpt']) ?></textarea>
      </section>

      <section class="panel">
        <h3 class="panel-title"><?= __('SEO') ?></h3>
        <div class="serp" data-serp>
          <div class="serp-url"><?= e(abs_url('/post/')) ?><span data-serp-slug><?= e($post['slug']) ?></span></div>
          <div class="serp-title" data-serp-title><?= e($post['seo_title'] ?: $post['title'] ?: __('Post title')) ?></div>
          <div class="serp-desc" data-serp-desc><?= e($post['seo_description'] ?: $post['excerpt'] ?: __('Meta description…')) ?></div>
        </div>
        <label class="field"><?= __('SEO title') ?><input class="input" name="seo_title" value="<?= e($post['seo_title']) ?>" maxlength="190" placeholder="<?= __('Defaults to post title') ?>" data-counter="60"></label>
        <label class="field"><?= __('SEO description') ?><textarea class="input" name="seo_description" rows="2" maxlength="320" placeholder="<?= __('Defaults to short description') ?>" data-counter="160"><?= e($post['seo_description']) ?></textarea></label>
      </section>
    </div>

    <aside class="editor-side">
      <section class="panel">
        <h3 class="panel-title"><?= __('Publish') ?></h3>
        <label class="field"><?= __('Status') ?>
          <select class="input" name="status" data-status>
            <option value="draft"<?= $post['status'] === 'draft' ? ' selected' : '' ?>><?= __('Draft') ?></option>
            <option value="published"<?= $post['status'] === 'published' ? ' selected' : '' ?>><?= __('Published') ?></option>
            <option value="scheduled"<?= $post['status'] === 'scheduled' ? ' selected' : '' ?>><?= __('Scheduled') ?></option>
          </select>
        </label>
        <label class="field"><?= __('Publication date') ?>
          <input class="input" type="datetime-local" name="published_at" value="<?= e($pubVal) ?>">
          <small class="muted"><?= __('Leave empty to publish now. A future date schedules the post.') ?></small>
        </label>
        <div class="publish-actions">
          <button type="submit" name="action" value="draft" class="btn btn-light"><?= __('Save draft') ?></button>
          <button type="submit" formaction="<?= e(url('/admin/posts/preview')) ?>" formtarget="_blank" class="btn btn-light" data-no-guard><?= icon('eye') ?> <?= __('Preview') ?></button>
        </div>
        <button type="submit" name="action" value="publish" class="btn btn-primary btn-block" data-publish-btn><?= $post['status'] === 'published' ? __('Update') : __('Publish') ?></button>
        <button type="submit" name="action" value="save" class="btn btn-light btn-block mt-8" title="<?= __('Keeps the selected status') ?>"><?= __('Save (keep status)') ?></button>
        <?php if (!$isNew): ?>
          <p class="muted small meta-lines">
            <?= __('Created') ?> <?= e(format_date($post['created_at'], 'd M Y H:i')) ?><br><?= __('Updated') ?> <?= e(time_ago($post['updated_at'])) ?><br>
            <?= icon('eye') ?> <?= __(':n views', ['n' => (int) $post['views_count']]) ?> · <?= icon('heart') ?> <?= __(':n likes', ['n' => (int) $post['likes_count']]) ?> · <?= icon('message') ?> <?= (int) $post['comments_count'] ?>
          </p>
        <?php endif; ?>
      </section>

      <section class="panel">
        <h3 class="panel-title"><?= __('Format') ?></h3>
        <div class="seg">
          <label><input type="radio" name="post_format" value="standard"<?= $post['post_format'] !== 'video' ? ' checked' : '' ?> data-format> <?= __('Standard') ?></label>
          <label><input type="radio" name="post_format" value="video"<?= $post['post_format'] === 'video' ? ' checked' : '' ?> data-format> <?= __('Video') ?></label>
        </div>
        <div data-video-fields<?= $post['post_format'] === 'video' ? '' : ' hidden' ?>>
          <p class="small muted"><?= __('Upload a video or paste a YouTube/Vimeo link.') ?></p>
          <?php $name = 'video_media_id'; $media = $video; $type = 'video'; $label = __('Select video'); $valueMode = 'id'; require VIEW_PATH . '/admin/partials/media-field.php'; ?>
          <label class="field"><?= __('or video URL') ?><input class="input" type="url" name="video_url" value="<?= e($post['video_url']) ?>" placeholder="https://youtube.com/watch?v=…"></label>
        </div>
      </section>

      <section class="panel">
        <h3 class="panel-title"><?= __('Featured image') ?></h3>
        <?php $name = 'featured_media_id'; $media = $featured; $type = 'image'; $label = __('Set featured image'); $valueMode = 'id'; require VIEW_PATH . '/admin/partials/media-field.php'; ?>
      </section>

      <section class="panel">
        <h3 class="panel-title"><?= __('Category') ?></h3>
        <select class="input" name="category_id">
          <option value=""><?= __('— None —') ?></option>
          <?php foreach ($categories as $c): ?><option value="<?= (int) $c['id'] ?>"<?= (int) $post['category_id'] === (int) $c['id'] ? ' selected' : '' ?>><?= e($c['name']) ?></option><?php endforeach; ?>
        </select>
        <a class="small" href="<?= e(url('/admin/categories')) ?>" target="_blank"><?= __('+ Manage categories') ?></a>
      </section>

      <section class="panel">
        <h3 class="panel-title"><?= __('Tags') ?></h3>
        <div class="tag-input" data-tag-input>
          <div class="tag-chips" data-tag-chips></div>
          <input class="input" type="text" placeholder="<?= __('Add tag and press Enter') ?>" data-tag-entry list="tag-suggest" autocomplete="off">
          <datalist id="tag-suggest"></datalist>
          <input type="hidden" name="tags" value="<?= e($tags) ?>" data-tag-value>
        </div>
        <small class="muted"><?= __('Separate with Enter or comma.') ?></small>
      </section>

      <section class="panel">
        <h3 class="panel-title"><?= __('Options') ?></h3>
        <label class="check"><input type="checkbox" name="allow_comments" value="1"<?= (int) $post['allow_comments'] ? ' checked' : '' ?>> <?= __('Allow comments') ?></label>
        <label class="check"><input type="checkbox" name="is_pinned" value="1"<?= (int) $post['is_pinned'] ? ' checked' : '' ?>> <?= __('Pin to top of homepage') ?></label>
      </section>

      <?php if (!$isNew): ?>
        <section class="panel">
          <button type="submit" form="dup-form" class="btn btn-light btn-block"><?= icon('copy') ?> <?= __('Duplicate') ?></button>
          <button type="submit" form="delete-form" class="btn btn-danger btn-block mt-8" data-confirm="<?= __('Delete this post permanently?') ?>"><?= icon('trash') ?> <?= __('Delete post') ?></button>
        </section>
      <?php endif; ?>
    </aside>
  </div>
</form>
<?php if (!$isNew): ?>
  <form id="delete-form" method="post" action="<?= e(url('/admin/posts/' . (int) $post['id'] . '/delete')) ?>" hidden><?= csrf_field() ?></form>
  <form id="dup-form" method="post" action="<?= e(url('/admin/posts/' . (int) $post['id'] . '/duplicate')) ?>" hidden><?= csrf_field() ?></form>
<?php endif; ?>
