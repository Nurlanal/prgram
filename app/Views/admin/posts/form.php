<?php
$isNew = !$post['id'];
$pubVal = $post['published_at'] ? date('Y-m-d\TH:i', strtotime($post['published_at'])) : '';
?>
<form method="post" action="<?= e(url('/admin/posts/save')) ?>" class="post-form" id="post-form" data-unsaved-guard>
  <?= csrf_field() ?>
  <input type="hidden" name="id" value="<?= e($post['id']) ?>">
  <div class="editor-layout">
    <div class="editor-main">
      <input class="title-input" name="title" value="<?= e($post['title']) ?>" placeholder="Add title" required maxlength="255" data-slug-source aria-label="Title">
      <div class="slug-row">
        <span class="muted small"><?= e(rtrim(abs_url('/post/'), '/')) ?>/</span>
        <input class="slug-input" name="slug" value="<?= e($post['slug']) ?>" placeholder="auto-generated" maxlength="200" data-slug-target aria-label="Slug">
        <?php if (!$isNew && $post['status'] === 'published'): ?><a class="small" href="<?= e(url('/post/' . $post['slug'])) ?>" target="_blank">View ↗</a><?php endif; ?>
      </div>

      <?php $editorName = 'content'; $editorValue = $post['content']; require VIEW_PATH . '/admin/partials/editor.php'; ?>

      <section class="panel">
        <h3 class="panel-title">Short description <small class="muted">(excerpt, shown on cards)</small></h3>
        <textarea class="input" name="excerpt" rows="3" maxlength="1000" placeholder="A short summary of the post…" data-counter="300"><?= e($post['excerpt']) ?></textarea>
      </section>

      <section class="panel">
        <h3 class="panel-title">SEO</h3>
        <div class="serp" data-serp>
          <div class="serp-url"><?= e(abs_url('/post/')) ?><span data-serp-slug><?= e($post['slug']) ?></span></div>
          <div class="serp-title" data-serp-title><?= e($post['seo_title'] ?: $post['title'] ?: 'Post title') ?></div>
          <div class="serp-desc" data-serp-desc><?= e($post['seo_description'] ?: $post['excerpt'] ?: 'Meta description…') ?></div>
        </div>
        <label class="field">SEO title<input class="input" name="seo_title" value="<?= e($post['seo_title']) ?>" maxlength="190" placeholder="Defaults to post title" data-counter="60"></label>
        <label class="field">SEO description<textarea class="input" name="seo_description" rows="2" maxlength="320" placeholder="Defaults to short description" data-counter="160"><?= e($post['seo_description']) ?></textarea></label>
      </section>
    </div>

    <aside class="editor-side">
      <section class="panel">
        <h3 class="panel-title">Publish</h3>
        <label class="field">Status
          <select class="input" name="status" data-status>
            <option value="draft"<?= $post['status'] === 'draft' ? ' selected' : '' ?>>Draft</option>
            <option value="published"<?= $post['status'] === 'published' ? ' selected' : '' ?>>Published</option>
            <option value="scheduled"<?= $post['status'] === 'scheduled' ? ' selected' : '' ?>>Scheduled</option>
          </select>
        </label>
        <label class="field">Publication date
          <input class="input" type="datetime-local" name="published_at" value="<?= e($pubVal) ?>">
          <small class="muted">Leave empty to publish now. A future date schedules the post.</small>
        </label>
        <div class="publish-actions">
          <button type="submit" name="action" value="draft" class="btn btn-light">Save draft</button>
          <button type="submit" formaction="<?= e(url('/admin/posts/preview')) ?>" formtarget="_blank" class="btn btn-light" data-no-guard><?= icon('eye') ?> Preview</button>
        </div>
        <button type="submit" name="action" value="publish" class="btn btn-primary btn-block" data-publish-btn><?= $post['status'] === 'published' ? 'Update' : 'Publish' ?></button>
        <button type="submit" name="action" value="save" class="btn btn-light btn-block mt-8" title="Keeps the selected status">Save (keep status)</button>
        <?php if (!$isNew): ?>
          <p class="muted small meta-lines">
            Created <?= e(format_date($post['created_at'], 'd M Y H:i')) ?><br>Updated <?= e(time_ago($post['updated_at'])) ?><br>
            <?= icon('eye') ?> <?= (int) $post['views_count'] ?> views · <?= icon('heart') ?> <?= (int) $post['likes_count'] ?> likes · <?= icon('message') ?> <?= (int) $post['comments_count'] ?>
          </p>
        <?php endif; ?>
      </section>

      <section class="panel">
        <h3 class="panel-title">Format</h3>
        <div class="seg">
          <label><input type="radio" name="post_format" value="standard"<?= $post['post_format'] !== 'video' ? ' checked' : '' ?> data-format> Standard</label>
          <label><input type="radio" name="post_format" value="video"<?= $post['post_format'] === 'video' ? ' checked' : '' ?> data-format> Video</label>
        </div>
        <div data-video-fields<?= $post['post_format'] === 'video' ? '' : ' hidden' ?>>
          <p class="small muted">Upload a video or paste a YouTube/Vimeo link.</p>
          <?php $name = 'video_media_id'; $media = $video; $type = 'video'; $label = 'Select video'; $valueMode = 'id'; require VIEW_PATH . '/admin/partials/media-field.php'; ?>
          <label class="field">or video URL<input class="input" type="url" name="video_url" value="<?= e($post['video_url']) ?>" placeholder="https://youtube.com/watch?v=…"></label>
        </div>
      </section>

      <section class="panel">
        <h3 class="panel-title">Featured image</h3>
        <?php $name = 'featured_media_id'; $media = $featured; $type = 'image'; $label = 'Set featured image'; $valueMode = 'id'; require VIEW_PATH . '/admin/partials/media-field.php'; ?>
      </section>

      <section class="panel">
        <h3 class="panel-title">Category</h3>
        <select class="input" name="category_id">
          <option value="">— None —</option>
          <?php foreach ($categories as $c): ?><option value="<?= (int) $c['id'] ?>"<?= (int) $post['category_id'] === (int) $c['id'] ? ' selected' : '' ?>><?= e($c['name']) ?></option><?php endforeach; ?>
        </select>
        <a class="small" href="<?= e(url('/admin/categories')) ?>" target="_blank">+ Manage categories</a>
      </section>

      <section class="panel">
        <h3 class="panel-title">Tags</h3>
        <div class="tag-input" data-tag-input>
          <div class="tag-chips" data-tag-chips></div>
          <input class="input" type="text" placeholder="Add tag and press Enter" data-tag-entry list="tag-suggest" autocomplete="off">
          <datalist id="tag-suggest"></datalist>
          <input type="hidden" name="tags" value="<?= e($tags) ?>" data-tag-value>
        </div>
        <small class="muted">Separate with Enter or comma.</small>
      </section>

      <section class="panel">
        <h3 class="panel-title">Options</h3>
        <label class="check"><input type="checkbox" name="allow_comments" value="1"<?= (int) $post['allow_comments'] ? ' checked' : '' ?>> Allow comments</label>
        <label class="check"><input type="checkbox" name="is_pinned" value="1"<?= (int) $post['is_pinned'] ? ' checked' : '' ?>> Pin to top of homepage</label>
      </section>

      <?php if (!$isNew): ?>
        <section class="panel">
          <button type="submit" form="dup-form" class="btn btn-light btn-block"><?= icon('copy') ?> Duplicate</button>
          <button type="submit" form="delete-form" class="btn btn-danger btn-block mt-8" data-confirm="Delete this post permanently?"><?= icon('trash') ?> Delete post</button>
        </section>
      <?php endif; ?>
    </aside>
  </div>
</form>
<?php if (!$isNew): ?>
  <form id="delete-form" method="post" action="<?= e(url('/admin/posts/' . (int) $post['id'] . '/delete')) ?>" hidden><?= csrf_field() ?></form>
  <form id="dup-form" method="post" action="<?= e(url('/admin/posts/' . (int) $post['id'] . '/duplicate')) ?>" hidden><?= csrf_field() ?></form>
<?php endif; ?>
