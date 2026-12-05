<?php
$nav = $nav ?? '';
$siteName = (string) setting('site_name');
$owner = owner();
$primary = hex_color(setting('color_primary'), '#111111');
$accent = hex_color(setting('color_accent'), '#ff3b30');
$bgColor = hex_color(setting('color_background'), '#ffffff');
$radius = max(8, min(40, (int) setting('card_radius', '28')));
$themeDefault = in_array(setting('dark_mode'), ['light', 'dark', 'auto'], true) ? setting('dark_mode') : 'auto';
$drawerMenu = App\Models\Taxonomy::menu('drawer');
$footerMenu = App\Models\Taxonomy::menu('footer');
$sideCats = App\Models\Taxonomy::categories(true);
$lang = (string) setting('site_language', 'az');
$favicon = setting('site_favicon');
$logo = setting('site_logo');
?>
<!DOCTYPE html>
<html lang="<?= e($lang) ?>" data-theme="light" data-theme-default="<?= e($themeDefault) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<?php require __DIR__ . '/partials/seo.php'; ?>
<meta name="theme-color" content="<?= e($bgColor) ?>">
<meta name="csrf-token" content="<?= e(csrf_token()) ?>">
<?php if ($favicon): ?><link rel="icon" href="<?= e(media_url($favicon)) ?>"><link rel="apple-touch-icon" href="<?= e(media_url($favicon)) ?>"><?php else: ?><link rel="icon" href="data:image/svg+xml,<?= rawurlencode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="' . $primary . '"/><text x="32" y="43" font-family="Arial" font-weight="700" font-size="32" fill="#fff" text-anchor="middle">' . e(mb_strtoupper(mb_substr($siteName, 0, 1))) . '</text></svg>') ?>"><?php endif; ?>
<link rel="alternate" type="application/rss+xml" title="<?= e($siteName) ?>" href="<?= e(abs_url('/feed')) ?>">
<link rel="stylesheet" href="<?= asset('assets/css/app.css') ?>">
<style>:root{--primary:<?= $primary ?>;--accent:<?= $accent ?>;--bg-light:<?= $bgColor ?>;--radius:<?= $radius ?>px}</style>
<script>(function(){try{var t=localStorage.getItem('theme')||'<?= e($themeDefault) ?>';if(t==='auto'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)}catch(e){}})();</script>
<?php if (setting('analytics_code')): ?><?= setting('analytics_code') /* admin-provided analytics snippet */ ?><?php endif; ?>
</head>
<body class="nav-<?= e($nav ?: 'none') ?> layout-<?= e(setting('homepage_layout', 'feed')) ?>">
<?php require VIEW_PATH . '/shared/icons.php'; ?>
<a class="skip-link" href="#main">Skip to content</a>

<header class="topbar" id="topbar">
  <button class="icon-btn" type="button" data-open="drawer" aria-label="Open menu" aria-controls="drawer" aria-expanded="false"><?= icon('grid') ?></button>
  <a class="brand" href="<?= e(url('/')) ?>" aria-label="<?= e($siteName) ?> home">
    <?php if ($logo): ?><img src="<?= e(media_url($logo)) ?>" alt="<?= e($siteName) ?>" class="brand-logo" height="32"><?php else: ?><span><?= e($siteName) ?></span><?php endif; ?>
  </a>
  <div class="topbar-actions">
    <button class="icon-btn" type="button" data-open="search" aria-label="Search" aria-controls="search-panel"><?= icon('search') ?></button>
    <button class="icon-btn notif-btn" type="button" data-open="notifications" aria-label="Notifications" aria-controls="notif-panel"><?= icon('bell') ?><span class="notif-dot" hidden></span></button>
  </div>
</header>

