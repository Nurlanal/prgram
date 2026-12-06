<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\App;
use App\Core\Auth;
use App\Core\Csrf;
use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Core\View;

/**
 * First-run installation wizard. Only reachable while the site is NOT installed
 * (no config file + install lock). After success the lock prevents reinstallation.
 */
final class InstallController
{
    private const STEPS = ['welcome', 'requirements', 'database', 'site', 'admin', 'done'];

    public function handle(): void
    {
        header('X-Robots-Tag: noindex, nofollow');
        header('Cache-Control: no-store');
        if (App::isInstalled()) {
            http_response_code(403);
            View::render('errors/installed', [], null);
            return;
        }
        // Lock file present without config (or vice versa) — refuse to continue silently.
        if (is_file(INSTALL_LOCK) && !is_file(CONFIG_FILE)) {
            $this->view('locked', ['error' => __('An installation lock exists but the configuration file is missing. Restore app/config/config.php or delete storage/installed.lock via FTP / File Manager to reinstall.')]);
            return;
        }

        $state = &$_SESSION['install'];
        if (!is_array($state)) {
            $state = ['done' => []];
        }
        $step = Request::str('step', 'welcome');
        if (!in_array($step, self::STEPS, true)) {
            $step = 'welcome';
        }
        // Do not allow skipping steps.
        foreach (self::STEPS as $s) {
            if ($s === $step) {
                break;
            }
            if ($s !== 'welcome' && !in_array($s, $state['done'], true)) {
                Response::redirect('/install?step=' . $s);
            }
        }

        $errors = [];
        if (Request::isPost()) {
            if (!Csrf::verify()) {
                $errors[] = __('Your session expired. Please submit the form again.');
            } else {
                $method = 'post' . ucfirst($step);
                $errors = method_exists($this, $method) ? $this->$method($state) : [];
                if (!$errors && $step === 'admin') {
                    return; // installation finished, "done" page already rendered
                }
                if (!$errors) {
                    $state['done'][] = $step;
                    $state['done'] = array_values(array_unique($state['done']));
                    $next = self::STEPS[array_search($step, self::STEPS, true) + 1];
                    Response::redirect('/install?step=' . $next);
                }
            }
        }

        if ($step === 'done') {
            Response::redirect('/install?step=admin');
        }

        $data = ['errors' => $errors, 'state' => $state];
        if ($step === 'requirements') {
            $data['checks'] = $this->requirements();
        }
        $this->view($step, $data);
    }

    private function view(string $step, array $data = []): void
    {
        View::render('install/' . $step, array_merge($data, ['step' => $step, 'steps' => self::STEPS]), 'install/layout');
    }

