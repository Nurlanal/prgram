<?php
declare(strict_types=1);

namespace App\Core;

/**
 * Interface translations.
 *
 * Source strings are written in English and used as keys; app/lang/{locale}.php
 * returns an array mapping them to the translation. Missing keys fall back to English.
 */
final class Lang
{
    public const LOCALES = ['az' => 'Azərbaycanca', 'en' => 'English'];
    public const COOKIE = 'nlang';

    private static string $locale = 'az';
    private static array $strings = [];

    public static function set(string $locale): void
    {
        self::$locale = isset(self::LOCALES[$locale]) ? $locale : 'az';
        self::$strings = [];
        $file = APP_PATH . '/lang/' . self::$locale . '.php';
        if (self::$locale !== 'en' && is_file($file)) {
            $data = require $file;
            self::$strings = is_array($data) ? $data : [];
        }
    }

    public static function locale(): string
    {
        return self::$locale;
    }

    public static function valid(?string $locale): bool
    {
        return $locale !== null && isset(self::LOCALES[$locale]);
    }

    /** Translate a string; ":name" placeholders are replaced from $replace. */
    public static function get(string $text, array $replace = []): string
    {
        $out = self::$strings[$text] ?? $text;
        if ($replace) {
            $map = [];
            foreach ($replace as $k => $v) {
                $map[':' . $k] = (string) $v;
            }
            // Longest keys first so ":count" is not broken by ":c".
            uksort($map, static fn($a, $b) => strlen($b) <=> strlen($a));
            $out = strtr($out, $map);
        }
        return $out;
    }

    /** Subset of translations for JavaScript. */
    public static function forJs(array $keys): array
    {
        $out = [];
        foreach ($keys as $k) {
            $out[$k] = self::get($k);
        }
        return $out;
    }

    /** Locale for public pages: visitor cookie, then the site default. */
    public static function detectFront(): string
    {
        $c = $_COOKIE[self::COOKIE] ?? null;
        if (self::valid($c)) {
            return $c;
        }
        $d = (string) Settings::get('site_language', 'az');
        return self::valid($d) ? $d : 'az';
    }

    public static function remember(string $locale): void
    {
        setcookie(self::COOKIE, $locale, [
            'expires' => time() + 31536000,
            'path' => (Request::basePath() ?: '') . '/',
            'secure' => Request::isHttps(),
            'httponly' => false,
            'samesite' => 'Lax',
        ]);
        $_COOKIE[self::COOKIE] = $locale;
    }
}
