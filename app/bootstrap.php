<?php
declare(strict_types=1);

define('BASE_PATH', dirname(__DIR__));
define('APP_PATH', __DIR__);
define('VIEW_PATH', APP_PATH . '/Views');
define('STORAGE_PATH', BASE_PATH . '/storage');
define('UPLOAD_PATH', BASE_PATH . '/uploads');
define('CONFIG_FILE', APP_PATH . '/config/config.php');
define('INSTALL_LOCK', STORAGE_PATH . '/installed.lock');
define('APP_VERSION', '1.0.0');
define('MIN_PHP_VERSION', '8.2.0');

spl_autoload_register(static function (string $class): void {
    if (strncmp($class, 'App\\', 4) !== 0) {
        return;
    }
    $file = APP_PATH . '/' . str_replace('\\', '/', substr($class, 4)) . '.php';
    if (is_file($file)) {
        require $file;
    }
});

require APP_PATH . '/Core/helpers.php';

mb_internal_encoding('UTF-8');
ini_set('display_errors', '0');
ini_set('log_errors', '1');
ini_set('error_log', STORAGE_PATH . '/logs/php-error.log');
error_reporting(E_ALL);

set_exception_handler([App\Core\ErrorHandler::class, 'handleException']);
set_error_handler([App\Core\ErrorHandler::class, 'handleError']);
