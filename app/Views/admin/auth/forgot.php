<h1>Reset password</h1>
<p class="muted">Enter the administrator e-mail. We’ll send a secure link that expires in 60 minutes.</p>
<form method="post" action="<?= e(url('/admin/forgot')) ?>" class="form">
  <?= csrf_field() ?>
  <label>E-mail<input type="email" name="email" required autocomplete="email" maxlength="190"></label>
  <button type="submit" class="btn btn-primary btn-block">Send reset link</button>
</form>
<p class="center small"><a href="<?= e(url('/admin/login')) ?>">← Back to sign in</a></p>
