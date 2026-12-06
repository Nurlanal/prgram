<div class="grid-2">
  <section class="panel">
    <h2 class="panel-title"><?= __('Change password') ?></h2>
    <form method="post" action="<?= e(url('/admin/security/password')) ?>" class="form">
      <?= csrf_field() ?>
      <label class="field"><?= __('Current password') ?><input class="input" type="password" name="current_password" required autocomplete="current-password"></label>
      <label class="field"><?= __('New password') ?><input class="input" type="password" name="password" required minlength="10" autocomplete="new-password"><small class="muted"><?= __('10+ characters with upper-case, lower-case letters and a number.') ?></small></label>
      <label class="field"><?= __('Confirm new password') ?><input class="input" type="password" name="password_confirm" required minlength="10" autocomplete="new-password"></label>
      <button class="btn btn-primary"><?= __('Update password') ?></button>
    </form>
  </section>
  <section class="panel">
    <h2 class="panel-title"><?= __('Login protection') ?></h2>
    <form method="post" action="<?= e(url('/admin/security/settings')) ?>" class="form">
      <?= csrf_field() ?>
      <div class="field-row">
        <label class="field"><?= __('Max failed attempts') ?><input class="input" type="number" name="security_max_attempts" min="3" max="20" value="<?= (int) $s['security_max_attempts'] ?>"></label>
        <label class="field"><?= __('Lockout (minutes)') ?><input class="input" type="number" name="security_lockout_minutes" min="1" max="1440" value="<?= (int) $s['security_lockout_minutes'] ?>"></label>
      </div>
      <label class="field"><?= __('Session idle timeout (minutes)') ?><input class="input" type="number" name="security_session_timeout" min="5" max="1440" value="<?= (int) $s['security_session_timeout'] ?>"></label>
      <button class="btn btn-primary"><?= __('Save') ?></button>
    </form>
    <hr class="sep">
    <form method="post" action="<?= e(url('/admin/security/logout-all')) ?>"><?= csrf_field() ?><button class="btn btn-light" data-confirm="<?= __('Sign out all other devices?') ?>"><?= icon('logout') ?> <?= __('Sign out all other sessions') ?></button></form>
    <p class="muted small"><?= __('Last sign-in: :date from :ip', ['date' => e($me['last_login_at'] ? format_date($me['last_login_at'], 'd M Y H:i') : '—'), 'ip' => e($me['last_login_ip'] ?? '—')]) ?></p>
  </section>
</div>
<section class="panel">
  <h2 class="panel-title"><?= __('Security checklist') ?></h2>
  <ul class="checks-list">
    <?php foreach ($checks as [$label, $ok, $hint]): ?>
      <li class="<?= $ok ? 'ok' : 'warn' ?>"><span><?= $ok ? '✓' : '!' ?></span><strong><?= e($label) ?></strong><?php if (!$ok): ?><small class="muted"><?= e($hint) ?></small><?php endif; ?></li>
    <?php endforeach; ?>
  </ul>
  <p class="muted small"><?= __('Built-in protections: Argon2id/bcrypt password hashing, CSRF tokens on every form, prepared SQL statements, HTML sanitization, escaped output, secure HttpOnly SameSite cookies, login rate limiting, upload type/content validation and an installation lock.') ?></p>
</section>
<section class="panel">
  <div class="panel-head"><h2 class="panel-title"><?= __('Recent sign-in attempts') ?> <span class="muted small">(<?= __(':n failed in 24h', ['n' => (int) $failed24]) ?>)</span></h2>
    <form method="post" action="<?= e(url('/admin/security/clear-attempts')) ?>" class="inline"><?= csrf_field() ?><button class="btn btn-light btn-sm" data-confirm="<?= __('Clear the login log? This also resets lockouts.') ?>"><?= __('Clear log') ?></button></form></div>
  <?php if (!$attempts): ?><p class="muted"><?= __('No attempts recorded.') ?></p><?php else: ?>
  <div class="table-wrap"><table class="table">
    <thead><tr><th><?= __('Result') ?></th><th><?= __('Username') ?></th><th><?= __('IP') ?></th><th class="hide-sm"><?= __('Device') ?></th><th><?= __('Time') ?></th></tr></thead>
    <tbody><?php foreach ($attempts as $a): ?>
      <tr><td><?= $a['success'] ? '<span class="badge badge-green">' . __('Success') . '</span>' : '<span class="badge badge-red">' . __('Failed') . '</span>' ?></td><td class="small"><?= e($a['username']) ?></td><td class="small mono"><?= e($a['ip_address']) ?></td><td class="hide-sm small muted ellipsis-cell"><?= e(mb_substr((string) $a['user_agent'], 0, 80)) ?></td><td class="small nowrap"><?= e(format_date($a['created_at'], 'd M H:i')) ?></td></tr>
    <?php endforeach; ?></tbody>
  </table></div>
  <?php endif; ?>
</section>
