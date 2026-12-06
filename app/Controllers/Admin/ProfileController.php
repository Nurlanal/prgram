<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Auth;
use App\Core\Request;
use App\Core\Response;

final class ProfileController extends AdminController
{
    public function index(): void
    {
        $me = Auth::user();
        $find = static fn($p) => $p ? db()->fetch('SELECT * FROM media WHERE file_path = :p', ['p' => $p]) : null;
        $this->view('profile/index', [
            'me' => $me,
            'avatar' => $find($me['avatar']),
            'cover' => $find($me['cover']),
            'social' => json_arr($me['social_links']),
        ], 'Profile', 'profile');
    }

    public function save(): void
    {
        $me = Auth::user();
        $full = Request::str('full_name', '', 120);
        $username = Request::str('username', '', 60);
        $email = Request::str('email', '', 190);
        $errors = [];
        if ($full === '') {
            $errors[] = __('Name is required.');
        }
        if (!preg_match('/^[A-Za-z0-9_.\-]{3,60}$/', $username)) {
            $errors[] = __('Username must be 3–60 characters: letters, numbers, dot, dash or underscore.');
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors[] = __('Invalid e-mail.');
        }
        if (db()->value('SELECT id FROM administrators WHERE (username = :u OR email = :e) AND id <> :id', ['u' => $username, 'e' => $email, 'id' => $me['id']])) {
            $errors[] = __('Username or e-mail is already used.');
        }
        // Changing the login e-mail or username requires the current password.
        if (($username !== $me['username'] || $email !== $me['email']) && !password_verify((string) ($_POST['current_password'] ?? ''), $me['password_hash'])) {
            $errors[] = __('Enter your current password to change username or e-mail.');
        }
        if ($errors) {
            flash('error', implode(' ', $errors));
            Response::redirect('/admin/profile');
        }
        $social = [];
        foreach (array_keys(social_networks()) as $net) {
            $v = safe_url(Request::str('social_' . $net, '', 300), false);
            if ($v !== '') {
                $social[$net] = $v;
            }
        }
        $path = static function (string $field): ?string {
            $p = Request::str($field, '', 255);
            return $p !== '' && db()->value("SELECT id FROM media WHERE file_path = :p AND media_type = 'image'", ['p' => $p]) ? $p : null;
        };
        db()->update('administrators', [
            'full_name' => $full,
            'username' => $username,
            'email' => $email,
            'bio' => Request::str('bio', '', 1000),
            'avatar' => $path('avatar'),
            'cover' => $path('cover'),
            'social_links' => json_encode($social, JSON_UNESCAPED_SLASHES),
            'is_verified' => Request::bool('is_verified') ? 1 : 0,
        ], 'id = :id', ['id' => $me['id']]);
        log_activity('profile', 'Updated profile');
        flash('success', __('Profile updated.'));
        Response::redirect('/admin/profile');
    }
}
