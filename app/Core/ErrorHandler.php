<?php
declare(strict_types=1);

namespace App\Core;

final class ErrorHandler
{
    public static bool $debug = false;

    public static function handleError(int $severity, string $message, string $file = '', int $line = 0): bool
    {
        if (!(error_reporting() & $severity)) {
            return false;
        }
        throw new \ErrorException($message, 0, $severity, $file, $line);
    }

    public static function handleException(\Throwable $e): void
    {
        $id = substr(bin2hex(random_bytes(4)), 0, 8);
        error_log(sprintf('[%s] %s: %s in %s:%d%s%s', $id, get_class($e), $e->getMessage(), $e->getFile(), $e->getLine(), PHP_EOL, $e->getTraceAsString()));

        if (PHP_SAPI === 'cli') {
            fwrite(STDERR, $e . PHP_EOL);
            exit(1);
        }
        if (!headers_sent()) {
            http_response_code(500);
        }
        while (ob_get_level() > 0) {
            ob_end_clean();
        }
        if (Request::wantsJson()) {
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['ok' => false, 'error' => (function_exists('__') ? __('Server error (ref :id)', ['id' => $id]) : 'Server error (ref ' . $id . ')')]);
            return;
        }
        $message = self::$debug ? $e->getMessage() . ' @ ' . basename($e->getFile()) . ':' . $e->getLine() : null;
        $ref = $id;
        require VIEW_PATH . '/errors/500.php';
    }
}
