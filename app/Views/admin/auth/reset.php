<h1><?= __('Choose a new password') ?></h1>
<p class="muted"><?= __('At least 10 characters with upper-case, lower-case letters and a number.') ?></p>
<form method="post" action="<?= e(url('/admin/reset/' . $token)) ?>" class="form">
  <?= csrf_field() ?>
  <label><?= __('New password') ?><span class="pass-row"><input type="password" name="password" id="np" required minlength="10" autocomplete="new-password"><button type="button" class="btn btn-light btn-sm" data-toggle-pass="np"><?= __('Show') ?></button></span></label>
  <label><?= __('Confirm password') ?><input type="password" name="password_confirm" required minlength="10" autocomplete="new-password"></label>
  <button type="submit" class="btn btn-primary btn-block"><?= __('Save new password') ?></button>
</form>
