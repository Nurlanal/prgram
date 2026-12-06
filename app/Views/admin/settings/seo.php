<form method="post" action="<?= e(url('/admin/seo')) ?>" class="settings-form">
  <?= csrf_field() ?>
  <section class="panel">
    <h2 class="panel-title"><?= __('Search appearance') ?></h2>
    <label class="field"><?= __('Title format') ?><input class="input" name="seo_title_format" maxlength="120" value="<?= e($s['seo_title_format']) ?>"><small class="muted"><?= __('Use {title} and {site}. Example: “{title} — {site}”.') ?></small></label>
    <label class="field"><?= __('Default meta description') ?><textarea class="input" name="seo_default_description" rows="2" maxlength="320" data-counter="160"><?= e($s['seo_default_description']) ?></textarea></label>
    <div class="field"><span class="field-label"><?= __('Default social share image (Open Graph)') ?></span><?php $name = 'seo_default_image'; $media = $ogImage; $type = 'image'; $label = __('Choose image (1200×630)'); $valueMode = 'path'; require VIEW_PATH . '/admin/partials/media-field.php'; ?></div>
    <label class="field"><?= __('X / Twitter handle') ?><span class="input-group"><em>@</em><input class="input" name="seo_twitter_handle" maxlength="40" value="<?= e($s['seo_twitter_handle']) ?>"></span></label>
  </section>
  <section class="panel">
    <h2 class="panel-title"><?= __('Webmaster verification') ?></h2>
    <label class="field"><?= __('Google Search Console code') ?><input class="input" name="seo_google_verification" value="<?= e($s['seo_google_verification']) ?>" placeholder="<?= __('content value of google-site-verification') ?>"></label>
    <label class="field"><?= __('Bing Webmaster code') ?><input class="input" name="seo_bing_verification" value="<?= e($s['seo_bing_verification']) ?>"></label>
  </section>
  <section class="panel">
    <h2 class="panel-title"><?= __('Indexing') ?></h2>
    <p class="small">Sitemap: <a href="<?= e(abs_url('/sitemap.xml')) ?>" target="_blank"><?= e(abs_url('/sitemap.xml')) ?></a> · robots.txt: <a href="<?= e(abs_url('/robots.txt')) ?>" target="_blank"><?= e(abs_url('/robots.txt')) ?></a> · RSS: <a href="<?= e(abs_url('/feed')) ?>" target="_blank"><?= e(abs_url('/feed')) ?></a></p>
    <p class="muted small"><?= __('The sitemap updates automatically whenever you publish or edit content.') ?></p>
    <label class="check"><input type="checkbox" name="seo_sitemap_pages" value="1"<?= $s['seo_sitemap_pages'] === '1' ? ' checked' : '' ?>> <?= __('Include pages in sitemap') ?></label>
    <label class="check"><input type="checkbox" name="seo_sitemap_categories" value="1"<?= $s['seo_sitemap_categories'] === '1' ? ' checked' : '' ?>> <?= __('Include categories in sitemap') ?></label>
    <label class="check"><input type="checkbox" name="seo_sitemap_tags" value="1"<?= $s['seo_sitemap_tags'] === '1' ? ' checked' : '' ?>> <?= __('Include tags in sitemap') ?></label>
    <label class="field"><?= __('Extra robots.txt rules') ?><textarea class="input mono" name="seo_robots_extra" rows="3" maxlength="2000" placeholder="<?= __('Disallow: /private') ?>"><?= e($s['seo_robots_extra']) ?></textarea></label>
    <label class="check danger-text"><input type="checkbox" name="seo_noindex" value="1"<?= $s['seo_noindex'] === '1' ? ' checked' : '' ?>> <?= __('Discourage search engines from indexing this site') ?></label>
  </section>
  <div class="sticky-save"><button class="btn btn-primary"><?= __('Save SEO settings') ?></button></div>
</form>
