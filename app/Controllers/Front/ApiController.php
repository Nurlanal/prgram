<?php
declare(strict_types=1);

namespace App\Controllers\Front;

use App\Controllers\Controller;
use App\Core\Request;
use App\Core\Response;
use App\Core\View;
use App\Models\Post;
use App\Models\Story;

final class ApiController extends Controller
{
    public function like(string $id): void
    {
        $post = db()->fetch('SELECT p.id FROM posts p WHERE p.id = :id AND ' . Post::publicCondition(), ['id' => (int) $id, 'now' => now()]);
        if (!$post) {
            Response::json(['ok' => false, 'error' => __('Post not found')], 404);
        }
        // Basic flood protection: max 60 like toggles per visitor per 10 minutes.
        $key = 'like_rate';
        $_SESSION[$key] = array_values(array_filter($_SESSION[$key] ?? [], static fn($t) => $t > time() - 600));
        if (count($_SESSION[$key]) >= 60) {
            Response::json(['ok' => false, 'error' => __('Too many requests')], 429);
        }
        $_SESSION[$key][] = time();
        [$liked, $count] = Post::toggleLike((int) $id);
        Response::json(['ok' => true, 'liked' => $liked, 'count' => $count, 'label' => number_short($count)]);
    }

    /** HTML fragment for "load more" in feeds. */
    public function feed(): void
    {
        $filters = [];
        $layout = Request::str('layout', 'card') === 'tile' ? 'tile' : 'card';
        if ($slug = Request::str('category', '', 150)) {
            $filters['category_id'] = (int) db()->value('SELECT id FROM categories WHERE slug = :s', ['s' => $slug]) ?: -1;
        }
        if ($slug = Request::str('tag', '', 150)) {
            $filters['tag_id'] = (int) db()->value('SELECT id FROM tags WHERE slug = :s', ['s' => $slug]) ?: -1;
        }
        if (Request::bool('likes')) {
            $filters['visitor'] = visitor_hash();
        }
        if (($q = Request::str('q', '', 100)) !== '') {
            $filters['q'] = $q;
            $filters['in'] = in_array($_GET['in'] ?? '', ['title', 'content'], true) ? $_GET['in'] : 'all';
            $filters['order'] = 'relevance';
        }
        if (Request::str('order') === 'popular') {
            $filters['order'] = 'popular';
        }
        if (Request::bool('home')) {
            $filters['order'] = 'pinned';
        }
        $page = $this->page();
        $per = $layout === 'tile' ? 12 : $this->perPage();
        $posts = Post::list($filters, $page, $per);
        $total = Post::count($filters);
        $tagsMap = Post::tagsFor($posts);
        $likedIds = Post::likedIds($posts);
        $html = '';
        foreach ($posts as $i => $post) {
            $html .= View::fetch('front/partials/' . $layout, ['post' => $post, 'tags' => $tagsMap[(int) $post['id']] ?? [], 'liked' => in_array((int) $post['id'], $likedIds, true), 'eager' => false]);
        }
        Response::json(['ok' => true, 'html' => $html, 'next' => $page * $per < $total ? $page + 1 : null]);
    }

    public function search(): void
    {
        $q = Request::str('q', '', 100);
        if (mb_strlen($q) < 2) {
            Response::json(['ok' => true, 'results' => []]);
        }
        $posts = Post::list(['q' => $q, 'order' => 'relevance'], 1, 8);
        $results = array_map(static fn($p) => [
            'title' => $p['title'],
            'url' => post_url($p),
            'excerpt' => text_excerpt($p['summary'], 90),
            'image' => $p['featured'] ? media_src($p['featured'], 'thumb') : '',
            'date' => format_date($p['published_at']),
            'category' => $p['category_name'],
        ], $posts);
        $cats = db()->fetchAll('SELECT name, slug FROM categories WHERE name LIKE :q ORDER BY name LIMIT 3', ['q' => '%' . Post::likeEscape($q) . '%']);
        $tags = db()->fetchAll('SELECT name, slug FROM tags WHERE name LIKE :q ORDER BY name LIMIT 5', ['q' => '%' . Post::likeEscape($q) . '%']);
        Response::json([
            'ok' => true,
            'results' => $results,
            'categories' => array_map(static fn($c) => ['name' => $c['name'], 'url' => url('/category/' . $c['slug'])], $cats),
            'tags' => array_map(static fn($t) => ['name' => $t['name'], 'url' => url('/tag/' . $t['slug'])], $tags),
            'all' => url('/search', ['q' => $q]),
        ]);
    }

    /** Latest posts & stories; the browser tracks what was already seen. */
    public function notifications(): void
    {
        $items = [];
        foreach (Post::list([], 1, 8) as $p) {
            $items[] = [
                'type' => 'post',
                'title' => $p['title'],
                'text' => $p['category_name'] ? __('New post in :category', ['category' => $p['category_name']]) : __('New post'),
                'url' => post_url($p),
                'image' => $p['featured'] ? media_src($p['featured'], 'thumb') : '',
                'time' => strtotime((string) $p['published_at']),
                'ago' => time_ago($p['published_at']),
            ];
        }
        foreach (array_slice(Story::active(), 0, 5) as $s) {
            $items[] = [
                'type' => 'story', 'title' => $s['title'], 'text' => __('New story'), 'url' => url('/') . '#story-' . $s['id'],
                'image' => $s['thumb'], 'time' => strtotime($s['created_at']), 'ago' => $s['created'], 'story' => $s['id'],
            ];
        }
        usort($items, static fn($a, $b) => $b['time'] <=> $a['time']);
        header('Cache-Control: public, max-age=60');
        Response::json(['ok' => true, 'items' => array_slice($items, 0, 10)]);
    }

    public function storyView(string $id): void
    {
        $seen = $_SESSION['stories_seen'] ?? [];
        if (!in_array((int) $id, $seen, true) && !\App\Core\Auth::check() && !Request::isBot()) {
            db()->query('UPDATE stories SET views_count = views_count + 1, updated_at = updated_at WHERE id = :id AND is_active = 1', ['id' => (int) $id]);
            $seen[] = (int) $id;
            $_SESSION['stories_seen'] = array_slice($seen, -200);
        }
        Response::json(['ok' => true]);
    }
}
