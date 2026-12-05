<?php
declare(strict_types=1);

namespace App\Core;

final class Settings
{
    private static ?array $cache = null;

    public const DEFAULTS = [
        'site_name' => 'nurlan.az',
        'site_tagline' => 'Personal blog',
        'site_description' => '',
        'site_url' => '',
        'site_logo' => '',
        'site_favicon' => '',
        'site_language' => 'az',
        'timezone' => 'Asia/Baku',
        'date_format' => 'd M Y',
        'contact_email' => '',
        'contact_phone' => '',
        'contact_address' => '',
        'social_links' => '{}',
        'posts_per_page' => '10',
        'homepage_layout' => 'feed',
        'show_stories' => '1',
        'footer_text' => '',
        'copyright_text' => '',
        'color_primary' => '#111111',
        'color_accent' => '#ff3b30',
        'color_background' => '#ffffff',
        'dark_mode' => 'auto',
        'card_radius' => '28',
        'comments_enabled' => '1',
        'comments_moderation' => '1',
        'seo_title_format' => '{title} — {site}',
        'seo_default_description' => '',
        'seo_default_image' => '',
        'seo_twitter_handle' => '',
        'seo_google_verification' => '',
        'seo_bing_verification' => '',
        'seo_noindex' => '0',
        'seo_robots_extra' => '',
        'seo_sitemap_pages' => '1',
        'seo_sitemap_categories' => '1',
        'seo_sitemap_tags' => '1',
        'security_max_attempts' => '5',
        'security_lockout_minutes' => '15',
        'security_session_timeout' => '120',
        'upload_max_image_mb' => '10',
        'upload_max_video_mb' => '100',
        'maintenance_mode' => '0',
        'analytics_code' => '',
    ];

    public static function all(): array
    {
        if (self::$cache === null) {
            $rows = App::db()->fetchAll('SELECT name, value FROM settings');
            $vals = [];
            foreach ($rows as $r) {
                $vals[$r['name']] = (string) $r['value'];
            }
            self::$cache = array_merge(self::DEFAULTS, $vals);
        }
        return self::$cache;
    }

    public static function get(string $key, ?string $default = null): ?string
    {
        $all = self::all();
        return $all[$key] ?? $default;
    }

    public static function json(string $key): array
    {
        $v = json_decode((string) self::get($key, '{}'), true);
        return is_array($v) ? $v : [];
    }

    public static function set(string $key, ?string $value): void
    {
        App::db()->query(
            'INSERT INTO settings (name, value) VALUES (:n, :v) ON DUPLICATE KEY UPDATE value = VALUES(value)',
            ['n' => $key, 'v' => $value]
        );
        if (self::$cache !== null) {
            self::$cache[$key] = (string) $value;
        }
    }

    public static function setMany(array $values): void
    {
        foreach ($values as $k => $v) {
            self::set((string) $k, $v === null ? null : (string) $v);
        }
    }
}
