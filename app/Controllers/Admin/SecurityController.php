<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Auth;
use App\Core\Request;
use App\Core\Response;
use App\Core\Settings;

final class SecurityController extends AdminController
{
    public function index(): void
    {
        $db = db();
        $this->view('security/index', [
            'attempts' => $db->fetchAll('SELECT * FROM login_attempts ORDER BY created_at DESC, id DESC LIMIT 30'),
            'failed24' => (int) $db->value('SELECT COUNT(*) FROM login_attempts WHERE success = 0 AND created_at > :t', ['t' => date('Y-m-d H:i:s', time() - 86400)]),
            'me' => Auth::user(),
            's' => Settings::all(),
            'checks' => $this->checks(),
        ], 'Security', 'security');
    }

    private function checks(): array
    {
        return [
            [__('HTTPS enabled'), \App\Core\Request::isHttps(), __('Enable SSL in DirectAdmin → SSL Certificates (Let’s Encrypt).')],
            [__('Installation locked'), is_file(INSTALL_LOCK), __('storage/installed.lock is missing.')],
            [__('Config file not world-readable'), is_file(CONFIG_FILE) && (fileperms(CONFIG_FILE) & 0x0004) === 0, __('Set permissions of app/config/config.php to 640 or 600.')],
            [__('Debug mode off'), !\App\Core\App::config('debug'), __('Set debug => false in app/config/config.php.')],
            [__('Argon2id hashing available'), defined('PASSWORD_ARGON2ID'), __('bcrypt is used instead (still secure).')],
            [__('Uploads protected (.htaccess)'), is_file(UPLOAD_PATH . '/.htaccess'), __('uploads/.htaccess is missing — PHP execution could be possible.')],
            [__('Private folders protected'), is_file(APP_PATH . '/.htaccess') && is_file(STORAGE_PATH . '/.htaccess'), __('app/.htaccess or storage/.htaccess is missing.')],
        ];
    }

    public function password(): void
    {
        $me = Auth::user();
        $current = (string) ($_POST['current_password'] ?? '');
        $new = (string) ($_POST['password'] ?? '');
        $confirm = (string) ($_POST['password_confirm'] ?? '');
        if (!password_verify($current, $me['password_hash'])) {
            flash('error', __('Current password is incorrect.'));
            Response::redirect('/admin/security');
        }
        if ($err = Auth::passwordError($new)) {
            flash('error', $err);
            Response::redirect('/admin/security');
        }
        if ($new !== $confirm) {
            flash('error', __('New passwords do not match.'));
            Response::redirect('/admin/security');
        }
        db()->query('UPDATE administrators SET password_hash = :h, session_version = session_version + 1 WHERE id = :id', ['h' => Auth::hash($new), 'id' => $me['id']]);
        $me = db()->fetch('SELECT * FROM administrators WHERE id = :id', ['id' => $me['id']]);
        Auth::login($me); // keep this session, invalidate all others
        log_activity('password', 'Changed password (other sessions signed out)');
        flash('success', __('Password changed. All other sessions were signed out.'));
        Response::redirect('/admin/security');
    }

    public function settings(): void
    {
        Settings::setMany([
            'security_max_attempts' => (string) max(3, min(20, Request::int('security_max_attempts', 5))),
            'security_lockout_minutes' => (string) max(1, min(1440, Request::int('security_lockout_minutes', 15))),
            'security_session_timeout' => (string) max(5, min(1440, Request::int('security_session_timeout', 120))),
        ]);
        log_activity('settings', 'Updated security settings');
        flash('success', __('Security settings saved.'));
        Response::redirect('/admin/security');
    }

    public function logoutAll(): void
    {
        $me = Auth::user();
        db()->query('UPDATE administrators SET session_version = session_version + 1 WHERE id = :id', ['id' => $me['id']]);
        Auth::login(db()->fetch('SELECT * FROM administrators WHERE id = :id', ['id' => $me['id']]));
        log_activity('security', 'Signed out all other sessions');
        flash('success', __('All other sessions have been signed out.'));
        Response::redirect('/admin/security');
    }

    public function clearAttempts(): void
    {
        db()->query('DELETE FROM login_attempts');
        log_activity('security', 'Cleared login attempt log');
        flash('success', __('Login log cleared.'));
        Response::redirect('/admin/security');
    }
}
