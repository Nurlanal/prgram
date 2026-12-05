<h1>Welcome to nurlan.az</h1>
<p class="lead">This wizard will set up your personal blog &amp; social media CMS in a few minutes.</p>
<ul class="checklist">
  <li>Check that your server meets the requirements</li>
  <li>Connect to your MySQL database</li>
  <li>Configure your website name, URL and description</li>
  <li>Create your administrator account</li>
  <li>Install the database tables and lock the installer</li>
</ul>
<div class="note">
  <strong>Before you begin</strong> — in DirectAdmin open <em>MySQL Management → Create new Database</em> and note the database name, user and password.
</div>
<form method="post" action="<?= e(url('/install', ['step' => 'welcome'])) ?>">
  <?= csrf_field() ?>
  <div class="actions"><button type="submit" class="btn">Let’s start →</button></div>
</form>
