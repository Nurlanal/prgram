<?php
declare(strict_types=1);

namespace App\Controllers\Front;

use App\Controllers\Controller;
use App\Core\Auth;
use App\Core\Request;
use App\Core\Response;
use App\Models\Comment;
use App\Models\Post;

final class PostController extends Controller
{
    public function show(string $slug): void
    {
        $post = Post::findPublic($slug);
        $isPreview = false;
        if (!$post && Auth::check()) {
            $post = Post::findBySlugAny($slug);
            $isPreview = (bool) $post;
        }
        if (!$post) {
            abort(404);
        }
        if (!$isPreview && !Auth::check() && !Request::isBot()) {
            if (Post::recordView((int) $post['id'])) {
                $post['views_count']++;
            }
        }
        $this->renderPost($post, $isPreview);
    }

    /** Shared by public view and admin preview. */
    public function renderPost(array $post, bool $isPreview, ?array $tags = null): void
    {
        $tags ??= isset($post['id']) && $post['id'] ? Post::tags((int) $post['id']) : [];
        $related = !empty($post['id']) ? Post::related($post, 4) : [];
        [$prev, $next] = !empty($post['published_at']) && !$isPreview ? Post::adjacent($post) : [null, null];
        $comments = !empty($post['id']) ? Comment::forPost((int) $post['id']) : [];
        $liked = !empty($post['id']) && in_array((int) $post['id'], Post::likedIds([$post]), true);

        $url = abs_url('/post/' . $post['slug']);
        $image = $post['featured'] ? abs_url(media_src($post['featured'], 'large')) : (setting('seo_default_image') ? abs_url((string) setting('seo_default_image')) : null);
        $owner = owner();
        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'BlogPosting',
            'mainEntityOfPage' => ['@type' => 'WebPage', '@id' => $url],
            'headline' => mb_substr($post['title'], 0, 110),
            'description' => $post['seo_description'] ?: $post['summary'],
            'datePublished' => $post['published_at'] ? date('c', strtotime($post['published_at'])) : null,
            'dateModified' => date('c', strtotime($post['updated_at'] ?? 'now')),
            'author' => ['@type' => 'Person', 'name' => $post['author_name'] ?: ($owner['full_name'] ?? ''), 'url' => abs_url('/profile')],
            'publisher' => array_filter([
                '@type' => 'Organization',
                'name' => setting('site_name'),
                'logo' => setting('site_logo') ? ['@type' => 'ImageObject', 'url' => abs_url((string) setting('site_logo'))] : null,
            ]),
            'image' => $image ? [$image] : null,
            'keywords' => implode(', ', array_column($tags, 'name')),
            'articleSection' => $post['category_name'] ?? null,
            'wordCount' => str_word_count(strip_tags((string) $post['content'])),
            'interactionStatistic' => [
                ['@type' => 'InteractionCounter', 'interactionType' => 'https://schema.org/LikeAction', 'userInteractionCount' => (int) $post['likes_count']],
                ['@type' => 'InteractionCounter', 'interactionType' => 'https://schema.org/CommentAction', 'userInteractionCount' => (int) $post['comments_count']],
            ],
        ];
        $crumbs = [[__('Home'), abs_url('/')]];
        if (!empty($post['category_slug'])) {
            $crumbs[] = [$post['category_name'], abs_url('/category/' . $post['category_slug'])];
        }
        $crumbs[] = [$post['title'], $url];
        $breadcrumb = [
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => array_map(static fn($c, $i) => ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $c[0], 'item' => $c[1]], $crumbs, array_keys($crumbs)),
        ];

        $this->render('front/post', [
            'post' => $post,
            'tags' => $tags,
            'related' => $related,
            'prev' => $prev,
            'next' => $next,
            'comments' => $comments,
            'liked' => $liked,
            'isPreview' => $isPreview,
            'nav' => 'home',
            'commentToken' => $this->commentToken(),
            'seo' => [
                'title' => $post['seo_title'] ?: $post['title'],
                'description' => $post['seo_description'] ?: text_excerpt($post['summary'], 160),
                'canonical' => $url,
                'image' => $image,
                'type' => 'article',
                'published_time' => $post['published_at'] ? date('c', strtotime($post['published_at'])) : null,
                'modified_time' => date('c', strtotime($post['updated_at'] ?? 'now')),
                'section' => $post['category_name'] ?? null,
                'tags' => array_column($tags, 'name'),
                'noindex' => $isPreview,
                'schema' => [array_filter($schema, static fn($v) => $v !== null && $v !== ''), $breadcrumb],
            ],
        ]);
    }

    /** Signed timestamp used to detect bots that submit instantly. */
    private function commentToken(): string
    {
        $t = (string) time();
        return $t . '.' . substr(hash_hmac('sha256', $t, (string) \App\Core\App::config('app_key')), 0, 16);
    }

    private function validToken(string $token): bool
    {
        if (!preg_match('/^(\d+)\.([a-f0-9]{16})$/', $token, $m)) {
            return false;
        }
        $expected = substr(hash_hmac('sha256', $m[1], (string) \App\Core\App::config('app_key')), 0, 16);
        $age = time() - (int) $m[1];
        return hash_equals($expected, $m[2]) && $age >= 3 && $age < 86400;
    }

    public function comment(string $slug): void
    {
        $post = Post::findPublic($slug);
        if (!$post) {
            abort(404);
        }
        $back = '/post/' . $post['slug'] . '#comments';
        if (setting('comments_enabled') !== '1' || !(int) $post['allow_comments']) {
            flash('error', __('Comments are closed for this post.'));
            Response::redirect($back);
        }
        $name = Request::str('name', '', 80);
        $email = Request::str('email', '', 190);
        $content = Request::str('content', '', 3000);
        $parentId = Request::int('parent_id');
        set_old(['name' => $name, 'email' => $email, 'content' => $content]);

        // Honeypot + timing check (silently accept bots without saving).
        if (Request::str('website') !== '' || !$this->validToken(Request::str('ct'))) {
            flash('error', __('Your comment could not be verified. Please wait a few seconds and try again.'));
            Response::redirect($back);
        }
        $errors = [];
        if (mb_strlen($name) < 2) {
            $errors[] = __('Please enter your name.');
        }
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors[] = __('Please enter a valid e-mail or leave it empty.');
        }
        if (mb_strlen($content) < 2) {
            $errors[] = __('Comment is too short.');
        }
        if (preg_match_all('#https?://#i', $content) > 2) {
            $errors[] = __('Too many links in the comment.');
        }
        $recent = (int) db()->value('SELECT COUNT(*) FROM comments WHERE ip_address = :ip AND created_at > :t', ['ip' => Request::ip(), 't' => date('Y-m-d H:i:s', time() - 600)]);
        if ($recent >= 5) {
            $errors[] = __('You are commenting too fast. Please try again in a few minutes.');
        }
        if ($parentId) {
            $parent = db()->fetch("SELECT id, parent_id FROM comments WHERE id = :id AND post_id = :p AND status = 'approved'", ['id' => $parentId, 'p' => $post['id']]);
            $parentId = $parent ? (int) ($parent['parent_id'] ?: $parent['id']) : null;
        }
        if ($errors) {
            flash('error', implode(' ', $errors));
            Response::redirect($back);
        }
        $status = setting('comments_moderation') === '1' ? 'pending' : 'approved';
        db()->insert('comments', [
            'post_id' => $post['id'],
            'parent_id' => $parentId ?: null,
            'author_name' => $name,
            'author_email' => $email ?: null,
            'content' => $content,
            'status' => $status,
            'ip_address' => Request::ip(),
            'user_agent' => Request::userAgent(),
            'created_at' => now(),
        ]);
        Post::recountComments((int) $post['id']);
        unset($_SESSION['_old']);
        flash('success', $status === 'pending' ? __('Thank you! Your comment is awaiting moderation.') : __('Thank you! Your comment was published.'));
        Response::redirect($back);
    }

    public function staticPage(string $slug): void
    {
        $page = db()->fetch("SELECT pg.*, m.file_path, m.sizes, m.width, m.height, m.alt_text FROM pages pg LEFT JOIN media m ON m.id = pg.featured_media_id WHERE pg.slug = :s", ['s' => $slug]);
        if (!$page || ($page['status'] !== 'published' && !Auth::check())) {
            abort(404);
        }
        $featured = $page['file_path'] ? ['file_path' => $page['file_path'], 'sizes' => $page['sizes'], 'width' => $page['width'], 'height' => $page['height'], 'alt_text' => $page['alt_text'] ?: $page['title']] : null;
        $this->render('front/page', [
            'page' => $page,
            'featured' => $featured,
            'nav' => '',
            'seo' => [
                'title' => $page['seo_title'] ?: $page['title'],
                'description' => $page['seo_description'] ?: text_excerpt($page['content'], 160),
                'canonical' => abs_url('/' . $page['slug']),
                'image' => $featured ? abs_url(media_src($featured, 'large')) : null,
                'noindex' => $page['status'] !== 'published',
                'schema' => [[
                    '@context' => 'https://schema.org', '@type' => 'WebPage', 'name' => $page['title'],
                    'url' => abs_url('/' . $page['slug']), 'dateModified' => date('c', strtotime($page['updated_at'])),
                ]],
            ],
        ]);
    }
}
