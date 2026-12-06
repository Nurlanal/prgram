<h1><?= __('Welcome back') ?></h1>
<p class="muted"><?= __('Sign in to manage your website.') ?></p>
<form method="post" action="<?= e(url('/admin/login')) ?>" class="form">
  <?= csrf_field() ?>
  <label><?= __('Username or e-mail') ?><input name="login" required autofocus autocomplete="username" value="<?= e(old('login')) ?>" maxlength="190"></label>
  <label><?= __('Password') ?>
    <span class="pass-row"><input type="password" name="password" id="login-pass" required autocomplete="current-password"><button type="button" class="btn btn-light btn-sm" data-toggle-pass="login-pass"><?= __('Show') ?></button></span>
  </label>
  <button type="submit" class="btn btn-primary btn-block"><?= __('Sign in') ?></button>
</form>
<p class="center small"><a href="<?= e(url('/admin/forgot')) ?>"><?= __('Forgot your password?') ?></a></p>
