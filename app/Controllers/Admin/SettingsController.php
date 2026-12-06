<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Request;
use App\Core\Response;
use App\Core\Settings;

final class SettingsController extends AdminController
{
    private function mediaByPath(?string $path): ?array
    {
        return $path ? db()->fetch('SELECT * FROM media WHERE file_path = :p', ['p' => $path]) : null;
    }

    /** Returns a media path posted by a media field, if it exists in the library. */
    private function mediaPath(string $field, ?string $type = 'image'): string
    {
        $p = Request::str($field, '', 255);
        if ($p === '') {
            return '';
        }
        $row = $this->mediaByPath($p);
        return $row && (!$type || $row['media_type'] === $type) ? $row['file_path'] : '';
    }

    public function general(): void
    {
        $this->view('settings/general', [
            's' => Settings::all(),
            'logo' => $this->mediaByPath(setting('site_logo')),
            'favicon' => $this->mediaByPath(setting('site_favicon')),
            'social' => Settings::json('social_links'),
        ], 'General Settings', 'settings');
    }

    public function saveGeneral(): void
    {
        $url = rtrim(Request::str('site_url', '', 255), '/');
        $tz = Request::str('timezone', 'Asia/Baku');
        $errors = [];
        if (Request::str('site_name') === '') {
            $errors[] = __('Website name is required.');
        }
        if (!preg_match('#^https?://#i', $url) || !parse_url($url, PHP_URL_HOST)) {
            $errors[] = __('Website URL must be a full URL like https://nurlan.az');
        }
        if (!in_array($tz, \DateTimeZone::listIdentifiers(), true)) {
            $errors[] = __('Invalid time zone.');
        }
        $email = Request::str('contact_email', '', 190);
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors[] = __('Contact e-mail is invalid.');
        }
        if ($errors) {
            flash('error', implode(' ', $errors));
            Response::redirect('/admin/settings');
        }
        $social = [];
        foreach (array_keys(social_networks()) as $net) {
            $v = safe_url(Request::str('social_' . $net, '', 300), false);
            if ($v !== '') {
                $social[$net] = $v;
            }
        }
        Settings::setMany([
            'site_name' => Request::str('site_name', '', 120),
            'site_tagline' => Request::str('site_tagline', '', 160),
            'site_description' => Request::str('site_description', '', 320),
            'site_url' => $url,
            'site_logo' => $this->mediaPath('site_logo'),
            'site_favicon' => $this->mediaPath('site_favicon'),
            'site_language' => \App\Core\Lang::valid(Request::str('site_language')) ? Request::str('site_language') : 'az',
            'timezone' => $tz,
            'date_format' => in_array(Request::str('date_format'), ['d M Y', 'd.m.Y', 'Y-m-d', 'M j, Y', 'j F Y'], true) ? Request::str('date_format') : 'd M Y',
            'contact_email' => $email,
            'contact_phone' => Request::str('contact_phone', '', 40),
            'contact_address' => Request::str('contact_address', '', 255),
            'social_links' => json_encode($social, JSON_UNESCAPED_SLASHES),
            'posts_per_page' => (string) max(1, min(50, Request::int('posts_per_page', 10))),
            'homepage_layout' => Request::str('homepage_layout') === 'grid' ? 'grid' : 'feed',
            'show_stories' => Request::bool('show_stories') ? '1' : '0',
            'footer_text' => Request::str('footer_text', '', 1000),
            'copyright_text' => Request::str('copyright_text', '', 255),
            'comments_enabled' => Request::bool('comments_enabled') ? '1' : '0',
            'comments_moderation' => Request::bool('comments_moderation') ? '1' : '0',
            'upload_max_image_mb' => (string) max(1, min(100, Request::int('upload_max_image_mb', 10))),
            'upload_max_video_mb' => (string) max(1, min(2048, Request::int('upload_max_video_mb', 100))),
            'maintenance_mode' => Request::bool('maintenance_mode') ? '1' : '0',
            'analytics_code' => (string) ($_POST['analytics_code'] ?? ''),
        ]);
        log_activity('settings', 'Updated general settings');
        flash('success', __('Settings saved.'));
        Response::redirect('/admin/settings');
    }

    public function appearance(): void
    {
        $this->view('settings/appearance', ['s' => Settings::all()], 'Appearance', 'appearance');
    }

    public function saveAppearance(): void
    {
        Settings::setMany([
            'color_primary' => hex_color(Request::str('color_primary'), '#111111'),
            'color_accent' => hex_color(Request::str('color_accent'), '#ff3b30'),
            'color_background' => hex_color(Request::str('color_background'), '#ffffff'),
            'dark_mode' => in_array(Request::str('dark_mode'), ['light', 'dark', 'auto'], true) ? Request::str('dark_mode') : 'auto',
            'card_radius' => (string) max(8, min(40, Request::int('card_radius', 28))),
            'homepage_layout' => Request::str('homepage_layout') === 'grid' ? 'grid' : 'feed',
            'show_stories' => Request::bool('show_stories') ? '1' : '0',
        ]);
        log_activity('settings', 'Updated appearance');
        flash('success', __('Appearance saved.'));
        Response::redirect('/admin/appearance');
    }

    public function seo(): void
    {
        $this->view('settings/seo', ['s' => Settings::all(), 'ogImage' => $this->mediaByPath(setting('seo_default_image'))], 'SEO Settings', 'seo');
    }

    public function saveSeo(): void
    {
        $format = Request::str('seo_title_format', '{title} — {site}', 120);
        if (!str_contains($format, '{title}')) {
            $format = '{title} — {site}';
        }
        Settings::setMany([
            'seo_title_format' => $format,
            'seo_default_description' => Request::str('seo_default_description', '', 320),
            'seo_default_image' => $this->mediaPath('seo_default_image'),
            'seo_twitter_handle' => preg_replace('/[^A-Za-z0-9_]/', '', Request::str('seo_twitter_handle', '', 40)),
            'seo_google_verification' => preg_replace('/[^A-Za-z0-9_\-]/', '', Request::str('seo_google_verification', '', 120)),
            'seo_bing_verification' => preg_replace('/[^A-Za-z0-9_\-]/', '', Request::str('seo_bing_verification', '', 120)),
            'seo_noindex' => Request::bool('seo_noindex') ? '1' : '0',
            'seo_robots_extra' => Request::str('seo_robots_extra', '', 2000),
            'seo_sitemap_pages' => Request::bool('seo_sitemap_pages') ? '1' : '0',
            'seo_sitemap_categories' => Request::bool('seo_sitemap_categories') ? '1' : '0',
            'seo_sitemap_tags' => Request::bool('seo_sitemap_tags') ? '1' : '0',
        ]);
        log_activity('settings', 'Updated SEO settings');
        flash('success', __('SEO settings saved.'));
        Response::redirect('/admin/seo');
    }
}
