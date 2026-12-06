<?php
declare(strict_types=1);

namespace App\Core;

final class Middleware
{
    public static function run(string $name): void
    {
        switch ($name) {
            case 'auth':
                if (!Auth::check()) {
                    if (Request::wantsJson()) {
                        Response::json(['ok' => false, 'error' => __('Authentication required')], 401);
                    }
                    $_SESSION['intended'] = Request::path();
                    Response::redirect('/admin/login');
                }
                header('Cache-Control: no-store, private');
                header('X-Robots-Tag: noindex, nofollow');
                break;
            case 'guest':
                if (Auth::check()) {
                    Response::redirect('/admin');
                }
                header('X-Robots-Tag: noindex, nofollow');
                break;
            case 'csrf':
                if (Request::isPost() && !Csrf::verify()) {
                    if (Request::wantsJson()) {
                        Response::json(['ok' => false, 'error' => __('Security token expired. Refresh the page and try again.')], 419);
                    }
                    flash('error', __('Security token expired. Please try again.'));
                    Response::back();
                }
                break;
            default:
                throw new \RuntimeException("Unknown middleware: $name");
        }
    }
}
