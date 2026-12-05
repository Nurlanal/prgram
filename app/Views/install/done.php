<h1>Installation complete 🎉</h1>
<p class="lead"><?= e($site['name']) ?> is ready.</p>
<ul class="log">
  <?php foreach ($log as [$msg, $ok]): ?><li class="<?= $ok ? 'ok' : 'fail' ?>"><?= $ok ? '✓' : '✕' ?> <?= e($msg) ?></li><?php endforeach; ?>
</ul>
<div class="note">Sign in with the username <strong><?= e($username) ?></strong> and the password you just chose. The installer is now locked and cannot be run again.</div>
<div class="actions">
  <a class="btn btn-ghost" href="<?= e(url('/')) ?>">View website</a>
  <a class="btn" href="<?= e(url('/admin/login')) ?>">Go to admin panel →</a>
</div>
