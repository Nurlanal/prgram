<?php
/**
 * nurlan.az — front controller.
 */
declare(strict_types=1);

if (PHP_SAPI === 'cli-server') {
    // Development server: serve static files directly, block private folders.
    $path = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
    if (preg_match('#^/(app|storage|tools)(/|$)|/\.|\.(sql|lock|log)$#i', $path)) {
        http_response_code(403);
        exit('Forbidden');
    }
    if (preg_match('#^/uploads/.*\.(php\d?|phtml|phar)$#i', $path)) {
        http_response_code(403);
        exit('Forbidden');
    }
    $file = __DIR__ . $path;
    if ($path !== '/' && is_file($file) && !str_ends_with($file, '.php')) {
        return false;
    }
    // The dev server reports SCRIPT_NAME as the request path for URLs with an extension.
    $_SERVER['SCRIPT_NAME'] = '/index.php';
}

require __DIR__ . '/app/bootstrap.php';

App\Core\App::run();
