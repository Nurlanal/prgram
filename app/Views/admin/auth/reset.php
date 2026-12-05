<h1>Choose a new password</h1>
<p class="muted">At least 10 characters with upper-case, lower-case letters and a number.</p>
<form method="post" action="<?= e(url('/admin/reset/' . $token)) ?>" class="form">
  <?= csrf_field() ?>
  <label>New password<span class="pass-row"><input type="password" name="password" id="np" required minlength="10" autocomplete="new-password"><button type="button" class="btn btn-light btn-sm" data-toggle-pass="np">Show</button></span></label>
  <label>Confirm password<input type="password" name="password_confirm" required minlength="10" autocomplete="new-password"></label>
  <button type="submit" class="btn btn-primary btn-block">Save new password</button>
</form>
