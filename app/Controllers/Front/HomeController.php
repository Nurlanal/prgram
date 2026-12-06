<?php
declare(strict_types=1);

namespace App\Controllers\Front;

use App\Controllers\Controller;
use App\Core\Request;
use App\Models\Post;
use App\Models\Story;
use App\Models\Taxonomy;

final class HomeController extends Controller
{
    /** Renders a paginated post listing (home, category, tag, likes, search). */
    private function listing(string $template, array $filters, array $data, array $seo): void
    {
        $page = $this->page();
        $per = $this->perPage();
        $total = Post::count($filters);
        $posts = Post::list($filters, $page, $per);
        if ($page > 1 && !$posts) {
            abort(404);
        }
        $pages = (int) max(1, ceil($total / $per));
        if ($page > 1) {
            $seo['title'] = ($seo['title'] ?? setting('site_name')) . ' — page ' . $page;
        }
        $this->render($template, array_merge($data, [
            'posts' => $posts,
            'tagsMap' => Post::tagsFor($posts),
            'likedIds' => Post::likedIds($posts),
            'total' => $total,
            'page' => $page,
            'pages' => $pages,
            'filters' => $filters,
            'seo' => $seo,
        ]));
    }

    public function index(): void
    {
        $site = (string) setting('site_name');
        $stories = setting('show_stories') === '1' ? Story::active() : [];
        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'WebSite',
            'name' => $site,
            'url' => abs_url('/'),
            'description' => setting('site_description'),
            'potentialAction' => [
                '@type' => 'SearchAction',
                'target' => abs_url('/search') . '?q={search_term_string}',
                'query-input' => 'required name=search_term_string',
            ],
        ];
        $this->listing('front/home', ['order' => 'pinned'], ['stories' => $stories, 'nav' => 'home'], [
            'raw_title' => $site . (setting('site_tagline') ? ' — ' . setting('site_tagline') : ''),
            'description' => setting('site_description'),
            'canonical' => $this->page() > 1 ? abs_url('/?page=' . $this->page()) : abs_url('/'),
            'schema' => [$schema],
        ]);
    }

    public function category(string $slug): void
    {
        $cat = db()->fetch('SELECT * FROM categories WHERE slug = :s', ['s' => $slug]);
        if (!$cat) {
            abort(404);
        }
        $this->listing('front/archive', ['category_id' => (int) $cat['id']], [
            'heading' => $cat['name'], 'subheading' => $cat['description'], 'kind' => 'Category', 'nav' => 'explore',
            'feedQuery' => ['category' => $cat['slug']],
        ], [
            'title' => $cat['seo_title'] ?: $cat['name'],
            'description' => $cat['seo_description'] ?: ($cat['description'] ?: __('Posts in :category', ['category' => $cat['name']])),
            'canonical' => abs_url('/category/' . $cat['slug']) . ($this->page() > 1 ? '?page=' . $this->page() : ''),
        ]);
    }

    public function tag(string $slug): void
    {
        $tag = db()->fetch('SELECT * FROM tags WHERE slug = :s', ['s' => $slug]);
        if (!$tag) {
            abort(404);
        }
        $this->listing('front/archive', ['tag_id' => (int) $tag['id']], [
            'heading' => '#' . $tag['name'], 'subheading' => $tag['description'], 'kind' => 'Tag', 'nav' => 'explore',
            'feedQuery' => ['tag' => $tag['slug']],
        ], [
            'title' => '#' . $tag['name'],
            'description' => $tag['description'] ?: __('Posts tagged :tag', ['tag' => $tag['name']]),
            'canonical' => abs_url('/tag/' . $tag['slug']) . ($this->page() > 1 ? '?page=' . $this->page() : ''),
        ]);
    }

    public function likes(): void
    {
        header('Cache-Control: private, no-store');
        $this->listing('front/archive', ['visitor' => visitor_hash()], [
            'heading' => __('Your likes'), 'subheading' => __('Posts you liked on this device.'), 'kind' => 'Likes', 'nav' => 'likes',
            'feedQuery' => ['likes' => 1], 'emptyText' => __('You haven’t liked any posts yet. Tap the ♥ on a post to save it here.'),
        ], ['title' => __('Likes'), 'noindex' => true]);
    }

    public function search(): void
    {
        $q = Request::str('q', '', 100);
        $in = in_array($_GET['in'] ?? '', ['title', 'content'], true) ? $_GET['in'] : 'all';
        $catSlug = Request::str('category', '', 150);
        $tagSlug = Request::str('tag', '', 150);
        $filters = ['q' => $q, 'in' => $in, 'order' => $q !== '' ? 'relevance' : 'latest'];
        $cat = $catSlug !== '' ? db()->fetch('SELECT * FROM categories WHERE slug = :s', ['s' => $catSlug]) : null;
        $tag = $tagSlug !== '' ? db()->fetch('SELECT * FROM tags WHERE slug = :s', ['s' => $tagSlug]) : null;
        if ($cat) {
            $filters['category_id'] = (int) $cat['id'];
        }
        if ($tag) {
            $filters['tag_id'] = (int) $tag['id'];
        }
        $this->listing('front/search', $filters, [
            'q' => $q, 'in' => $in, 'category' => $cat, 'tag' => $tag, 'nav' => 'explore',
            'categories' => Taxonomy::categories(true),
            'feedQuery' => array_filter(['q' => $q, 'in' => $in, 'category' => $catSlug, 'tag' => $tagSlug]),
        ], ['title' => $q !== '' ? __('Search: :q', ['q' => $q]) : __('Search'), 'noindex' => true]);
    }

    public function explore(): void
    {
        $catSlug = Request::str('category', '', 150);
        $cat = $catSlug !== '' ? db()->fetch('SELECT * FROM categories WHERE slug = :s', ['s' => $catSlug]) : null;
        $filters = $cat ? ['category_id' => (int) $cat['id']] : [];
        $popular = Post::list($filters + ['order' => 'popular'], 1, 6);
        $latest = Post::list($filters, 1, 12);
        $videos = Post::list($filters + ['format' => 'video'], 1, 6);
        $this->render('front/explore', [
            'nav' => 'explore',
            'activeCategory' => $cat,
            'categories' => Taxonomy::categories(true),
            'tags' => Taxonomy::popularTags(30),
            'popular' => $popular,
            'latest' => $latest,
            'videos' => array_values(array_filter($videos, static fn($p) => $p['is_video'])),
            'latestTotal' => Post::count($filters),
            'seo' => [
                'title' => $cat ? __('Explore :category', ['category' => $cat['name']]) : __('Explore'),
                'description' => __('Discover popular and latest posts on :site.', ['site' => setting('site_name')]),
                'canonical' => abs_url('/explore') . ($cat ? '?category=' . rawurlencode($cat['slug']) : ''),
            ],
        ]);
    }

    public function profile(): void
    {
        $owner = owner();
        $db = db();
        $stats = $db->fetch(
            "SELECT COUNT(*) AS posts, COALESCE(SUM(views_count),0) AS views, COALESCE(SUM(likes_count),0) AS likes, COALESCE(SUM(comments_count),0) AS comments
             FROM posts p WHERE " . Post::publicCondition(),
            ['now' => now()]
        );
        $page = $this->page();
        $per = 12;
        $posts = Post::list([], $page, $per);
        $pages = (int) max(1, ceil(((int) $stats['posts']) / $per));
        $social = array_filter(array_map('safe_url', json_arr($owner['social_links'] ?? '{}')));
        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'ProfilePage',
            'mainEntity' => array_filter([
                '@type' => 'Person',
                'name' => $owner['full_name'] ?? '',
                'alternateName' => $owner['username'] ?? '',
                'description' => $owner['bio'] ?? '',
                'image' => !empty($owner['avatar']) ? abs_url($owner['avatar']) : null,
                'url' => abs_url('/profile'),
                'sameAs' => array_values(array_filter($social, static fn($u) => str_starts_with($u, 'http'))),
            ]),
        ];
        $this->render('front/profile', [
            'nav' => 'profile',
            'owner' => $owner,
            'social' => $social,
            'stats' => $stats,
            'posts' => $posts,
            'page' => $page,
            'pages' => $pages,
            'seo' => [
                'title' => ($owner['full_name'] ?? __('Profile')),
                'description' => text_excerpt($owner['bio'] ?? '', 160) ?: setting('site_description'),
                'canonical' => abs_url('/profile'),
                'image' => !empty($owner['avatar']) ? abs_url($owner['avatar']) : null,
                'type' => 'profile',
                'schema' => [$schema],
            ],
        ]);
    }
}
