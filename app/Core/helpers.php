<?php
declare(strict_types=1);

use App\Core\App;
use App\Core\Auth;
use App\Core\Csrf;
use App\Core\Request;
use App\Core\Settings;
use App\Core\View;

/** Translate an interface string (see App\Core\Lang). */
function __(string $text, array $replace = []): string
{
    return \App\Core\Lang::get($text, $replace);
}

/** Current interface locale code (az|en). */
function locale(): string
{
    return \App\Core\Lang::locale();
}

/** URL that switches the interface language and returns to the current page. */
function lang_url(string $code): string
{
    $back = (string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    $base = \App\Core\Request::basePath();
    if ($base !== '' && str_starts_with($back, $base)) {
        $back = substr($back, strlen($base));
    }
    $q = (string) parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_QUERY);
    return url('/lang/' . $code) . '?r=' . rawurlencode(($back ?: '/') . ($q !== '' ? '?' . $q : ''));
}

/** Escape for HTML output. */
function e(mixed $value): string
{
    return htmlspecialchars((string) ($value ?? ''), ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
}

/** Relative URL including the base path (sub-folder installs). */
function url(string $path = '/', array $query = []): string
{
    if (preg_match('#^(https?:)?//#i', $path)) {
        return $path;
    }
    $u = Request::basePath() . '/' . ltrim($path, '/');
    if ($query) {
        $u .= (str_contains($u, '?') ? '&' : '?') . http_build_query($query);
    }
    return $u;
}

/** Absolute URL (for canonical, sitemap, Open Graph). */
function abs_url(string $path = '/'): string
{
    if (preg_match('#^https?://#i', $path)) {
        return $path;
    }
    $base = App::isInstalled() ? rtrim((string) Settings::get('site_url', ''), '/') : '';
    if ($base === '') {
        $base = Request::origin() . Request::basePath();
    }
    return $base . '/' . ltrim($path, '/');
}

/** Asset URL with cache-busting version; prefers minified build if present. */
function asset(string $path): string
{
    $path = ltrim($path, '/');
    if (preg_match('#^assets/(css|js)/(.+)\.(css|js)$#', $path, $m)) {
        $min = "assets/dist/{$m[2]}.min.{$m[3]}";
        $src = BASE_PATH . '/' . $path;
        if (is_file(BASE_PATH . '/' . $min) && (!is_file($src) || filemtime(BASE_PATH . '/' . $min) >= filemtime($src))) {
            $path = $min;
        }
    }
    $file = BASE_PATH . '/' . $path;
    $v = is_file($file) ? (string) filemtime($file) : APP_VERSION;
    return url($path) . '?v=' . $v;
}

function setting(string $key, ?string $default = null): ?string
{
    return Settings::get($key, $default);
}

function now(): string
{
    return date('Y-m-d H:i:s');
}

function db(): \App\Core\Database
{
    return App::db();
}

function csrf_field(): string
{
    return Csrf::field();
}

function csrf_token(): string
{
    return Csrf::token();
}

function flash(string $type, string $message): void
{
    $_SESSION['_flash'][] = ['type' => $type, 'message' => $message];
}

function flashes(): array
{
    $f = $_SESSION['_flash'] ?? [];
    unset($_SESSION['_flash']);
    return $f;
}

function set_old(array $data): void
{
    unset($data['_csrf'], $data['password'], $data['password_confirm'], $data['current_password']);
    $_SESSION['_old'] = $data;
}

function old(string $key, mixed $default = ''): mixed
{
    static $old = null;
    if ($old === null) {
        $old = $_SESSION['_old'] ?? [];
        unset($_SESSION['_old']);
    }
    return $old[$key] ?? $default;
}

function abort(int $code = 404, string $message = ''): never
{
    http_response_code($code);
    if (Request::wantsJson()) {
        \App\Core\Response::json(['ok' => false, 'error' => $message !== '' ? __($message) : __('Not found')], $code);
    }
    $tpl = $code === 404 ? 'errors/404' : 'errors/generic';
    try {
        if (App::isInstalled() && $code === 404) {
            View::render($tpl, ['seo' => ['title' => __('Page not found'), 'noindex' => true], 'message' => $message !== '' ? __($message) : '', 'code' => $code]);
        } else {
            View::render('errors/generic', ['message' => $message !== '' ? __($message) : '', 'code' => $code], null);
        }
    } catch (Throwable $e) {
        echo e($message ?: __('Error') . ' ' . $code);
    }
    exit;
}

function redirect(string $to): never
{
    \App\Core\Response::redirect($to);
}

/** Convert any text into an URL slug (supports Azerbaijani, Turkish and Cyrillic letters). */
function slugify(string $text, int $max = 180): string
{
    $map = [
        'ə' => 'e', 'Ə' => 'e', 'ı' => 'i', 'İ' => 'i', 'ğ' => 'g', 'Ğ' => 'g', 'ş' => 's', 'Ş' => 's',
        'ç' => 'c', 'Ç' => 'c', 'ö' => 'o', 'Ö' => 'o', 'ü' => 'u', 'Ü' => 'u', 'ß' => 'ss',
    ];
    $text = strtr($text, $map);
    if (function_exists('transliterator_transliterate')) {
        $t = transliterator_transliterate('Any-Latin; Latin-ASCII; Lower()', $text);
        if (is_string($t)) {
            $text = $t;
        }
    } else {
        $t = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $text);
        if (is_string($t)) {
            $text = $t;
        }
    }
    $text = strtolower($text);
    $text = preg_replace('/[^a-z0-9]+/', '-', $text) ?? '';
    $text = trim($text, '-');
    if (strlen($text) > $max) {
        $text = rtrim(substr($text, 0, $max), '-');
    }
    return $text;
}