    public function requirements(): array
    {
        $writable = static function (string $dir): bool {
            if (!is_dir($dir)) {
                @mkdir($dir, 0755, true);
            }
            return is_dir($dir) && is_writable($dir);
        };
        $gdWebp = function_exists('imagewebp') && function_exists('imagecreatefromwebp');
        return [
            [__('PHP version ≥ 8.2'), version_compare(PHP_VERSION, MIN_PHP_VERSION, '>='), PHP_VERSION, true],
            [__('PDO MySQL extension'), extension_loaded('pdo_mysql'), extension_loaded('pdo_mysql') ? __('Enabled') : __('Missing'), true],
            [__('mbstring extension'), extension_loaded('mbstring'), '', true],
            [__('GD image extension'), extension_loaded('gd'), extension_loaded('gd') ? __('Enabled') : __('Missing — thumbnails cannot be generated'), true],
            [__('GD WebP support'), $gdWebp, $gdWebp ? __('Enabled') : __('WEBP thumbnails disabled'), false],
            [__('fileinfo extension'), extension_loaded('fileinfo'), '', true],
            [__('DOM extension'), extension_loaded('dom'), '', true],
            [__('OpenSSL extension'), extension_loaded('openssl'), '', true],
            [__('JSON extension'), function_exists('json_encode'), '', true],
            [__('Session support'), function_exists('session_start'), '', true],
            [__('ZIP extension (media backups)'), class_exists('ZipArchive'), class_exists('ZipArchive') ? __('Enabled') : __('Media backups disabled'), false],
            [__('EXIF extension (photo orientation)'), function_exists('exif_read_data'), '', false],
            [__('Intl extension (better slugs)'), extension_loaded('intl'), '', false],
            [__('Argon2id password hashing'), defined('PASSWORD_ARGON2ID'), defined('PASSWORD_ARGON2ID') ? 'Argon2id' : __('bcrypt will be used'), false],
            [__('app/config is writable'), $writable(APP_PATH . '/config'), APP_PATH . '/config', true],
            [__('storage is writable'), $writable(STORAGE_PATH) && $writable(STORAGE_PATH . '/backups') && $writable(STORAGE_PATH . '/logs') && $writable(STORAGE_PATH . '/cache'), 'storage/', true],
            [__('uploads is writable'), $writable(UPLOAD_PATH), 'uploads/', true],
            [__('upload_max_filesize'), true, (string) ini_get('upload_max_filesize'), false],
            [__('post_max_size'), true, (string) ini_get('post_max_size'), false],
            [__('HTTPS connection'), Request::isHttps(), Request::isHttps() ? __('Secure') : __('Recommended: enable SSL (Let\'s Encrypt in DirectAdmin)'), false],
        ];
    }

    private function postRequirements(array &$state): array
    {
        foreach ($this->requirements() as [$label, $ok, , $required]) {
            if ($required && !$ok) {
                return [__('Some required server checks failed. Fix them and reload this page.')];
            }
        }
        return [];
    }

    private function postDatabase(array &$state): array
    {
        $host = Request::str('db_host', 'localhost', 190);
        $port = Request::int('db_port', 3306);
        $name = Request::str('db_name', '', 64);
        $user = Request::str('db_user', '', 80);
        $pass = (string) ($_POST['db_pass'] ?? '');
        $state['db'] = ['host' => $host, 'port' => $port, 'name' => $name, 'user' => $user, 'pass' => $pass, 'reset' => Request::bool('db_reset')];

        if ($host === '' || $name === '' || $user === '') {
            return [__('Database host, name and username are required.')];
        }
        if (!preg_match('/^[A-Za-z0-9_\-$]+$/', $name)) {
            return [__('Database name may contain only letters, numbers, underscore, dash and $.')];
        }
        if ($port < 1 || $port > 65535) {
            return [__('Invalid database port.')];
        }
        try {
            $pdo = Database::connect($host, $name, $user, $pass, $port);
            $version = (string) $pdo->query('SELECT VERSION()')->fetchColumn();
            $existing = $pdo->query("SHOW TABLES LIKE 'administrators'")->fetchColumn();
            if ($existing && !$state['db']['reset']) {
                return [__('This database already contains a nurlan.az installation (table "administrators" exists). Use an empty database, or tick "Replace existing nurlan.az tables" to wipe them.')];
            }
            $state['db']['version'] = $version;
        } catch (\PDOException $e) {
            $msg = $e->getMessage();
            $hint = match (true) {
                str_contains($msg, 'Access denied') => __('Access denied — check the username and password, and that the user is assigned to this database in DirectAdmin → MySQL Management.'),
                str_contains($msg, 'Unknown database') => __('Database ":name" does not exist. Create it first in DirectAdmin → MySQL Management.', ['name' => $name]),
                str_contains($msg, 'getaddrinfo') || str_contains($msg, 'No such host') || str_contains($msg, 'Connection refused') || str_contains($msg, "Can't connect") => __('Cannot reach the database server ":host". On DirectAdmin it is usually "localhost".', ['host' => $host]),
                default => __('Database connection failed.'),
            };
            return [$hint, __('Details:') . ' ' . mb_substr(preg_replace('/SQLSTATE\[\w+\]\s*\[\d+\]\s*/', '', $msg) ?? $msg, 0, 200)];
        }
        return [];
    }

