<!DOCTYPE html>
<html lang="<?= e(locale()) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title><?= e($title) ?> · <?= e(setting('site_name')) ?></title>
<link rel="stylesheet" href="<?= asset('assets/css/admin.css') ?>">
</head>
<body class="auth-body">
<main class="auth-wrap">
  <a class="auth-brand" href="<?= e(url('/')) ?>"><span class="logo-dot"></span><?= e(setting('site_name')) ?></a>
  <section class="auth-card">
    <?php foreach (flashes() as $f): ?><div class="alert alert-<?= e($f['type']) ?>"><?= e($f['message']) ?></div><?php endforeach; ?>
    <?= $content ?>
  </section>
  <p class="auth-foot"><a href="<?= e(url('/')) ?>"><?= __('← Back to website') ?></a></p>
  <?php require VIEW_PATH . '/shared/lang-switch.php'; ?>
</main>
<script>document.querySelectorAll('form').forEach(function(f){f.addEventListener('submit',function(){var b=f.querySelector('button[type=submit]');if(b){setTimeout(function(){b.disabled=true},0)}})});
document.querySelectorAll('[data-toggle-pass]').forEach(function(b){b.addEventListener('click',function(){var i=document.getElementById(b.dataset.togglePass);i.type=i.type==='password'?'text':'password';b.textContent=i.type==='password'?<?= json_encode(__('Show'), JSON_HEX_TAG) ?>:<?= json_encode(__('Hide'), JSON_HEX_TAG) ?>})});</script>
</body>
</html>
