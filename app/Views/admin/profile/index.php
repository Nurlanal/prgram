<form method="post" action="<?= e(url('/admin/profile')) ?>" class="settings-form">
  <?= csrf_field() ?>
  <div class="grid-side">
    <section class="panel">
      <h2 class="panel-title"><?= __('Images') ?></h2>
      <div class="field"><span class="field-label"><?= __('Profile photo') ?></span><?php $name = 'avatar'; $media = $avatar; $type = 'image'; $label = __('Choose photo'); $valueMode = 'path'; require VIEW_PATH . '/admin/partials/media-field.php'; ?></div>
      <div class="field"><span class="field-label"><?= __('Cover image') ?></span><?php $name = 'cover'; $media = $cover; $type = 'image'; $label = __('Choose cover (wide)'); $valueMode = 'path'; require VIEW_PATH . '/admin/partials/media-field.php'; ?></div>
      <label class="check"><input type="checkbox" name="is_verified" value="1"<?= (int) $me['is_verified'] ? ' checked' : '' ?>> <?= __('Show verified badge') ?></label>
      <a class="btn btn-light btn-sm" href="<?= e(url('/profile')) ?>" target="_blank"><?= icon('external') ?> <?= __('View public profile') ?></a>
    </section>
    <section class="panel">
      <h2 class="panel-title"><?= __('About you') ?></h2>
      <label class="field"><?= __('Full name') ?><input class="input" name="full_name" required maxlength="120" value="<?= e($me['full_name']) ?>"></label>
      <div class="field-row">
        <label class="field"><?= __('Username') ?><input class="input" name="username" required maxlength="60" pattern="[A-Za-z0-9_.\-]{3,60}" value="<?= e($me['username']) ?>"></label>
        <label class="field"><?= __('E-mail') ?><input class="input" type="email" name="email" required maxlength="190" value="<?= e($me['email']) ?>"></label>
      </div>
      <label class="field"><?= __('Short biography') ?><textarea class="input" name="bio" rows="4" maxlength="1000" data-counter="300"><?= e($me['bio']) ?></textarea></label>
      <h3 class="panel-title"><?= __('Social media') ?></h3>
      <div class="field-grid">
        <?php foreach (social_networks() as $k => $label): ?>
          <label class="field"><?= e($label) ?><input class="input" type="url" name="social_<?= e($k) ?>" value="<?= e($social[$k] ?? '') ?>" placeholder="https://"></label>
        <?php endforeach; ?>
      </div>
      <label class="field"><?= __('Current password') ?> <small class="muted"><?= __('(only required to change username or e-mail)') ?></small><input class="input" type="password" name="current_password" autocomplete="current-password"></label>
      <div class="form-actions"><button class="btn btn-primary"><?= __('Save profile') ?></button></div>
    </section>
  </div>
</form>
