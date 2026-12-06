<div class="grid-2">
  <section class="panel">
    <h2 class="panel-title"><?= __('Create backup') ?></h2>
    <p class="muted small"><?= __('Exports all website data (posts, settings, comments, stories…) as an SQL file. Include media to also archive the uploads folder as a ZIP.') ?></p>
    <form method="post" action="<?= e(url('/admin/backup/create')) ?>" class="form">
      <?= csrf_field() ?>
      <label class="check"><input type="checkbox" name="with_media" value="1"<?= $zip ? '' : ' disabled' ?>> <?= __('Include media files (ZIP)') ?><?= $zip ? '' : ' — ' . __('ZIP extension not available') ?></label>
      <button class="btn btn-primary"><?= icon('download') ?> <?= __('Create backup now') ?></button>
    </form>
  </section>
  <section class="panel">
    <h2 class="panel-title"><?= __('Restore') ?></h2>
    <p class="muted small"><?= __('Upload a backup created by this website (.sql or .zip). The current database is replaced; a safety copy is created first.') ?></p>
    <form method="post" action="<?= e(url('/admin/backup/restore')) ?>" enctype="multipart/form-data" class="form">
      <?= csrf_field() ?>
      <label class="field"><?= __('Backup file') ?><input class="input" type="file" name="backup_file" accept=".sql,.zip" required><small class="muted"><?= __('Max upload size: :size. Larger backups can be copied to :dir and restored from the list.', ['size' => e(human_bytes(ini_bytes((string) ini_get('upload_max_filesize')))), 'dir' => '<code>storage/backups/</code>']) ?></small></label>
      <label class="field"><?= __('Your current password') ?><input class="input" type="password" name="current_password" required autocomplete="current-password"></label>
      <button class="btn btn-danger" data-confirm="<?= __('Restore will overwrite the current database. Continue?') ?>"><?= icon('upload') ?> <?= __('Upload &amp; restore') ?></button>
    </form>
  </section>
</div>
<section class="panel">
  <h2 class="panel-title"><?= __('Saved backups') ?> <span class="muted small"><?= __('(stored in /storage/backups, not publicly accessible)') ?></span></h2>
  <?php if (!$files): ?><p class="muted"><?= __('No backups yet.') ?></p><?php else: ?>
  <div class="table-wrap"><table class="table">
    <thead><tr><th><?= __('File') ?></th><th><?= __('Type') ?></th><th class="num"><?= __('Size') ?></th><th><?= __('Created') ?></th><th></th></tr></thead>
    <tbody>
    <?php foreach ($files as $f): ?>
      <tr>
        <td class="small mono"><?= e($f['name']) ?></td>
        <td><?= $f['type'] === 'zip' ? __('Database + media') : __('Database') ?></td>
        <td class="num small"><?= e(human_bytes($f['size'])) ?></td>
        <td class="small"><?= e(date('d M Y H:i', $f['time'])) ?></td>
        <td class="nowrap">
          <a class="btn btn-light btn-sm" href="<?= e(url('/admin/backup/download?file=' . rawurlencode($f['name']))) ?>"><?= icon('download') ?> <?= __('Download') ?></a>
          <form method="post" action="<?= e(url('/admin/backup/restore')) ?>" class="inline restore-inline">
            <?= csrf_field() ?><input type="hidden" name="file" value="<?= e($f['name']) ?>">
            <input class="input input-sm" type="password" name="current_password" placeholder="<?= __('Password') ?>" required aria-label="<?= __('Current password') ?>">
            <button class="btn btn-light btn-sm" data-confirm="<?= __('Restore this backup? The current database will be replaced.') ?>"><?= __('Restore') ?></button>
          </form>
          <form method="post" action="<?= e(url('/admin/backup/delete')) ?>" class="inline"><?= csrf_field() ?><input type="hidden" name="file" value="<?= e($f['name']) ?>"><button class="icon-btn sm danger-text" data-confirm="<?= __('Delete this backup file?') ?>" aria-label="<?= __('Delete') ?>"><?= icon('trash') ?></button></form>
        </td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table></div>
  <?php endif; ?>
</section>
