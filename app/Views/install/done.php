<h1><?= __('Installation complete 🎉') ?></h1>
<p class="lead"><?= __(':site is ready.', ['site' => e($site['name'])]) ?></p>
<ul class="log">
  <?php foreach ($log as [$msg, $ok]): ?><li class="<?= $ok ? 'ok' : 'fail' ?>"><?= $ok ? '✓' : '✕' ?> <?= e($msg) ?></li><?php endforeach; ?>
</ul>
<div class="note"><?= __('Sign in with the username :username and the password you just chose. The installer is now locked and cannot be run again.', ['username' => '<strong>' . e($username) . '</strong>']) ?></div>
<div class="actions">
  <a class="btn btn-ghost" href="<?= e(url('/')) ?>"><?= __('View website') ?></a>
  <a class="btn" href="<?= e(url('/admin/login')) ?>"><?= __('Go to admin panel →') ?></a>
</div>
