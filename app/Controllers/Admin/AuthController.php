<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Auth;
use App\Core\Mailer;
use App\Core\Request;
use App\Core\Response;
use App\Core\View;

final class AuthController extends AdminController
{
    public function loginForm(): void
    {
        View::render('admin/auth/login', ['title' => __('Sign in')], 'admin/auth/layout');
    }

    public function login(): void
    {
        $login = Request::str('login', '', 190);
        $password = (string) ($_POST['password'] ?? '');
        set_old(['login' => $login]);

        if ($minutes = Auth::isLockedOut($login)) {
            flash('error', __('Too many failed attempts. Try again in :n minutes.', ['n' => $minutes]));
            Response::redirect('/admin/login');
        }
        if ($login === '' || $password === '' || !Auth::attempt($login, $password)) {
            usleep(random_int(200000, 500000));
            flash('error', __('Invalid username or password.'));
            Response::redirect('/admin/login');
        }
        $to = $_SESSION['intended'] ?? '/admin';
        unset($_SESSION['intended']);
        if (!is_string($to) || !str_starts_with($to, '/admin')) {
            $to = '/admin';
        }
        Response::redirect($to);
    }

    public function logout(): void
    {
        log_activity('logout', 'Signed out');
        Auth::logout();
        \App\Core\Session::start();
        \App\Core\Session::regenerate();
        flash('success', __('You have been signed out.'));
        Response::redirect('/admin/login');
    }

    public function forgotForm(): void
    {
        View::render('admin/auth/forgot', ['title' => __('Reset password')], 'admin/auth/layout');
    }

    public function forgot(): void
    {
        $email = Request::str('email', '', 190);
        $generic = __('If this e-mail belongs to the administrator, a reset link has been sent. The link is valid for 60 minutes.');
        // Rate limit: 3 requests per IP per 30 minutes.
        $recent = (int) db()->value('SELECT COUNT(*) FROM password_resets WHERE ip_address = :ip AND created_at > :t', ['ip' => Request::ip(), 't' => date('Y-m-d H:i:s', time() - 1800)]);
        if ($recent >= 3) {
            flash('error', __('Too many reset requests. Please try again later.'));
            Response::redirect('/admin/forgot');
        }
        $admin = filter_var($email, FILTER_VALIDATE_EMAIL) ? db()->fetch('SELECT * FROM administrators WHERE email = :e', ['e' => $email]) : null;
        if ($admin) {
            $token = bin2hex(random_bytes(32));
            db()->query('UPDATE password_resets SET used_at = :n WHERE admin_id = :a AND used_at IS NULL', ['n' => now(), 'a' => $admin['id']]);
            db()->insert('password_resets', [
                'admin_id' => $admin['id'],
                'token_hash' => hash('sha256', $token),
                'ip_address' => Request::ip(),
                'expires_at' => date('Y-m-d H:i:s', time() + 3600),
                'created_at' => now(),
            ]);
            $link = abs_url('/admin/reset/' . $token);
            $body = __('Hello :name,', ['name' => $admin['full_name']]) . "\n\n"
                . __('A password reset was requested for the administrator account of :site.', ['site' => setting('site_name')]) . "\n\n"
                . __('Open this link to choose a new password (valid for 60 minutes):') . "\n{$link}\n\n"
                . __('If you did not request this, ignore this e-mail — your password stays unchanged.') . "\n\n"
                . __('Request IP: :ip', ['ip' => Request::ip()]) . "\n";
            if (!Mailer::send($admin['email'], __('Password reset — :site', ['site' => setting('site_name')]), $body)) {
                error_log('Password reset e-mail could not be sent to administrator.');
            }
        } else {
            db()->insert('password_resets', [
                'admin_id' => (int) db()->value('SELECT id FROM administrators ORDER BY id LIMIT 1'),
                'token_hash' => hash('sha256', random_bytes(32)),
                'ip_address' => Request::ip(),
                'expires_at' => now(),
                'used_at' => now(),
                'created_at' => now(),
            ]);
        }
        flash('success', $generic);
        Response::redirect('/admin/forgot');
    }

    private function findReset(string $token): ?array
    {
        return db()->fetch('SELECT * FROM password_resets WHERE token_hash = :h AND used_at IS NULL AND expires_at > :n', ['h' => hash('sha256', $token), 'n' => now()]);
    }

    public function resetForm(string $token): void
    {
        if (!$this->findReset($token)) {
            flash('error', __('This reset link is invalid or has expired. Please request a new one.'));
            Response::redirect('/admin/forgot');
        }
        View::render('admin/auth/reset', ['title' => __('Choose a new password'), 'token' => $token], 'admin/auth/layout');
    }

    public function reset(string $token): void
    {
        $reset = $this->findReset($token);
        if (!$reset) {
            flash('error', __('This reset link is invalid or has expired.'));
            Response::redirect('/admin/forgot');
        }
        $pass = (string) ($_POST['password'] ?? '');
        $confirm = (string) ($_POST['password_confirm'] ?? '');
        if ($err = Auth::passwordError($pass)) {
            flash('error', $err);
            Response::redirect('/admin/reset/' . $token);
        }
        if ($pass !== $confirm) {
            flash('error', __('Passwords do not match.'));
            Response::redirect('/admin/reset/' . $token);
        }
        db()->transaction(function ($db) use ($reset, $pass) {
            $db->query('UPDATE administrators SET password_hash = :h, session_version = session_version + 1 WHERE id = :id', ['h' => Auth::hash($pass), 'id' => $reset['admin_id']]);
            $db->update('password_resets', ['used_at' => now()], 'id = :id', ['id' => $reset['id']]);
        });
        db()->insert('activity_log', ['admin_id' => $reset['admin_id'], 'action' => 'password', 'description' => 'Password reset via e-mail link', 'ip_address' => Request::ip(), 'created_at' => now()]);
        flash('success', __('Your password was changed. You can sign in now.'));
        Response::redirect('/admin/login');
    }
}
