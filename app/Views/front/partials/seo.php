<?php
/** @var array $seo */
$seo = $seo ?? [];
$siteName = (string) setting('site_name');
if (!empty($seo['raw_title'])) {
    $fullTitle = $seo['raw_title'];
} elseif (!empty($seo['title'])) {
    $fullTitle = strtr((string) setting('seo_title_format', '{title} — {site}'), ['{title}' => $seo['title'], '{site}' => $siteName]);
} else {
    $fullTitle = $siteName;
}
$desc = trim((string) ($seo['description'] ?? '')) ?: (string) (setting('seo_default_description') ?: setting('site_description'));
$desc = text_excerpt($desc, 300);
$canonical = $seo['canonical'] ?? abs_url(App\Core\Request::path());
$image = $seo['image'] ?? (setting('seo_default_image') ? abs_url((string) setting('seo_default_image')) : (setting('site_logo') ? abs_url((string) setting('site_logo')) : null));
$noindex = !empty($seo['noindex']) || setting('seo_noindex') === '1';
$type = $seo['type'] ?? 'website';
$twitter = ltrim((string) setting('seo_twitter_handle'), '@');
?>
<title><?= e($fullTitle) ?></title>
<meta name="description" content="<?= e($desc) ?>">
<?php if ($noindex): ?><meta name="robots" content="noindex, nofollow"><?php else: ?><meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1"><?php endif; ?>
<link rel="canonical" href="<?= e($canonical) ?>">
<meta property="og:site_name" content="<?= e($siteName) ?>">
<meta property="og:locale" content="<?= e(str_replace('-', '_', (string) setting('site_language', 'az'))) ?>">
<meta property="og:type" content="<?= e($type) ?>">
<meta property="og:title" content="<?= e($seo['title'] ?? $fullTitle) ?>">
<meta property="og:description" content="<?= e($desc) ?>">
<meta property="og:url" content="<?= e($canonical) ?>">
<?php if ($image): ?>
<meta property="og:image" content="<?= e($image) ?>">
<meta name="twitter:image" content="<?= e($image) ?>">
<?php endif; ?>
<?php if (!empty($seo['published_time'])): ?><meta property="article:published_time" content="<?= e($seo['published_time']) ?>"><?php endif; ?>
<?php if (!empty($seo['modified_time'])): ?><meta property="article:modified_time" content="<?= e($seo['modified_time']) ?>"><?php endif; ?>
<?php if (!empty($seo['section'])): ?><meta property="article:section" content="<?= e($seo['section']) ?>"><?php endif; ?>
<?php foreach ($seo['tags'] ?? [] as $t): ?><meta property="article:tag" content="<?= e($t) ?>">
<?php endforeach; ?>
<meta name="twitter:card" content="<?= $image ? 'summary_large_image' : 'summary' ?>">
<meta name="twitter:title" content="<?= e($seo['title'] ?? $fullTitle) ?>">
<meta name="twitter:description" content="<?= e($desc) ?>">
<?php if ($twitter !== ''): ?><meta name="twitter:site" content="@<?= e($twitter) ?>"><meta name="twitter:creator" content="@<?= e($twitter) ?>"><?php endif; ?>
<?php if (setting('seo_google_verification')): ?><meta name="google-site-verification" content="<?= e(setting('seo_google_verification')) ?>"><?php endif; ?>
<?php if (setting('seo_bing_verification')): ?><meta name="msvalidate.01" content="<?= e(setting('seo_bing_verification')) ?>"><?php endif; ?>
<?php foreach ($seo['schema'] ?? [] as $schema): ?>
<script type="application/ld+json"><?= json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
<?php endforeach; ?>
