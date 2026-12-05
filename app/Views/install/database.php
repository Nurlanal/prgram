<?php $d = $state['db'] ?? []; ?>
<h1>Database configuration</h1>
<p class="lead">Enter the MySQL details created in DirectAdmin. The connection will be tested before continuing.</p>
<form method="post" action="<?= e(url('/install', ['step' => 'database'])) ?>" autocomplete="off">
  <?= csrf_field() ?>
  <div class="grid2">
    <label>Database host<input name="db_host" required value="<?= e($d['host'] ?? 'localhost') ?>"></label>
    <label>Port<input name="db_port" type="number" min="1" max="65535" value="<?= e($d['port'] ?? 3306) ?>"></label>
  </div>
  <label>Database name<input name="db_name" required value="<?= e($d['name'] ?? '') ?>" placeholder="e.g. user_nurlan"></label>
  <label>Database username<input name="db_user" required value="<?= e($d['user'] ?? '') ?>" placeholder="e.g. user_nurlan"></label>
  <label>Database password
    <span class="pass"><input name="db_pass" id="db_pass" type="password" value=""><button type="button" class="btn-mini" data-toggle-pass="db_pass">Show</button></span>
  </label>
  <label class="check"><input type="checkbox" name="db_reset" value="1" <?= !empty($d['reset']) ? 'checked' : '' ?>> Replace existing nurlan.az tables in this database (deletes their data)</label>
  <div class="actions">
    <a class="btn btn-ghost" href="<?= e(url('/install', ['step' => 'requirements'])) ?>">← Back</a>
    <button type="submit" class="btn">Test connection &amp; continue →</button>
  </div>
</form>
