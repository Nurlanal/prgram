<?php
declare(strict_types=1);

/** @var App\Core\Router $router */

// ---------- Admin: authentication ----------
$router->get('/admin/login', 'Admin\AuthController@loginForm', ['guest']);
$router->post('/admin/login', 'Admin\AuthController@login', ['guest', 'csrf']);
$router->get('/admin/forgot', 'Admin\AuthController@forgotForm', ['guest']);
$router->post('/admin/forgot', 'Admin\AuthController@forgot', ['guest', 'csrf']);
$router->get('/admin/reset/{token:[a-f0-9]{64}}', 'Admin\AuthController@resetForm', ['guest']);
$router->post('/admin/reset/{token:[a-f0-9]{64}}', 'Admin\AuthController@reset', ['guest', 'csrf']);
$router->post('/admin/logout', 'Admin\AuthController@logout', ['auth', 'csrf']);

$A = ['auth', 'csrf'];

// ---------- Admin: dashboard & content ----------
$router->get('/admin', 'Admin\DashboardController@index', $A);

$router->get('/admin/posts', 'Admin\PostsController@index', $A);
$router->get('/admin/posts/new', 'Admin\PostsController@create', $A);
$router->get('/admin/posts/{id}/edit', 'Admin\PostsController@edit', $A);
$router->post('/admin/posts/save', 'Admin\PostsController@save', $A);
$router->post('/admin/posts/preview', 'Admin\PostsController@preview', $A);
$router->get('/admin/posts/{id}/preview', 'Admin\PostsController@previewSaved', $A);
$router->post('/admin/posts/{id}/delete', 'Admin\PostsController@delete', $A);
$router->post('/admin/posts/{id}/duplicate', 'Admin\PostsController@duplicate', $A);
$router->post('/admin/posts/bulk', 'Admin\PostsController@bulk', $A);

$router->get('/admin/categories', 'Admin\TaxonomyController@categories', $A);
$router->get('/admin/categories/{id}/edit', 'Admin\TaxonomyController@categories', $A);
$router->post('/admin/categories/save', 'Admin\TaxonomyController@saveCategory', $A);
$router->post('/admin/categories/{id}/delete', 'Admin\TaxonomyController@deleteCategory', $A);

$router->get('/admin/tags', 'Admin\TaxonomyController@tags', $A);
$router->get('/admin/tags/json', 'Admin\TaxonomyController@tagsJson', $A);
$router->get('/admin/tags/{id}/edit', 'Admin\TaxonomyController@tags', $A);
$router->post('/admin/tags/save', 'Admin\TaxonomyController@saveTag', $A);
$router->post('/admin/tags/{id}/delete', 'Admin\TaxonomyController@deleteTag', $A);

$router->get('/admin/stories', 'Admin\StoriesController@index', $A);
$router->get('/admin/stories/new', 'Admin\StoriesController@form', $A);
$router->get('/admin/stories/{id}/edit', 'Admin\StoriesController@form', $A);
$router->post('/admin/stories/save', 'Admin\StoriesController@save', $A);
$router->post('/admin/stories/{id}/toggle', 'Admin\StoriesController@toggle', $A);
$router->post('/admin/stories/{id}/delete', 'Admin\StoriesController@delete', $A);
$router->post('/admin/stories/purge', 'Admin\StoriesController@purgeExpired', $A);

$router->get('/admin/media', 'Admin\MediaController@index', $A);
$router->get('/admin/media/json', 'Admin\MediaController@json', $A);
$router->post('/admin/media/upload', 'Admin\MediaController@upload', $A);
$router->get('/admin/media/{id}', 'Admin\MediaController@show', $A);
$router->post('/admin/media/{id}/update', 'Admin\MediaController@update', $A);
$router->post('/admin/media/{id}/delete', 'Admin\MediaController@delete', $A);

