<?php
$s = $state['site'] ?? [];
$guessUrl = App\Core\Request::origin() . App\Core\Request::basePath();
$tz = $s['timezone'] ?? 'Asia/Baku';
?>
<h1><?= __('Website configuration') ?></h1>
<?php if (!empty($state['db']['version'])): ?><p class="ok-line"><?= __('✓ Connected to MySQL') ?> <?= e($state['db']['version']) ?></p><?php endif; ?>
<form method="post" action="<?= e(url('/install', ['step' => 'site'])) ?>">
  <?= csrf_field() ?>
  <label><?= __('Website name') ?><input name="site_name" required maxlength="120" value="<?= e($s['name'] ?? 'nurlan.az') ?>"></label>
  <label><?= __('Website URL') ?><input name="site_url" type="url" required value="<?= e($s['url'] ?? $guessUrl) ?>"><small><?= __('Use https:// if SSL is enabled.') ?></small></label>
  <label><?= __('Website description') ?><textarea name="site_description" rows="3" maxlength="320" placeholder="<?= __('A short description shown to visitors and search engines') ?>"><?= e($s['description'] ?? '') ?></textarea></label>
  <label><?= __('Time zone') ?>
    <select name="timezone">
      <?php foreach (DateTimeZone::listIdentifiers() as $z): ?>
        <option value="<?= e($z) ?>" <?= $z === $tz ? 'selected' : '' ?>><?= e($z) ?></option>
      <?php endforeach; ?>
    </select>
  </label>
  <div class="actions">
    <a class="btn btn-ghost" href="<?= e(url('/install', ['step' => 'database'])) ?>"><?= __('← Back') ?></a>
    <button type="submit" class="btn"><?= __('Continue →') ?></button>
  </div>
</form>
