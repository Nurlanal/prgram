<h1><?= __('Reset password') ?></h1>
<p class="muted"><?= __('Enter the administrator e-mail. We’ll send a secure link that expires in 60 minutes.') ?></p>
<form method="post" action="<?= e(url('/admin/forgot')) ?>" class="form">
  <?= csrf_field() ?>
  <label><?= __('E-mail') ?><input type="email" name="email" required autocomplete="email" maxlength="190"></label>
  <button type="submit" class="btn btn-primary btn-block"><?= __('Send reset link') ?></button>
</form>
<p class="center small"><a href="<?= e(url('/admin/login')) ?>"><?= __('← Back to sign in') ?></a></p>
