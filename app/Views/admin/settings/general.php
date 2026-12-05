<form method="post" action="<?= e(url('/admin/settings')) ?>" class="settings-form">
  <?= csrf_field() ?>
  <section class="panel">
    <h2 class="panel-title">Website</h2>
    <div class="field-row">
      <label class="field">Website name<input class="input" name="site_name" required maxlength="120" value="<?= e($s['site_name']) ?>"></label>
      <label class="field">Tagline<input class="input" name="site_tagline" maxlength="160" value="<?= e($s['site_tagline']) ?>"></label>
    </div>
    <label class="field">Website description<textarea class="input" name="site_description" rows="2" maxlength="320"><?= e($s['site_description']) ?></textarea></label>
    <label class="field">Website URL<input class="input" type="url" name="site_url" required value="<?= e($s['site_url']) ?>"><small class="muted">Used for canonical links, sitemap and social sharing.</small></label>
    <div class="field-row">
      <div class="field"><span class="field-label">Logo</span><?php $name = 'site_logo'; $media = $logo; $type = 'image'; $label = 'Choose logo'; $valueMode = 'path'; require VIEW_PATH . '/admin/partials/media-field.php'; ?><small class="muted">Leave empty to show the website name as text.</small></div>
      <div class="field"><span class="field-label">Favicon</span><?php $name = 'site_favicon'; $media = $favicon; $type = 'image'; $label = 'Choose favicon'; $valueMode = 'path'; require VIEW_PATH . '/admin/partials/media-field.php'; ?><small class="muted">Square PNG, at least 192×192.</small></div>
    </div>
    <div class="field-row">
      <label class="field">Language code<input class="input" name="site_language" maxlength="10" value="<?= e($s['site_language']) ?>" placeholder="az"></label>
      <label class="field">Time zone<select class="input" name="timezone"><?php foreach (DateTimeZone::listIdentifiers() as $z): ?><option value="<?= e($z) ?>"<?= $z === $s['timezone'] ? ' selected' : '' ?>><?= e($z) ?></option><?php endforeach; ?></select></label>
      <label class="field">Date format<select class="input" name="date_format"><?php foreach (['d M Y', 'd.m.Y', 'Y-m-d', 'M j, Y', 'j F Y'] as $f): ?><option value="<?= e($f) ?>"<?= $s['date_format'] === $f ? ' selected' : '' ?>><?= e(date($f)) ?></option><?php endforeach; ?></select></label>
    </div>
  </section>

  <section class="panel">
    <h2 class="panel-title">Homepage &amp; reading</h2>
    <div class="field-row">
      <label class="field">Posts per page<input class="input" type="number" name="posts_per_page" min="1" max="50" value="<?= (int) $s['posts_per_page'] ?>"></label>
      <label class="field">Homepage layout<select class="input" name="homepage_layout"><option value="feed"<?= $s['homepage_layout'] === 'feed' ? ' selected' : '' ?>>Feed — one large card per row</option><option value="grid"<?= $s['homepage_layout'] === 'grid' ? ' selected' : '' ?>>Grid — two cards per row on wide screens</option></select></label>
    </div>
    <label class="check"><input type="checkbox" name="show_stories" value="1"<?= $s['show_stories'] === '1' ? ' checked' : '' ?>> Show stories on homepage</label>
    <label class="check"><input type="checkbox" name="comments_enabled" value="1"<?= $s['comments_enabled'] === '1' ? ' checked' : '' ?>> Enable comments</label>
    <label class="check"><input type="checkbox" name="comments_moderation" value="1"<?= $s['comments_moderation'] === '1' ? ' checked' : '' ?>> Hold new comments for moderation</label>
  </section>

  <section class="panel">
    <h2 class="panel-title">Contact information</h2>
    <div class="field-row">
      <label class="field">E-mail<input class="input" type="email" name="contact_email" maxlength="190" value="<?= e($s['contact_email']) ?>"></label>
      <label class="field">Phone<input class="input" name="contact_phone" maxlength="40" value="<?= e($s['contact_phone']) ?>"></label>
    </div>
    <label class="field">Address<input class="input" name="contact_address" maxlength="255" value="<?= e($s['contact_address']) ?>"></label>
  </section>

  <section class="panel">
    <h2 class="panel-title">Website social links</h2>
    <p class="muted small">Used for structured data (sameAs). Personal profile links are edited under Profile.</p>
    <div class="field-grid">
      <?php foreach (social_networks() as $k => $label): ?>
        <label class="field"><?= e($label) ?><input class="input" type="url" name="social_<?= e($k) ?>" value="<?= e($social[$k] ?? '') ?>" placeholder="https://"></label>
      <?php endforeach; ?>
    </div>
  </section>

  <section class="panel">
    <h2 class="panel-title">Footer</h2>
    <label class="field">Footer text<textarea class="input" name="footer_text" rows="2" maxlength="1000"><?= e($s['footer_text']) ?></textarea></label>
    <label class="field">Copyright<input class="input" name="copyright_text" maxlength="255" value="<?= e($s['copyright_text']) ?>"></label>
  </section>

  <section class="panel">
    <h2 class="panel-title">Uploads &amp; advanced</h2>
    <div class="field-row">
      <label class="field">Max image size (MB)<input class="input" type="number" name="upload_max_image_mb" min="1" max="100" value="<?= (int) $s['upload_max_image_mb'] ?>"></label>
      <label class="field">Max video size (MB)<input class="input" type="number" name="upload_max_video_mb" min="1" max="2048" value="<?= (int) $s['upload_max_video_mb'] ?>"><small class="muted">Server limit: <?= e((string) ini_get('upload_max_filesize')) ?> / post <?= e((string) ini_get('post_max_size')) ?></small></label>
    </div>
    <label class="field">Analytics code <small class="muted">(e.g. Google Analytics snippet, inserted in &lt;head&gt;)</small><textarea class="input mono" name="analytics_code" rows="3"><?= e($s['analytics_code']) ?></textarea></label>
    <label class="check"><input type="checkbox" name="maintenance_mode" value="1"<?= $s['maintenance_mode'] === '1' ? ' checked' : '' ?>> Maintenance mode (visitors see a maintenance page; you stay signed in)</label>
  </section>
  <div class="sticky-save"><button class="btn btn-primary" type="submit">Save settings</button></div>
</form>