$router->get('/admin/comments', 'Admin\CommentsController@index', $A);
$router->post('/admin/comments/{id}/status', 'Admin\CommentsController@status', $A);
$router->post('/admin/comments/{id}/reply', 'Admin\CommentsController@reply', $A);
$router->post('/admin/comments/{id}/delete', 'Admin\CommentsController@delete', $A);
$router->post('/admin/comments/bulk', 'Admin\CommentsController@bulk', $A);

$router->get('/admin/pages', 'Admin\PagesController@index', $A);
$router->get('/admin/pages/new', 'Admin\PagesController@form', $A);
$router->get('/admin/pages/{id}/edit', 'Admin\PagesController@form', $A);
$router->post('/admin/pages/save', 'Admin\PagesController@save', $A);
$router->post('/admin/pages/{id}/delete', 'Admin\PagesController@delete', $A);

$router->get('/admin/menus', 'Admin\MenusController@index', $A);
$router->post('/admin/menus/save', 'Admin\MenusController@save', $A);
$router->post('/admin/menus/{id}/move', 'Admin\MenusController@move', $A);
$router->post('/admin/menus/{id}/delete', 'Admin\MenusController@delete', $A);

$router->get('/admin/appearance', 'Admin\SettingsController@appearance', $A);
$router->post('/admin/appearance', 'Admin\SettingsController@saveAppearance', $A);
$router->get('/admin/seo', 'Admin\SettingsController@seo', $A);
$router->post('/admin/seo', 'Admin\SettingsController@saveSeo', $A);
$router->get('/admin/settings', 'Admin\SettingsController@general', $A);
$router->post('/admin/settings', 'Admin\SettingsController@saveGeneral', $A);

$router->get('/admin/backup', 'Admin\BackupController@index', $A);
$router->post('/admin/backup/create', 'Admin\BackupController@create', $A);
$router->get('/admin/backup/download', 'Admin\BackupController@download', $A);
$router->post('/admin/backup/restore', 'Admin\BackupController@restore', $A);
$router->post('/admin/backup/delete', 'Admin\BackupController@delete', $A);

$router->get('/admin/security', 'Admin\SecurityController@index', $A);
$router->post('/admin/security/password', 'Admin\SecurityController@password', $A);
$router->post('/admin/security/settings', 'Admin\SecurityController@settings', $A);
$router->post('/admin/security/logout-all', 'Admin\SecurityController@logoutAll', $A);
$router->post('/admin/security/clear-attempts', 'Admin\SecurityController@clearAttempts', $A);

$router->get('/admin/profile', 'Admin\ProfileController@index', $A);
$router->post('/admin/profile', 'Admin\ProfileController@save', $A);

// ---------- Public JSON / fragments ----------
$router->post('/api/like/{id}', 'Front\ApiController@like', ['csrf']);
$router->get('/api/feed', 'Front\ApiController@feed');
$router->get('/api/search', 'Front\ApiController@search');
$router->get('/api/notifications', 'Front\ApiController@notifications');
$router->post('/api/story/{id}/view', 'Front\ApiController@storyView', ['csrf']);

// ---------- SEO ----------
$router->get('/sitemap.xml', 'Front\SeoController@sitemap');
$router->get('/robots.txt', 'Front\SeoController@robots');
$router->get('/feed', 'Front\SeoController@feed');

// ---------- Public site ----------
$router->get('/', 'Front\HomeController@index');
$router->get('/explore', 'Front\HomeController@explore');
$router->get('/search', 'Front\HomeController@search');
$router->get('/likes', 'Front\HomeController@likes');
$router->get('/profile', 'Front\HomeController@profile');
$router->get('/category/{slug}', 'Front\HomeController@category');
$router->get('/tag/{slug}', 'Front\HomeController@tag');
$router->get('/post/{slug}', 'Front\PostController@show');
$router->post('/post/{slug}/comment', 'Front\PostController@comment', ['csrf']);
$router->get('/{slug:[a-z0-9\-]+}', 'Front\PostController@staticPage');
