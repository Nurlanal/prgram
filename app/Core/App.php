<?php
declare(strict_types=1);

namespace App\Core;

final class App
{
    private static array $config = [];
    private static ?Database $db = null;

    public static function isInstalled(): bool
    {
        return is_file(CONFIG_FILE) && is_file(INSTALL_LOCK);
    }

    public static function config(string $key, mixed $default = null): mixed
    {
        return self::$config[$key] ?? $default;
    }

    public static function db(): Database
    {
        if (self::$db === null) {
            self::$db = new Database(self::$config['db']);
        }
        return self::$db;
    }

    public static function loadConfig(): void
    {
        $cfg = require CONFIG_FILE;
        self::$config = is_array($cfg) ? $cfg : [];
        ErrorHandler::$debug = (bool) (self::$config['debug'] ?? false);
    }

    public static function run(): void
    {
        Response::securityHeaders();
        Session::start();
        $path = Request::path();

        if (!self::isInstalled()) {
            if (str_starts_with($path, '/lang/')) {
                self::switchLanguage(substr($path, 6));
            }
            $c = $_COOKIE[Lang::COOKIE] ?? null;
            Lang::set(Lang::valid($c) ? $c : 'az');
            $installer = new \App\Controllers\InstallController();
            if (!str_starts_with($path, '/install')) {
                Response::redirect('/install');
            }
            $installer->handle();
            return;
        }

        self::loadConfig();
        date_default_timezone_set(Settings::get('timezone', 'Asia/Baku') ?: 'UTC');
        self::db()->syncTimezone();
        self::publishScheduled();
        Lang::set(Lang::detectFront());
        if (str_starts_with($path, '/lang/')) {
            self::switchLanguage(substr($path, 6));
        }

        if (str_starts_with($path, '/install')) {
            http_response_code(403);
            View::render('errors/installed', [], null);
            return;
        }

        if (Settings::get('maintenance_mode') === '1' && !str_starts_with($path, '/admin') && !Auth::check()) {
            http_response_code(503);
            header('Retry-After: 3600');
            View::render('errors/maintenance', [], null);
            return;
        }

        $router = new Router();
        require APP_PATH . '/routes.php';
        $router->dispatch(Request::method() === 'HEAD' ? 'GET' : Request::method(), $path);
    }

    /** /lang/{code}: remember the visitor's interface language and go back. */
    private static function switchLanguage(string $code): never
    {
        if (Lang::valid($code)) {
            Lang::remember($code);
        }
        $back = Request::str('r');
        if ($back === '' || !str_starts_with($back, '/') || str_starts_with($back, '//') || str_starts_with($back, '/\\')) {
            $back = '/';
        }
        header('Location: ' . (Request::basePath() ?: '') . $back, true, 302);
        exit;
    }

    /** Promote scheduled posts whose publish time has passed (throttled to once per minute). */
    private static function publishScheduled(): void
    {
        $marker = STORAGE_PATH . '/cache/scheduler.tick';
        if (is_file($marker) && filemtime($marker) > time() - 60) {
            return;
        }
        @touch($marker);
        self::db()->query("UPDATE posts SET status = 'published' WHERE status = 'scheduled' AND published_at <= :now", ['now' => now()]);
    }
}