    private function postSite(array &$state): array
    {
        $name = Request::str('site_name', '', 120);
        $url = rtrim(Request::str('site_url', '', 255), '/');
        $desc = Request::str('site_description', '', 320);
        $tz = Request::str('timezone', 'Asia/Baku', 60);
        $state['site'] = ['name' => $name, 'url' => $url, 'description' => $desc, 'timezone' => $tz];
        $errors = [];
        if ($name === '') {
            $errors[] = __('Website name is required.');
        }
        if (!preg_match('#^https?://[^\s/$.?\#].[^\s]*$#i', $url) || !parse_url($url, PHP_URL_HOST)) {
            $errors[] = __('Please enter a valid website URL, e.g. https://nurlan.az');
        }
        if (!in_array($tz, \DateTimeZone::listIdentifiers(), true)) {
            $errors[] = __('Please choose a valid time zone.');
        }
        return $errors;
    }

    private function postAdmin(array &$state): array
    {
        $full = Request::str('full_name', '', 120);
        $username = Request::str('username', '', 60);
        $email = Request::str('email', '', 190);
        $pass = (string) ($_POST['password'] ?? '');
        $confirm = (string) ($_POST['password_confirm'] ?? '');
        $state['admin'] = ['full_name' => $full, 'username' => $username, 'email' => $email];

        $errors = [];
        if ($full === '') {
            $errors[] = __('Full name is required.');
        }
        if (!preg_match('/^[A-Za-z0-9_.\-]{3,60}$/', $username)) {
            $errors[] = __('Username must be 3–60 characters: letters, numbers, dot, dash or underscore.');
        } elseif (in_array(strtolower($username), ['admin', 'administrator', 'root', 'test', 'user', 'demo'], true)) {
            $errors[] = __('Please choose a less predictable username than ":username".', ['username' => $username]);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors[] = __('Please enter a valid e-mail address.');
        }
        if ($err = Auth::passwordError($pass)) {
            $errors[] = $err;
        }
        if ($pass !== $confirm) {
            $errors[] = __('Passwords do not match.');
        }
        if (strcasecmp($pass, $username) === 0) {
            $errors[] = __('Password must not equal the username.');
        }
        if ($errors) {
            return $errors;
        }

        $log = [];
        try {
            $this->install($state, $full, $username, $email, $pass, $log);
        } catch (\Throwable $e) {
            error_log('Install failed: ' . $e);
            $log[] = [__('Installation failed: :error', ['error' => $e->getMessage()]), false];
            // Roll back written files so the wizard can be retried.
            if (is_file(INSTALL_LOCK)) {
                @unlink(INSTALL_LOCK);
            }
            if (is_file(CONFIG_FILE)) {
                @unlink(CONFIG_FILE);
            }
            return [__('Installation failed: :error', ['error' => $e->getMessage()])];
        }

        $site = $state['site'];
        unset($_SESSION['install']);
        $this->view('done', ['log' => $log, 'site' => $site, 'username' => $username]);
        return [];
    }