/** Ensures slug uniqueness in a table. */
function unique_slug(string $table, string $base, ?int $ignoreId = null): string
{
    $base = slugify($base) ?: 'item';
    $slug = $base;
    $i = 2;
    while (true) {
        $params = ['s' => $slug];
        $sql = "SELECT id FROM `$table` WHERE slug = :s";
        if ($ignoreId) {
            $sql .= ' AND id <> :id';
            $params['id'] = $ignoreId;
        }
        if (!db()->value($sql, $params)) {
            return $slug;
        }
        $slug = $base . '-' . $i++;
    }
}

function icon(string $name, string $class = ''): string
{
    return '<svg class="icon ' . e($class) . '" aria-hidden="true" focusable="false"><use href="#i-' . e($name) . '"></use></svg>';
}

function media_url(?string $path): string
{
    if (!$path) {
        return '';
    }
    if (preg_match('#^https?://#i', $path)) {
        return $path;
    }
    return url($path);
}

/** Decodes media "sizes" JSON into [label => path]. */
function media_sizes(?array $media): array
{
    if (!$media || empty($media['sizes'])) {
        return [];
    }
    $s = is_array($media['sizes']) ? $media['sizes'] : json_decode((string) $media['sizes'], true);
    return is_array($s) ? $s : [];
}

/** Best URL for a media row at a given size label. */
function media_src(?array $media, string $size = 'large'): string
{
    if (!$media) {
        return '';
    }
    $sizes = media_sizes($media);
    if (isset($sizes[$size]['path'])) {
        return media_url($sizes[$size]['path']);
    }
    return media_url($media['file_path'] ?? '');
}

function media_srcset(?array $media): string
{
    $out = [];
    foreach (media_sizes($media) as $label => $s) {
        if ($label === 'thumb' || empty($s['path'])) {
            continue;
        }
        $out[] = media_url($s['path']) . ' ' . (int) $s['width'] . 'w';
    }
    if ($media && !empty($media['width'])) {
        $out[] = media_url($media['file_path']) . ' ' . (int) $media['width'] . 'w';
    }
    return implode(', ', array_unique($out));
}

/** Responsive <img> tag with lazy loading. */
function img_tag(?array $media, string $sizes = '100vw', string $class = '', bool $eager = false, string $size = 'large'): string
{
    if (!$media) {
        return '';
    }
    $alt = $media['alt_text'] ?? ($media['title'] ?? '');
    $attrs = [
        'src' => media_src($media, $size),
        'alt' => (string) $alt,
        'class' => $class,
        'loading' => $eager ? 'eager' : 'lazy',
        'decoding' => 'async',
    ];
    $set = media_srcset($media);
    if ($set !== '') {
        $attrs['srcset'] = $set;
        $attrs['sizes'] = $sizes;
    }
    if (!empty($media['width']) && !empty($media['height'])) {
        $attrs['width'] = (string) (int) $media['width'];
        $attrs['height'] = (string) (int) $media['height'];
    }
    if ($eager) {
        $attrs['fetchpriority'] = 'high';
    }
    $html = '<img';
    foreach ($attrs as $k => $v) {
        if ($v === '' && $k !== 'alt') {
            continue;
        }
        $html .= ' ' . $k . '="' . e($v) . '"';
    }
    return $html . '>';
}

