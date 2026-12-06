<?php
declare(strict_types=1);

namespace App\Core;

final class Auth
{
    private static ?array $user = null;
    private static bool $checked = false;

    public static function hash(string $password): string
    {
        $algo = defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT;
        $opts = $algo === PASSWORD_BCRYPT ? ['cost' => 12] : [];
        return password_hash($password, $algo, $opts);
    }

    /** Validates password strength. Returns error message or null. */
    public static function passwordError(string $password): ?string
    {
        if (mb_strlen($password) < 10) {
            return __('Password must be at least 10 characters long.');
        }
        if (!preg_match('/[a-z]/u', $password) || !preg_match('/[A-Z]/u', $password) || !preg_match('/\d/', $password)) {
            return __('Password must contain upper-case and lower-case letters and a number.');
        }
        return null;
    }

    public static function isLockedOut(string $login): int
    {
        $max = max(3, (int) Settings::get('security_max_attempts', '5'));
        $minutes = max(1, (int) Settings::get('security_lockout_minutes', '15'));
        $since = date('Y-m-d H:i:s', time() - $minutes * 60);
        $db = App::db();
        $ipFails = (int) $db->value('SELECT COUNT(*) FROM login_attempts WHERE ip_address = :ip AND success = 0 AND created_at >= :s', ['ip' => Request::ip(), 's' => $since]);
        $userFails = (int) $db->value('SELECT COUNT(*) FROM login_attempts WHERE username = :u AND success = 0 AND created_at >= :s', ['u' => mb_strtolower($login), 's' => $since]);
        // Per-username limit is higher so an attacker cannot trivially lock the owner out from other IPs.
        if ($ipFails >= $max || $userFails >= $max * 3) {
            return $minutes;
        }
        return 0;
    }

    public static function attempt(string $login, string $password): bool
    {
        $db = App::db();
        $admin = $db->fetch('SELECT * FROM administrators WHERE username = :l OR email = :l2 LIMIT 1', ['l' => $login, 'l2' => $login]);
        // Always run a hash verification to keep timing constant.
        $hash = $admin['password_hash'] ?? '$2y$12$WfZX9Yue/lklQe.MvN.LSu/hYw/oldSSGIdedSywhAmyrhjYf4nWq';
        $ok = password_verify($password, $hash) && $admin !== null;

        $db->insert('login_attempts', [
            'ip_address' => Request::ip(),
            'username' => mb_substr(mb_strtolower($login), 0, 190),
            'success' => $ok ? 1 : 0,
            'user_agent' => Request::userAgent(),
            'created_at' => now(),
        ]);

        if (!$ok) {
            return false;
        }
        if (password_needs_rehash($admin['password_hash'], defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT)) {
            $db->update('administrators', ['password_hash' => self::hash($password)], 'id = :id', ['id' => $admin['id']]);
        }
        $db->update('administrators', ['last_login_at' => now(), 'last_login_ip' => Request::ip()], 'id = :id', ['id' => $admin['id']]);
        self::login($admin);
        log_activity('login', 'Signed in to the admin panel');
        return true;
    }

    public static function login(array $admin): void
    {
        Session::regenerate();
        $_SESSION['admin_id'] = (int) $admin['id'];
        $_SESSION['admin_sv'] = (int) $admin['session_version'];
        $_SESSION['admin_ua'] = hash('sha256', Request::userAgent());
        $_SESSION['admin_last'] = time();
        $_SESSION['_csrf'] = bin2hex(random_bytes(32));
        self::$user = $admin;
        self::$checked = true;
    }

    public static function check(): bool
    {
        return self::user() !== null;
    }

    public static function user(): ?array
    {
        if (self::$checked) {
            return self::$user;
        }
        self::$checked = true;
        if (empty($_SESSION['admin_id']) || !App::isInstalled()) {
            return null;
        }
        $timeout = max(5, (int) Settings::get('security_session_timeout', '120')) * 60;
        if (time() - (int) ($_SESSION['admin_last'] ?? 0) > $timeout) {
            self::clear();
            return null;
        }
        if (!hash_equals((string) ($_SESSION['admin_ua'] ?? ''), hash('sha256', Request::userAgent()))) {
            self::clear();
            return null;
        }
        $admin = App::db()->fetch('SELECT * FROM administrators WHERE id = :id', ['id' => (int) $_SESSION['admin_id']]);
        if (!$admin || (int) $admin['session_version'] !== (int) ($_SESSION['admin_sv'] ?? 0)) {
            self::clear();
            return null;
        }
        $_SESSION['admin_last'] = time();
        self::$user = $admin;
        return $admin;
    }

    public static function id(): ?int
    {
        $u = self::user();
        return $u ? (int) $u['id'] : null;
    }

    public static function refresh(): void
    {
        self::$checked = false;
        self::$user = null;
    }

    private static function clear(): void
    {
        unset($_SESSION['admin_id'], $_SESSION['admin_sv'], $_SESSION['admin_ua'], $_SESSION['admin_last']);
    }

    public static function logout(): void
    {
        self::clear();
        Session::destroy();
        self::$user = null;
    }
}
