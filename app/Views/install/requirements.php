<h1>Server requirements</h1>
<p class="lead">Required items must pass. Optional items improve features and performance.</p>
<?php $failed = false; ?>
<table class="checks">
  <?php foreach ($checks as [$label, $ok, $info, $required]): if ($required && !$ok) { $failed = true; } ?>
    <tr class="<?= $ok ? 'ok' : ($required ? 'fail' : 'warn') ?>">
      <td class="state"><?= $ok ? '✓' : ($required ? '✕' : '!') ?></td>
      <td><?= e($label) ?> <?php if (!$required): ?><small>optional</small><?php endif; ?></td>
      <td class="info"><?= e($info) ?></td>
    </tr>
  <?php endforeach; ?>
</table>
<?php if ($failed): ?>
  <div class="alert alert-error">Please fix the failed requirements. In DirectAdmin you can change the PHP version and extensions in <em>Domain Setup → PHP Version Selector</em> and folder permissions in <em>File Manager</em> (755 for folders).</div>
<?php endif; ?>
<form method="post" action="<?= e(url('/install', ['step' => 'requirements'])) ?>">
  <?= csrf_field() ?>
  <div class="actions">
    <a class="btn btn-ghost" href="<?= e(url('/install', ['step' => 'requirements'])) ?>">Re-check</a>
    <button type="submit" class="btn" <?= $failed ? 'disabled' : '' ?>>Continue →</button>
  </div>
</form>
