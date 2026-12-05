<?php
declare(strict_types=1);

namespace App\Core;

/** Minimal mail sender using PHP mail() — works with DirectAdmin's Exim out of the box. */
final class Mailer
{
    public static function send(string $to, string $subject, string $text): bool
    {
        if (!filter_var($to, FILTER_VALIDATE_EMAIL)) {
            return false;
        }
        $host = parse_url((string) Settings::get('site_url', ''), PHP_URL_HOST) ?: Request::host();
        $host = preg_replace('/^www\./', '', (string) $host);
        $from = 'no-reply@' . $host;
        $name = str_replace(["\r", "\n", '"'], '', (string) Settings::get('site_name', 'nurlan.az'));
        $subject = '=?UTF-8?B?' . base64_encode(str_replace(["\r", "\n"], '', $subject)) . '?=';
        $headers = implode("\r\n", [
            'MIME-Version: 1.0',
            'Content-Type: text/plain; charset=UTF-8',
            'Content-Transfer-Encoding: 8bit',
            'From: "' . $name . '" <' . $from . '>',
            'X-Mailer: nurlan.az CMS',
        ]);
        if (!function_exists('mail')) {
            return false;
        }
        try {
            return @mail($to, $subject, $text, $headers, '-f' . $from);
        } catch (\Throwable $e) {
            error_log('mail failed: ' . $e->getMessage());
            return false;
        }
    }
}
