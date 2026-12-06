<h1><?= __('Welcome to nurlan.az') ?></h1>
<p class="lead"><?= __('This wizard will set up your personal blog &amp; social media CMS in a few minutes.') ?></p>
<ul class="checklist">
  <li><?= __('Check that your server meets the requirements') ?></li>
  <li><?= __('Connect to your MySQL database') ?></li>
  <li><?= __('Configure your website name, URL and description') ?></li>
  <li><?= __('Create your administrator account') ?></li>
  <li><?= __('Install the database tables and lock the installer') ?></li>
</ul>
<div class="note">
  <strong><?= __('Before you begin') ?></strong> — <?= __('in DirectAdmin open :menu and note the database name, user and password.', ['menu' => '<em>' . __('MySQL Management → Create new Database') . '</em>']) ?>
</div>
<form method="post" action="<?= e(url('/install', ['step' => 'welcome'])) ?>">
  <?= csrf_field() ?>
  <div class="actions"><button type="submit" class="btn"><?= __('Let’s start →') ?></button></div>
</form>
