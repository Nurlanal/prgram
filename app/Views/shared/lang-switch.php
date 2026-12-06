<?php
/** Interface language switcher: links that set the language cookie and return here. */
$langClass = $langClass ?? 'lang-switch';
?>
<div class="<?= e($langClass) ?>" role="group" aria-label="<?= e(__('Language')) ?>">
  <?php foreach (App\Core\Lang::LOCALES as $code => $name): ?>
    <a href="<?= e(lang_url($code)) ?>" hreflang="<?= e($code) ?>" lang="<?= e($code) ?>" title="<?= e($name) ?>"<?= locale() === $code ? ' class="active" aria-current="true"' : '' ?> rel="nofollow"><?= e(strtoupper($code)) ?><span><?= e($name) ?></span></a>
  <?php endforeach; ?>
</div>
