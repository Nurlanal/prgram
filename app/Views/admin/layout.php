<?php
$me = admin();
$c = (function () {
    $db = db();
    return [
        'comments' => (int) $db->value("SELECT COUNT(*) FROM comments WHERE status = 'pending'"),
        'drafts' => (int) $db->value("SELECT COUNT(*) FROM posts WHERE status = 'draft'"),
    ];
})();
$menu = [
    ['dashboard', '/admin', 'dashboard', 'Dashboard'],
    ['posts', '/admin/posts', 'file', 'Posts', $c['drafts'] ? $c['drafts'] . ' drafts' : null],
    ['new-post', '/admin/posts/new', 'plus', 'Add New Post'],
    ['categories', '/admin/categories', 'folder', 'Categories'],
    ['tags', '/admin/tags', 'hash', 'Tags'],
    ['stories', '/admin/stories', 'stories', 'Stories'],
    ['media', '/admin/media', 'image', 'Media Library'],
    ['comments', '/admin/comments', 'message', 'Comments', $c['comments'] ?: null],
    ['pages', '/admin/pages', 'page', 'Pages'],
    ['menus', '/admin/menus', 'menu', 'Navigation Menus'],
    ['appearance', '/admin/appearance', 'palette', 'Appearance'],
    ['seo', '/admin/seo', 'globe', 'SEO Settings'],
    ['settings', '/admin/settings', 'settings', 'General Settings'],
    ['backup', '/admin/backup', 'database', 'Backup'],
    ['security', '/admin/security', 'shield', 'Security'],
    ['profile', '/admin/profile', 'user', 'Profile'],
];
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="csrf-token" content="<?= e(csrf_token()) ?>">
<title><?= e($title) ?> · <?= e(setting('site_name')) ?> admin</title>
<?php if (setting('site_favicon')): ?><link rel="icon" href="<?= e(media_url(setting('site_favicon'))) ?>"><?php endif; ?>
<link rel="stylesheet" href="<?= asset('assets/css/admin.css') ?>">
</head>
<body class="admin">
<?php require VIEW_PATH . '/shared/icons.php'; ?>
<aside class="sidebar" id="sidebar">
  <a class="sb-brand" href="<?= e(url('/admin')) ?>"><span class="logo-dot"></span><span><?= e(setting('site_name')) ?></span></a>
  <nav class="sb-nav">
    <?php foreach ($menu as $m): ?>
      <a href="<?= e(url($m[1])) ?>" class="<?= ($active ?? '') === $m[0] ? 'active' : '' ?>"><?= icon($m[2]) ?><span><?= e($m[3]) ?></span><?php if (!empty($m[4])): ?><em class="sb-count"><?= e((string) $m[4]) ?></em><?php endif; ?></a>
    <?php endforeach; ?>
    <form method="post" action="<?= e(url('/admin/logout')) ?>" class="sb-logout"><?= csrf_field() ?><button type="submit"><?= icon('logout') ?><span>Logout</span></button></form>
  </nav>
</aside>
<div class="sb-backdrop" data-sb-close></div>
<div class="admin-main">
  <header class="admin-top">
    <button type="button" class="icon-btn sb-toggle" data-sb-toggle aria-label="Toggle menu"><?= icon('menu') ?></button>
    <h1 class="admin-title"><?= e($title) ?></h1>
    <div class="top-actions">
      <a class="btn btn-light btn-sm hide-sm" href="<?= e(url('/admin/posts/new')) ?>"><?= icon('plus') ?> New post</a>
      <a class="icon-btn" href="<?= e(url('/')) ?>" target="_blank" rel="noopener" title="View website" aria-label="View website"><?= icon('external') ?></a>
      <a class="top-user" href="<?= e(url('/admin/profile')) ?>" title="Profile">
        <?php if (!empty($me['avatar'])): ?><img src="<?= e(media_url($me['avatar'])) ?>" alt="" width="36" height="36"><?php else: ?><span><?= e(mb_strtoupper(mb_substr($me['full_name'] ?? 'A', 0, 1))) ?></span><?php endif; ?>
      </a>
    </div>
  </header>
  <main class="admin-content">
    <?php foreach (flashes() as $f): ?>
      <div class="alert alert-<?= e($f['type']) ?>" role="status"><?= e($f['message']) ?><button type="button" class="alert-x" aria-label="Dismiss">×</button></div>
    <?php endforeach; ?>
    <?= $content ?>
  </main>
</div>

<!-- Media picker modal (shared) -->
<div class="modal" id="media-modal" hidden role="dialog" aria-modal="true" aria-labelledby="mm-title">
  <div class="modal-box modal-lg">
    <div class="modal-head">
      <h2 id="mm-title">Media library</h2>
      <button type="button" class="icon-btn" data-modal-close aria-label="Close"><?= icon('close') ?></button>
    </div>
    <div class="mm-toolbar">
      <input type="search" class="input" placeholder="Search media…" data-mm-search>
      <select class="input" data-mm-type><option value="">All types</option><option value="image">Images</option><option value="video">Videos</option></select>
      <label class="btn btn-primary btn-sm mm-upload"><?= icon('upload') ?> Upload<input type="file" multiple accept="<?= e(App\Core\MediaService::accept()) ?>" hidden data-mm-file></label>
    </div>
    <div class="mm-progress" hidden><div></div></div>
    <div class="mm-grid" data-mm-grid></div>
    <div class="mm-more"><button type="button" class="btn btn-light btn-sm" data-mm-more hidden>Load more</button></div>
    <div class="modal-foot">
      <span class="muted small" data-mm-selected>No file selected</span>
      <button type="button" class="btn btn-primary" data-mm-insert disabled>Select</button>
    </div>
  </div>
</div>

<div class="toast" id="toast" hidden></div>
<script>window.ADMIN=<?= json_encode(['base' => App\Core\Request::basePath(), 'csrf' => csrf_token(), 'maxUpload' => min(ini_bytes((string) ini_get('upload_max_filesize')), ini_bytes((string) ini_get('post_max_size')))], JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) ?>;</script>
<script src="<?= asset('assets/js/admin.js') ?>" defer></script>
<?php if (!empty($useEditor)): ?><script src="<?= asset('assets/js/editor.js') ?>" defer></script><?php endif; ?>
</body>
</html>
