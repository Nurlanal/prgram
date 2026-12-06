<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Backup;
use App\Core\Request;
use App\Core\Response;

final class BackupController extends AdminController
{
    public function index(): void
    {
        $this->view('backup/index', ['files' => Backup::list(), 'zip' => class_exists('ZipArchive')], 'Backup', 'backup');
    }

    public function create(): void
    {
        try {
            $name = Backup::create(Request::bool('with_media'));
            log_activity('backup', "Created backup $name");
            flash('success', __('Backup created: :name', ['name' => $name]));
        } catch (\Throwable $e) {
            error_log('Backup failed: ' . $e);
            flash('error', __('Backup failed: :error', ['error' => $e->getMessage()]));
        }
        Response::redirect('/admin/backup');
    }

    public function download(): void
    {
        $file = Request::str('file');
        $path = Backup::path($file);
        if (!$path) {
            abort(404);
        }
        log_activity('backup', "Downloaded backup $file");
        while (ob_get_level() > 0) {
            ob_end_clean();
        }
        header('Content-Type: ' . (str_ends_with($file, '.zip') ? 'application/zip' : 'application/sql'));
        header('Content-Disposition: attachment; filename="' . $file . '"');
        header('Content-Length: ' . filesize($path));
        header('Cache-Control: no-store');
        readfile($path);
        exit;
    }

    public function delete(): void
    {
        $path = Backup::path(Request::str('file'));
        if ($path) {
            unlink($path);
            log_activity('backup', 'Deleted backup ' . basename($path));
            flash('success', __('Backup deleted.'));
        }
        Response::redirect('/admin/backup');
    }

    public function restore(): void
    {
        if (!password_verify((string) ($_POST['current_password'] ?? ''), (string) admin()['password_hash'])) {
            flash('error', __('Enter your current password to confirm the restore.'));
            Response::redirect('/admin/backup');
        }
        $path = null;
        $uploaded = false;
        if (!empty($_FILES['backup_file']['name'])) {
            $f = $_FILES['backup_file'];
            $ext = strtolower(pathinfo((string) $f['name'], PATHINFO_EXTENSION));
            if (in_array($f['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)) {
                flash('error', __('The backup file is larger than the server upload limit (:size). Upload it to storage/backups/ via FTP or the file manager and restore it from the list below.', ['size' => human_bytes(ini_bytes((string) ini_get('upload_max_filesize')))]));
                Response::redirect('/admin/backup');
            }
            if ($f['error'] !== UPLOAD_ERR_OK || !in_array($ext, ['sql', 'zip'], true) || !is_uploaded_file($f['tmp_name'])) {
                flash('error', __('Please upload a valid .sql or .zip backup file.'));
                Response::redirect('/admin/backup');
            }
            $path = Backup::dir() . '/uploaded-' . date('Ymd-His') . '-' . bin2hex(random_bytes(4)) . '.' . $ext;
            move_uploaded_file($f['tmp_name'], $path);
            $uploaded = true;
        } else {
            $path = Backup::path(Request::str('file'));
        }
        if (!$path) {
            flash('error', __('Choose a backup to restore.'));
            Response::redirect('/admin/backup');
        }
        try {
            // Safety net: snapshot the current database first.
            $safety = Backup::create(false);
            $n = Backup::restore($path);
            log_activity('backup', 'Restored backup ' . basename($path) . " ($n statements). Safety copy: $safety");
            flash('success', __('Backup restored (:n statements). A safety copy of the previous database was saved as :file.', ['n' => $n, 'file' => $safety]));
        } catch (\Throwable $e) {
            error_log('Restore failed: ' . $e);
            flash('error', __('Restore failed: :error', ['error' => $e->getMessage()]));
            if ($uploaded) {
                @unlink($path);
            }
        }
        Response::redirect('/admin/backup');
    }
}
