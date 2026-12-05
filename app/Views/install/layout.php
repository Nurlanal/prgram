<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Install · nurlan.az</title>
<link rel="stylesheet" href="<?= asset('assets/css/install.css') ?>">
</head>
<body>
<main class="wiz">
  <div class="wiz-brand"><span class="logo-dot"></span> nurlan.az <small>installer</small></div>
  <?php $labels = ['welcome' => 'Welcome', 'requirements' => 'Server', 'database' => 'Database', 'site' => 'Website', 'admin' => 'Administrator', 'done' => 'Finish'];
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
document.querySelectorAll('[data-toggle-pass]').forEach(function(b){b.addEventListener('click',function(){var i=document.getElementById(b.dataset.togglePass);i.type=i.type==='password'?'text':'password';b.textContent=i.type==='password'?'Show':'Hide';});});
document.querySelectorAll('form').forEach(function(f){f.addEventListener('submit',function(){var b=f.querySelector('button[type=submit]');if(b){b.disabled=true;b.dataset.label=b.textContent;b.textContent='Please wait…';}});});
</script>
</body>
</html>