function format_date(?string $date, ?string $format = null): string
{
    if (!$date) {
        return '';
    }
    $ts = strtotime($date);
    if (!$ts) {
        return '';
    }
    $out = date($format ?? (string) setting('date_format', 'd M Y'), $ts);
    if (locale() === 'az') {
        static $names = [
            'January' => 'yanvar', 'February' => 'fevral', 'March' => 'mart', 'April' => 'aprel', 'May' => 'may', 'June' => 'iyun',
            'July' => 'iyul', 'August' => 'avqust', 'September' => 'sentyabr', 'October' => 'oktyabr', 'November' => 'noyabr', 'December' => 'dekabr',
            'Jan' => 'yan', 'Feb' => 'fev', 'Mar' => 'mar', 'Apr' => 'apr', 'Jun' => 'iyn', 'Jul' => 'iyl',
            'Aug' => 'avq', 'Sep' => 'sen', 'Oct' => 'okt', 'Nov' => 'noy', 'Dec' => 'dek',
            'Monday' => 'bazar ertəsi', 'Tuesday' => 'çərşənbə axşamı', 'Wednesday' => 'çərşənbə', 'Thursday' => 'cümə axşamı',
            'Friday' => 'cümə', 'Saturday' => 'şənbə', 'Sunday' => 'bazar',
            'Mon' => 'B.e.', 'Tue' => 'Ç.a.', 'Wed' => 'Ç.', 'Thu' => 'C.a.', 'Fri' => 'C.', 'Sat' => 'Ş.', 'Sun' => 'B.',
        ];
        $out = preg_replace_callback('/\b[A-Z][a-z]+\b/', static fn($m) => $names[$m[0]] ?? $m[0], $out);
    }
    return $out;
}

function time_ago(?string $date): string
{
    if (!$date) {
        return '';
    }
    $ts = strtotime($date);
    if (!$ts) {
        return '';
    }
    $d = time() - $ts;
    if ($d < 0) {
        return format_date($date);
    }
    return match (true) {
        $d < 60 => __('just now'),
        $d < 3600 => __(':nm ago', ['n' => (int) floor($d / 60)]),
        $d < 86400 => __(':nh ago', ['n' => (int) floor($d / 3600)]),
        $d < 604800 => __(':nd ago', ['n' => (int) floor($d / 86400)]),
        default => format_date($date),
    };
}

function number_short(int|string|null $n): string
{
    $n = (int) $n;
    return match (true) {
        $n >= 1000000 => rtrim(rtrim(number_format($n / 1000000, 1), '0'), '.') . 'M',
        $n >= 10000 => rtrim(rtrim(number_format($n / 1000, 1), '0'), '.') . 'K',
        default => (string) $n,
    };
}