    private function install(array $state, string $full, string $username, string $email, string $password, array &$log): void
    {
        $db = $state['db'];
        $pdo = Database::connect($db['host'], $db['name'], $db['user'], $db['pass'], (int) $db['port']);

        // 1. Tables
        if (!empty($db['reset'])) {
            $pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
            foreach (['activity_log', 'login_attempts', 'password_resets', 'menus', 'settings', 'post_views', 'likes', 'comments', 'pages', 'stories', 'post_tags', 'posts', 'tags', 'categories', 'media', 'administrators'] as $t) {
                $pdo->exec("DROP TABLE IF EXISTS `$t`");
            }
            $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
            $log[] = [__('Removed previous nurlan.az tables'), true];
        }
        $sql = (string) file_get_contents(APP_PATH . '/database/schema.sql');
        $sql = preg_replace('/^--.*$/m', '', $sql) ?? '';
        $count = 0;
        foreach (array_filter(array_map('trim', explode(";\n", $sql))) as $stmt) {
            $pdo->exec($stmt);
            if (stripos($stmt, 'CREATE TABLE') === 0) {
                $count++;
            }
        }
        $log[] = [__('Created :n database tables', ['n' => $count]), true];

        $now = date('Y-m-d H:i:s');
        // 2. Administrator
        $stmt = $pdo->prepare('INSERT INTO administrators (full_name, username, email, password_hash, bio, social_links, is_verified, created_at) VALUES (?,?,?,?,?,?,1,?)');
        $stmt->execute([$full, $username, $email, Auth::hash($password), '', '{}', $now]);
        $adminId = (int) $pdo->lastInsertId();
        $log[] = [__('Created administrator account ":username"', ['username' => $username]), true];

        // 3. Settings
        $site = $state['site'];
        $settings = [
            'site_name' => $site['name'],
            'site_url' => $site['url'],
            'site_description' => $site['description'],
            'seo_default_description' => $site['description'],
            'timezone' => $site['timezone'],
            'contact_email' => $email,
            'copyright_text' => '© ' . date('Y') . ' ' . $site['name'] . '. ' . __('All rights reserved.'),
            'site_language' => locale(),
            'installed_at' => $now,
            'app_version' => APP_VERSION,
        ];
        $stmt = $pdo->prepare('INSERT INTO settings (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)');
        foreach ($settings as $k => $v) {
            $stmt->execute([$k, $v]);
        }
        $log[] = [__('Saved website settings'), true];

        // 4. Starter structure (real, editable data — no demo content)
        $pdo->prepare('INSERT INTO categories (name, slug, description, created_at) VALUES (?,?,?,?)')->execute([__('General'), 'general', __('General posts'), $now]);
        $menu = $pdo->prepare('INSERT INTO menus (location, label, url, sort_order, created_at) VALUES (?,?,?,?,?)');
        foreach ([['Home', '/'], ['Explore', '/explore'], ['Likes', '/likes'], ['Profile', '/profile']] as $i => [$label, $u]) {
            $menu->execute(['drawer', __($label), $u, $i, $now]);
        }
        $menu->execute(['footer', __('Sitemap'), '/sitemap.xml', 0, $now]);
        $menu->execute(['footer', 'RSS', '/feed', 1, $now]);
        $pdo->prepare('INSERT INTO activity_log (admin_id, action, description, ip_address, created_at) VALUES (?,?,?,?,?)')
            ->execute([$adminId, 'install', 'Website installed', Request::ip(), $now]);
        $log[] = [__('Created default category and navigation menu'), true];

        // 5. Configuration file (outside public access, protected by .htaccess)
        $config = [
            'db' => ['host' => $db['host'], 'port' => (int) $db['port'], 'name' => $db['name'], 'user' => $db['user'], 'pass' => $db['pass']],
            'app_key' => bin2hex(random_bytes(32)),
            'debug' => false,
            'trust_proxy' => false,
        ];
        $php = "<?php\n// nurlan.az configuration — generated by the installer on {$now}.\n// KEEP THIS FILE PRIVATE.\ndefined('BASE_PATH') || exit;\n\nreturn " . var_export($config, true) . ";\n";
        if (@file_put_contents(CONFIG_FILE, $php, LOCK_EX) === false) {
            throw new \RuntimeException(__('Cannot write app/config/config.php — make the app/config folder writable.'));
        }
        @chmod(CONFIG_FILE, 0640);
        $log[] = [__('Wrote secure configuration file'), true];

        // 6. Installation lock
        $lock = json_encode(['installed_at' => $now, 'version' => APP_VERSION, 'by' => $username]);
        if (@file_put_contents(INSTALL_LOCK, $lock, LOCK_EX) === false) {
            throw new \RuntimeException(__('Cannot write storage/installed.lock — make the storage folder writable.'));
        }
        @chmod(INSTALL_LOCK, 0640);
        $log[] = [__('Created installation lock (re-installation disabled)'), true];
    }
}
