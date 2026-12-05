<?php $a = $state['admin'] ?? []; ?>
<h1>Administrator account</h1>
<p class="lead">This is the only account that manages the website. There are no default credentials.</p>
<form method="post" action="<?= e(url('/install', ['step' => 'admin'])) ?>" autocomplete="off">
  <?= csrf_field() ?>
  <label>Full name<input name="full_name" required maxlength="120" value="<?= e($a['full_name'] ?? '') ?>"></label>
  <div class="grid2">
    <label>Username<input name="username" required pattern="[A-Za-z0-9_.\-]{3,60}" maxlength="60" value="<?= e($a['username'] ?? '') ?>" autocomplete="off"></label>
    <label>E-mail<input name="email" type="email" required maxlength="190" value="<?= e($a['email'] ?? '') ?>"></label>
  </div>
  <label>Password
    <span class="pass"><input name="password" id="pw1" type="password" required minlength="10" autocomplete="new-password"><button type="button" class="btn-mini" data-toggle-pass="pw1">Show</button></span>
    <small>At least 10 characters with upper-case, lower-case letters and a number.</small>
  </label>
  <label>Confirm password<input name="password_confirm" type="password" required minlength="10" autocomplete="new-password"></label>
  <div class="actions">
    <a class="btn btn-ghost" href="<?= e(url('/install', ['step' => 'site'])) ?>">← Back</a>
    <button type="submit" class="btn">Install nurlan.az</button>
  </div>
</form>
