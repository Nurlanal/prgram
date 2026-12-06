<form method="post" action="<?= e(url('/admin/settings')) ?>" class="settings-form">
  <?= csrf_field() ?>
  <section class="panel">
    <h2 class="panel-title"><?= __('Website') ?></h2>
    <div class="field-row">
      <label class="field"><?= __('Website name') ?><input class="input" name="site_name" required maxlength="120" value="<?= e($s['site_name']) ?>"></label>
      <label class="field"><?= __('Tagline') ?><input class="input" name="site_tagline" maxlength="160" value="<?= e($s['site_tagline']) ?>"></label>
    </div>
    <label class="field"><?= __('Website description') ?><textarea class="input" name="site_description" rows="2" maxlength="320"><?= e($s['site_description']) ?></textarea></label>
    <label class="field"><?= __('Website URL') ?><input class="input" type="url" name="site_url" required value="<?= e($s['site_url']) ?>"><small class="muted"><?= __('Used for canonical links, sitemap and social sharing.') ?></small></label>
    <div class="field-row">
      <div class="field"><span class="field-label"><?= __('Logo') ?></span><?php $name = 'site_logo'; $media = $logo; $type = 'image'; $label = __('Choose logo'); $valueMode = 'path'; require VIEW_PATH . '/admin/partials/media-field.php'; ?><small class="muted"><?= __('Leave empty to show the website name as text.') ?></small></div>
      <div class="field"><span class="field-label"><?= __('Favicon') ?></span><?php $name = 'site_favicon'; $media = $favicon; $type = 'image'; $label = __('Choose favicon'); $valueMode = 'path'; require VIEW_PATH . '/admin/partials/media-field.php'; ?><small class="muted"><?= __('Square PNG, at least 192×192.') ?></small></div>
    </div>
    <div class="field-row">
      <label class="field"><?= __('Default language') ?><select class="input" name="site_language"><?php foreach (App\Core\Lang::LOCALES as $code => $name): ?><option value="<?= e($code) ?>"<?= $s['site_language'] === $code ? ' selected' : '' ?>><?= e($name) ?></option><?php endforeach; ?></select><small class="muted"><?= __('Visitors can switch the language from the menu; their choice is remembered.') ?></small></label>
      <label class="field"><?= __('Time zone') ?><select class="input" name="timezone"><?php foreach (DateTimeZone::listIdentifiers() as $z): ?><option value="<?= e($z) ?>"<?= $z === $s['timezone'] ? ' selected' : '' ?>><?= e($z) ?></option><?php endforeach; ?></select></label>
      <label class="field"><?= __('Date format') ?><select class="input" name="date_format"><?php foreach (['d M Y', 'd.m.Y', 'Y-m-d', 'M j, Y', 'j F Y'] as $f): ?><option value="<?= e($f) ?>"<?= $s['date_format'] === $f ? ' selected' : '' ?>><?= e(date($f)) ?></option><?php endforeach; ?></select></label>
    </div>
  </section>

  <section class="panel">
    <h2 class="panel-title"><?= __('Homepage &amp; reading') ?></h2>
    <div class="field-row">
      <label class="field"><?= __('Posts per page') ?><input class="input" type="number" name="posts_per_page" min="1" max="50" value="<?= (int) $s['posts_per_page'] ?>"></label>
      <label class="field"><?= __('Homepage layout') ?><select class="input" name="homepage_layout"><option value="feed"<?= $s['homepage_layout'] === 'feed' ? ' selected' : '' ?>><?= __('Feed — one large card per row') ?></option><option value="grid"<?= $s['homepage_layout'] === 'grid' ? ' selected' : '' ?>><?= __('Grid — two cards per row on wide screens') ?></option></select></label>
    </div>
    <label class="check"><input type="checkbox" name="show_stories" value="1"<?= $s['show_stories'] === '1' ? ' checked' : '' ?>> <?= __('Show stories on homepage') ?></label>
    <label class="check"><input type="checkbox" name="comments_enabled" value="1"<?= $s['comments_enabled'] === '1' ? ' checked' : '' ?>> <?= __('Enable comments') ?></label>
    <label class="check"><input type="checkbox" name="comments_moderation" value="1"<?= $s['comments_moderation'] === '1' ? ' checked' : '' ?>> <?= __('Hold new comments for moderation') ?></label>
  </section>

  <section class="panel">
    <h2 class="panel-title"><?= __('Contact information') ?></h2>
    <div class="field-row">
      <label class="field"><?= __('E-mail') ?><input class="input" type="email" name="contact_email" maxlength="190" value="<?= e($s['contact_email']) ?>"></label>
      <label class="field"><?= __('Phone') ?><input class="input" name="contact_phone" maxlength="40" value="<?= e($s['contact_phone']) ?>"></label>
    </div>
    <label class="field"><?= __('Address') ?><input class="input" name="contact_address" maxlength="255" value="<?= e($s['contact_address']) ?>"></label>
  </section>

  <section class="panel">
    <h2 class="panel-title"><?= __('Website social links') ?></h2>
    <p class="muted small"><?= __('Used for structured data (sameAs). Personal profile links are edited under Profile.') ?></p>
    <div class="field-grid">
      <?php foreach (social_networks() as $k => $label): ?>
        <label class="field"><?= e($label) ?><input class="input" type="url" name="social_<?= e($k) ?>" value="<?= e($social[$k] ?? '') ?>" placeholder="https://"></label>
      <?php endforeach; ?>
    </div>
  </section>

  <section class="panel">
    <h2 class="panel-title"><?= __('Footer') ?></h2>
    <label class="field"><?= __('Footer text') ?><textarea class="input" name="footer_text" rows="2" maxlength="1000"><?= e($s['footer_text']) ?></textarea></label>
    <label class="field"><?= __('Copyright') ?><input class="input" name="copyright_text" maxlength="255" value="<?= e($s['copyright_text']) ?>"></label>
  </section>

  <section class="panel">
    <h2 class="panel-title"><?= __('Uploads &amp; advanced') ?></h2>
    <div class="field-row">
      <label class="field"><?= __('Max image size (MB)') ?><input class="input" type="number" name="upload_max_image_mb" min="1" max="100" value="<?= (int) $s['upload_max_image_mb'] ?>"></label>
      <label class="field"><?= __('Max video size (MB)') ?><input class="input" type="number" name="upload_max_video_mb" min="1" max="2048" value="<?= (int) $s['upload_max_video_mb'] ?>"><small class="muted"><?= __('Server limit:') ?> <?= e((string) ini_get('upload_max_filesize')) ?> <?= __('/ post') ?> <?= e((string) ini_get('post_max_size')) ?></small></label>
    </div>
    <label class="field"><?= __('Analytics code') ?> <small class="muted"><?= __('(e.g. Google Analytics snippet, inserted in &lt;head&gt;)') ?></small><textarea class="input mono" name="analytics_code" rows="3"><?= e($s['analytics_code']) ?></textarea></label>
    <label class="check"><input type="checkbox" name="maintenance_mode" value="1"<?= $s['maintenance_mode'] === '1' ? ' checked' : '' ?>> <?= __('Maintenance mode (visitors see a maintenance page; you stay signed in)') ?></label>
  </section>
  <div class="sticky-save"><button class="btn btn-primary" type="submit"><?= __('Save settings') ?></button></div>
</form>