<div class="shell">
  <aside class="side-left" aria-label="Sidebar navigation">
    <nav class="side-nav">
      <a href="<?= e(url('/')) ?>" class="<?= $nav === 'home' ? 'active' : '' ?>"><?= icon('home') ?><span>Home</span></a>
      <a href="<?= e(url('/explore')) ?>" class="<?= $nav === 'explore' ? 'active' : '' ?>"><?= icon('compass') ?><span>Explore</span></a>
      <a href="<?= e(url('/likes')) ?>" class="<?= $nav === 'likes' ? 'active' : '' ?>"><?= icon('heart') ?><span>Likes</span></a>
      <a href="<?= e(url('/profile')) ?>" class="<?= $nav === 'profile' ? 'active' : '' ?>"><?= icon('user') ?><span>Profile</span></a>
      <button type="button" data-open="search"><?= icon('search') ?><span>Search</span></button>
      <button type="button" data-open="notifications"><?= icon('bell') ?><span>Notifications</span></button>
    </nav>
    <?php if ($sideCats): ?>
      <div class="side-block">
        <h3 lang="en">Categories</h3>
        <?php foreach ($sideCats as $c): ?>
          <a class="side-link" href="<?= e(url('/category/' . $c['slug'])) ?>"><span><?= e($c['name']) ?></span><small><?= (int) $c['post_count'] ?></small></a>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
    <?php if (is_admin()): ?><a class="btn btn-dark btn-block side-admin" href="<?= e(url('/admin')) ?>"><?= icon('dashboard') ?> Dashboard</a><?php endif; ?>
  </aside>

  <main id="main" class="main" tabindex="-1">
    <?php foreach (flashes() as $f): ?>
      <div class="flash flash-<?= e($f['type']) ?>" role="status"><?= e($f['message']) ?><button type="button" class="flash-x" aria-label="Dismiss">×</button></div>
    <?php endforeach; ?>
    <?= $content ?>
  </main>

  <aside class="side-right" aria-label="About">
    <?php require __DIR__ . '/partials/sidebar.php'; ?>
  </aside>
</div>

<footer class="site-footer">
  <?php if ($footerMenu): ?>
    <nav class="footer-nav"><?php foreach ($footerMenu as $m): ?><a href="<?= e(link_url($m['url'])) ?>"<?= $m['target'] === '_blank' ? ' target="_blank" rel="noopener"' : '' ?>><?= e($m['label']) ?></a><?php endforeach; ?></nav>
  <?php endif; ?>
  <?php if (setting('footer_text')): ?><p class="footer-text"><?= nl2br(e(setting('footer_text'))) ?></p><?php endif; ?>
  <p class="copyright"><?= e(setting('copyright_text') ?: '© ' . date('Y') . ' ' . $siteName) ?></p>
</footer>

<nav class="bottom-nav" aria-label="Main navigation">
  <a href="<?= e(url('/')) ?>" class="<?= $nav === 'home' ? 'active' : '' ?>" aria-label="Home"<?= $nav === 'home' ? ' aria-current="page"' : '' ?>><?= icon('home') ?></a>
  <a href="<?= e(url('/explore')) ?>" class="<?= $nav === 'explore' ? 'active' : '' ?>" aria-label="Explore"<?= $nav === 'explore' ? ' aria-current="page"' : '' ?>><?= icon('compass', 'icon-compass') ?></a>
  <a href="<?= e(url('/likes')) ?>" class="<?= $nav === 'likes' ? 'active' : '' ?>" aria-label="Likes"<?= $nav === 'likes' ? ' aria-current="page"' : '' ?>><?= icon('heart') ?></a>
  <a href="<?= e(url('/profile')) ?>" class="<?= $nav === 'profile' ? 'active' : '' ?>" aria-label="Profile"<?= $nav === 'profile' ? ' aria-current="page"' : '' ?>><?= icon('user') ?></a>
</nav>

