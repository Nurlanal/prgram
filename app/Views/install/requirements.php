<h1><?= __('Server requirements') ?></h1>
<p class="lead"><?= __('Required items must pass. Optional items improve features and performance.') ?></p>
<?php $failed = false; ?>
<table class="checks">
  <?php foreach ($checks as [$label, $ok, $info, $required]): if ($required && !$ok) { $failed = true; } ?>
    <tr class="<?= $ok ? 'ok' : ($required ? 'fail' : 'warn') ?>">
      <td class="state"><?= $ok ? '✓' : ($required ? '✕' : '!') ?></td>
      <td><?= e($label) ?> <?php if (!$required): ?><small><?= __('optional') ?></small><?php endif; ?></td>
      <td class="info"><?= e($info) ?></td>
    </tr>
  <?php endforeach; ?>
</table>
<?php if ($failed): ?>
  <div class="alert alert-error"><?= __('Please fix the failed requirements. In DirectAdmin you can change the PHP version and extensions in :php and folder permissions in :files (755 for folders).', ['php' => '<em>' . __('Domain Setup → PHP Version Selector') . '</em>', 'files' => '<em>' . __('File Manager') . '</em>']) ?></div>
<?php endif; ?>
<form method="post" action="<?= e(url('/install', ['step' => 'requirements'])) ?>">
  <?= csrf_field() ?>
  <div class="actions">
    <a class="btn btn-ghost" href="<?= e(url('/install', ['step' => 'requirements'])) ?>"><?= __('Re-check') ?></a>
    <button type="submit" class="btn" <?= $failed ? 'disabled' : '' ?>><?= __('Continue →') ?></button>
  </div>
</form>