function text_excerpt(?string $html, int $len = 160): string
{
    $text = html_entity_decode(strip_tags(preg_replace('/<(br|\/p|\/h\d|\/li)>/i', ' $0', (string) $html) ?? ''), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $text = trim(preg_replace('/\s+/u', ' ', $text) ?? '');
    if (mb_strlen($text) <= $len) {
        return $text;
    }
    $cut = mb_substr($text, 0, $len);
    $sp = mb_strrpos($cut, ' ');
    return rtrim(($sp > $len * 0.6 ? mb_substr($cut, 0, $sp) : $cut), " ,.;:-") . '…';
}

function reading_time(?string $html): int
{
    $words = str_word_count(strip_tags((string) $html));
    return max(1, (int) ceil($words / 220));
}

/** Anonymous, persistent visitor identifier (used for likes & unique views). */
function visitor_hash(): string
{
    static $hash = null;
    if ($hash !== null) {
        return $hash;
    }
    $id = $_COOKIE['nv'] ?? '';
    if (!is_string($id) || !preg_match('/^[a-f0-9]{32}$/', $id)) {
        $id = bin2hex(random_bytes(16));
        if (!headers_sent()) {
            setcookie('nv', $id, [
                'expires' => time() + 60 * 60 * 24 * 365 * 2,
                'path' => (Request::basePath() ?: '') . '/',
                'secure' => Request::isHttps(),
                'httponly' => true,
                'samesite' => 'Lax',
            ]);
        }
        $_COOKIE['nv'] = $id;
    }
    $hash = hash_hmac('sha256', $id, (string) App::config('app_key', 'nurlan'));
    return $hash;
}

function log_activity(string $action, string $description, ?string $entityType = null, ?int $entityId = null): void
{
    try {
        db()->insert('activity_log', [
            'admin_id' => Auth::id(),
            'action' => mb_substr($action, 0, 40),
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'description' => mb_substr($description, 0, 500),
            'ip_address' => Request::ip(),
            'created_at' => now(),
        ]);
    } catch (Throwable $e) {
        error_log('activity log failed: ' . $e->getMessage());
    }
}

/** Only allow http(s), mailto, tel, relative or anchor URLs. */
function safe_url(?string $u, bool $allowRelative = true): string
{
    $u = trim((string) $u);
    if ($u === '') {
        return '';
    }
    if (preg_match('#[\s<>"\'`\\\\]#', $u)) {
        return '';
    }
    if (preg_match('#^https?://#i', $u)) {
        return parse_url($u, PHP_URL_HOST) ? $u : '';
    }
    if (preg_match('#^(mailto|tel):.+$#i', $u)) {
        return $u;
    }
    if ($allowRelative && (str_starts_with($u, '/') && !str_starts_with($u, '//') || str_starts_with($u, '#'))) {
        return $u;
    }
    return '';
}

/** Resolves a menu/internal URL ("/explore") to a full URL with base path. */
function link_url(string $u): string
{
    return str_starts_with($u, '/') ? url($u) : $u;
}

function post_url(array $post): string
{
    return url('/post/' . $post['slug']);
}

function admin(): ?array
{
    return Auth::user();
}

function is_admin(): bool
{
    return Auth::check();
}

/** Primary (site owner) profile: the first administrator. */
function owner(): array
{
    static $owner = null;
    if ($owner === null) {
        $owner = db()->fetch('SELECT id, full_name, username, email, bio, avatar, cover, social_links, is_verified FROM administrators ORDER BY id ASC LIMIT 1') ?? [];
    }
    return $owner;
}

function social_networks(): array
{
    return [
        'instagram' => 'Instagram',
        'facebook' => 'Facebook',
        'x' => 'X (Twitter)',
        'linkedin' => 'LinkedIn',
        'youtube' => 'YouTube',
        'tiktok' => 'TikTok',
        'telegram' => 'Telegram',
        'github' => 'GitHub',
        'website' => __('Website'),
    ];
}

function json_arr(?string $json): array
{
    $v = json_decode((string) $json, true);
    return is_array($v) ? $v : [];
}

function status_badge(string $status): string
{
    $map = ['published' => 'green', 'approved' => 'green', 'draft' => 'gray', 'scheduled' => 'blue', 'pending' => 'amber', 'spam' => 'red', 'active' => 'green', 'expired' => 'gray', 'inactive' => 'gray'];
    return '<span class="badge badge-' . ($map[$status] ?? 'gray') . '">' . e(__(ucfirst($status))) . '</span>';
}

function human_bytes(int|float $bytes): string
{
    $u = ['B', 'KB', 'MB', 'GB'];
    $i = 0;
    while ($bytes >= 1024 && $i < 3) {
        $bytes /= 1024;
        $i++;
    }
    return round($bytes, $i ? 1 : 0) . ' ' . $u[$i];
}

/** Parse "64M" style ini values to bytes. */
function ini_bytes(string $v): int
{
    $v = trim($v);
    if ($v === '' || $v === '-1') {
        return PHP_INT_MAX;
    }
    $n = (int) $v;
    return match (strtolower(substr($v, -1))) {
        'g' => $n * 1024 ** 3,
        'm' => $n * 1024 ** 2,
        'k' => $n * 1024,
        default => $n,
    };
}

/** Embeddable URL for YouTube / Vimeo links (or empty string). */
function video_embed_url(?string $url): string
{
    $url = trim((string) $url);
    if (preg_match('~(?:youtube\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/)|youtu\.be/)([A-Za-z0-9_-]{11})~', $url, $m)) {
        return 'https://www.youtube-nocookie.com/embed/' . $m[1];
    }
    if (preg_match('~vimeo\.com/(?:video/)?(\d+)~', $url, $m)) {
        return 'https://player.vimeo.com/video/' . $m[1];
    }
    return '';
}

function hex_color(?string $c, string $fallback): string
{
    return preg_match('/^#[0-9a-fA-F]{6}$/', (string) $c) ? strtolower((string) $c) : $fallback;
}