<!-- Drawer -->
<div class="overlay" data-overlay hidden></div>
<aside class="drawer" id="drawer" aria-label="Menu" aria-hidden="true">
  <div class="drawer-head">
    <a href="<?= e(url('/profile')) ?>" class="drawer-profile">
      <?php if (!empty($owner['avatar'])): ?><img src="<?= e(media_url($owner['avatar'])) ?>" alt="" width="48" height="48"><?php else: ?><span class="avatar-fallback"><?= e(mb_strtoupper(mb_substr($owner['full_name'] ?? $siteName, 0, 1))) ?></span><?php endif; ?>
      <span><strong><?= e($owner['full_name'] ?? $siteName) ?></strong><small>@<?= e($owner['username'] ?? '') ?></small></span>
    </a>
    <button class="icon-btn" type="button" data-close aria-label="Close menu"><?= icon('close') ?></button>
  </div>
  <nav class="drawer-nav">
    <?php foreach ($drawerMenu as $m): ?>
      <a href="<?= e(link_url($m['url'])) ?>"<?= $m['target'] === '_blank' ? ' target="_blank" rel="noopener"' : '' ?>><?= e($m['label']) ?><?= icon('chev-right') ?></a>
    <?php endforeach; ?>
  </nav>
  <?php if ($sideCats): ?>
    <h3 class="drawer-title" lang="en">Categories</h3>
    <div class="chips"><?php foreach ($sideCats as $c): ?><a class="chip" href="<?= e(url('/category/' . $c['slug'])) ?>"><?= e($c['name']) ?></a><?php endforeach; ?></div>
  <?php endif; ?>
  <h3 class="drawer-title" lang="en">Appearance</h3>
  <div class="theme-switch" role="radiogroup" aria-label="Theme">
    <button type="button" data-theme-set="light"><?= icon('sun') ?> Light</button>
    <button type="button" data-theme-set="dark"><?= icon('moon') ?> Dark</button>
    <button type="button" data-theme-set="auto"><?= icon('auto') ?> Auto</button>
  </div>
  <?php if (is_admin()): ?><a class="btn btn-dark btn-block" href="<?= e(url('/admin')) ?>"><?= icon('dashboard') ?> Admin dashboard</a><?php endif; ?>
</aside>

<!-- Search -->
<div class="search-panel" id="search-panel" role="dialog" aria-modal="true" aria-label="Search" hidden>
  <form class="search-box" action="<?= e(url('/search')) ?>" method="get" role="search">
    <?= icon('search') ?>
    <input type="search" name="q" placeholder="Search posts, topics, tags…" autocomplete="off" aria-label="Search" maxlength="100">
    <button type="button" class="icon-btn" data-close aria-label="Close search"><?= icon('close') ?></button>
  </form>
  <div class="search-results" aria-live="polite"></div>
</div>

<!-- Notifications -->
<div class="notif-panel" id="notif-panel" role="dialog" aria-label="Notifications" hidden>
  <div class="notif-head"><strong>Notifications</strong><button type="button" class="link-btn" data-mark-read>Mark all as read</button></div>
  <div class="notif-list"><p class="muted center pad">Loading…</p></div>
</div>

<!-- Story viewer -->
<div class="story-viewer" id="story-viewer" role="dialog" aria-modal="true" aria-label="Stories" hidden>
  <div class="sv-frame">
    <div class="sv-progress"></div>
    <div class="sv-head">
      <span class="sv-avatar"><?php if (!empty($owner['avatar'])): ?><img src="<?= e(media_url($owner['avatar'])) ?>" alt=""><?php else: ?><?= e(mb_strtoupper(mb_substr($siteName, 0, 1))) ?><?php endif; ?></span>
      <span class="sv-meta"><strong class="sv-title"></strong><small class="sv-time"></small></span>
      <button type="button" class="sv-btn sv-sound" aria-label="Toggle sound" hidden><?= icon('mute') ?></button>
      <button type="button" class="sv-btn sv-pause" aria-label="Pause"><?= icon('pause') ?></button>
      <button type="button" class="sv-btn sv-close" aria-label="Close stories"><?= icon('close') ?></button>
    </div>
    <div class="sv-media"></div>
    <button type="button" class="sv-nav sv-prev" aria-label="Previous story"><?= icon('chev-left') ?></button>
    <button type="button" class="sv-nav sv-next" aria-label="Next story"><?= icon('chev-right') ?></button>
    <a class="sv-link" href="#" hidden><?= icon('link') ?><span></span></a>
  </div>
</div>

<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>

<script>window.APP=<?= json_encode(['base' => App\Core\Request::basePath(), 'csrf' => csrf_token(), 'site' => $siteName], JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_UNESCAPED_UNICODE) ?>;</script>
<script src="<?= asset('assets/js/app.js') ?>" defer></script>
</body>
</html>
