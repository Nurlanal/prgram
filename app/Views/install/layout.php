<!DOCTYPE html>
<html lang="<?= e(locale()) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title><?= __('Install · nurlan.az') ?></title>
<link rel="stylesheet" href="<?= asset('assets/css/install.css') ?>">
</head>
<body>
<main class="wiz">
  <div class="wiz-brand"><span class="logo-dot"></span> nurlan.az <small><?= __('installer') ?></small><?php require VIEW_PATH . '/shared/lang-switch.php'; ?></div>
  <?php $labels = ['welcome' => __('Welcome'), 'requirements' => __('Server'), 'database' => __('Database'), 'site' => __('Website'), 'admin' => __('Administrator'), 'done' => __('Finish')];
  $idx = array_search($step, $steps, true); ?>
  <ol class="wiz-steps">
    <?php foreach ($steps as $i => $s): ?>
      <li class="<?= $i < $idx ? 'done' : ($i === $idx ? 'current' : '') ?>"><span><?= $i + 1 ?></span><em><?= e($labels[$s] ?? $s) ?></em></li>
    <?php endforeach; ?>
  </ol>
  <section class="wiz-card">
    <?php if (!empty($errors)): ?>
      <div class="alert alert-error" role="alert">
        <?php foreach ($errors as $err): ?><p><?= e($err) ?></p><?php endforeach; ?>
      </div>
    <?php endif; ?>
    <?= $content ?>
  </section>
  <p class="wiz-foot">nurlan.az CMS v<?= e(APP_VERSION) ?> · PHP <?= e(PHP_VERSION) ?></p>
</main>
<script>
document.querySelectorAll('[data-toggle-pass]').forEach(function(b){b.addEventListener('click',function(){var i=document.getElementById(b.dataset.togglePass);i.type=i.type==='password'?'text':'password';b.textContent=i.type==='password'?<?= json_encode(__('Show'), JSON_HEX_TAG) ?>:<?= json_encode(__('Hide'), JSON_HEX_TAG) ?>;});});
document.querySelectorAll('form').forEach(function(f){f.addEventListener('submit',function(){var b=f.querySelector('button[type=submit]');if(b){b.disabled=true;b.dataset.label=b.textContent;b.textContent=<?= json_encode(__('Please wait…'), JSON_HEX_TAG) ?>;}});});
</script>
</body>
</html>
