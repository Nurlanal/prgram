<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Controllers\Front\PostController as FrontPost;
use App\Core\Auth;
use App\Core\Database;
use App\Core\HtmlSanitizer;
use App\Core\MediaService;
use App\Core\Request;
use App\Core\Response;
use App\Models\Post;

final class PostsController extends AdminController
{
    public function index(): void
    {
        $db = db();
        $status = in_array($_GET['status'] ?? '', ['published', 'draft', 'scheduled'], true) ? $_GET['status'] : '';
        $q = Request::str('q', '', 100);
        $cat = Request::int('category');
        $where = ['1=1'];
        $params = [];
        if ($status !== '') {
            $where[] = 'p.status = :st';
            $params['st'] = $status;
        }
        if ($q !== '') {
            $where[] = '(p.title LIKE :q OR p.slug LIKE :q2)';
            $params['q'] = '%' . Post::likeEscape($q) . '%';
            $params['q2'] = $params['q'];
        }
        if ($cat) {
            $where[] = 'p.category_id = :cat';
            $params['cat'] = $cat;
        }
        $w = implode(' AND ', $where);
        $total = (int) $db->value("SELECT COUNT(*) FROM posts p WHERE $w", $params);
        $per = 20;
        $page = $this->page();
        $pages = max(1, (int) ceil($total / $per));
        $offset = ($page - 1) * $per;
        $sort = match ($_GET['sort'] ?? '') {
            'views' => 'p.views_count DESC',
            'likes' => 'p.likes_count DESC',
            'title' => 'p.title ASC',
            'date' => 'COALESCE(p.published_at, p.created_at) DESC',
            default => 'p.updated_at DESC',
        };
        $posts = $db->fetchAll("SELECT p.id, p.title, p.slug, p.status, p.published_at, p.updated_at, p.created_at, p.views_count, p.likes_count, p.comments_count, p.is_pinned, p.post_format,
                c.name AS category_name, fm.file_path AS fm_file_path, fm.sizes AS fm_sizes
            FROM posts p LEFT JOIN categories c ON c.id = p.category_id LEFT JOIN media fm ON fm.id = p.featured_media_id
            WHERE $w ORDER BY $sort LIMIT $per OFFSET $offset", $params);
        $counts = ['all' => 0, 'published' => 0, 'draft' => 0, 'scheduled' => 0];
        foreach ($db->fetchAll('SELECT status, COUNT(*) c FROM posts GROUP BY status') as $r) {
            $counts[$r['status']] = (int) $r['c'];
            $counts['all'] += (int) $r['c'];
        }
        $this->view('posts/index', [
            'posts' => $posts, 'tagsMap' => Post::tagsFor($posts), 'counts' => $counts, 'status' => $status, 'q' => $q, 'cat' => $cat,
            'categories' => $db->fetchAll('SELECT id, name FROM categories ORDER BY name'),
            'page' => $page, 'pages' => $pages, 'total' => $total,
        ], 'Posts', 'posts');
    }

    public function create(): void
    {
        $this->form(null);
    }

    public function edit(string $id): void
    {
        $post = db()->fetch('SELECT * FROM posts WHERE id = :id', ['id' => (int) $id]);
        if (!$post) {
            flash('error', __('Post not found.'));
            Response::redirect('/admin/posts');
        }
        $this->form($post);
    }

    private function form(?array $post): void
    {
        $db = db();
        $defaults = [
            'id' => null, 'title' => '', 'slug' => '', 'excerpt' => '', 'content' => '', 'category_id' => null,
            'featured_media_id' => null, 'post_format' => 'standard', 'video_media_id' => null, 'video_url' => '',
            'status' => 'draft', 'allow_comments' => 1, 'is_pinned' => 0, 'seo_title' => '', 'seo_description' => '',
            'published_at' => null, 'views_count' => 0, 'likes_count' => 0, 'comments_count' => 0, 'created_at' => null, 'updated_at' => null,
        ];
        $post = array_merge($defaults, $post ?? []);
        $tags = $post['id'] ? implode(', ', array_column(Post::tags((int) $post['id']), 'name')) : '';
        // Restore input after a validation error.
        $old = $_SESSION['_post_old'] ?? null;
        unset($_SESSION['_post_old']);
        if (is_array($old) && (int) ($old['id'] ?? 0) === (int) $post['id']) {
            $post = array_merge($post, array_intersect_key($old, $defaults));
            $tags = $old['tags'] ?? $tags;
        }
        $this->view('posts/form', [
            'post' => $post,
            'tags' => $tags,
            'categories' => $db->fetchAll('SELECT id, name FROM categories ORDER BY sort_order, name'),
            'featured' => MediaService::find($post['featured_media_id'] ? (int) $post['featured_media_id'] : null),
            'video' => MediaService::find($post['video_media_id'] ? (int) $post['video_media_id'] : null),
            'useEditor' => true,
        ], $post['id'] ? 'Edit post' : 'Add new post', $post['id'] ? 'posts' : 'new-post');
    }

    /** Collects and validates post input. Returns [data, tagsCsv, errors]. */
    private function input(?int $id): array
    {
        $errors = [];
        $title = Request::str('title', '', 255);
        $slugIn = Request::str('slug', '', 200);
        $content = HtmlSanitizer::clean((string) ($_POST['content'] ?? ''));
        $excerpt = Request::str('excerpt', '', 1000);
        $format = Request::str('post_format') === 'video' ? 'video' : 'standard';
        $videoUrl = safe_url(Request::str('video_url', '', 500), false);
        $categoryId = Request::int('category_id') ?: null;
        if ($categoryId && !db()->value('SELECT id FROM categories WHERE id = :id', ['id' => $categoryId])) {
            $categoryId = null;
        }
        if ($title === '') {
            $errors[] = __('Title is required.');
        }
        $slug = slugify($slugIn !== '' ? $slugIn : $title);
        if ($slug === '') {
            $slug = 'post-' . date('YmdHis');
        }
        if (in_array($slug, ['admin', 'api', 'install', 'uploads', 'assets'], true)) {
            $slug .= '-post';
        }
        $slug = unique_slug('posts', $slug, $id);
        if ($format === 'video' && !$this->mediaId('video_media_id', 'video') && $videoUrl === '') {
            $errors[] = __('Video posts need an uploaded video or a YouTube/Vimeo URL.');
        }
        if ($videoUrl !== '' && video_embed_url($videoUrl) === '') {
            $errors[] = __('Video URL must be a YouTube or Vimeo link.');
        }
        $data = [
            'title' => $title,
            'slug' => $slug,
            'excerpt' => $excerpt,
            'content' => $content,
            'category_id' => $categoryId,
            'featured_media_id' => $this->mediaId('featured_media_id', 'image'),
            'post_format' => $format,
            'video_media_id' => $this->mediaId('video_media_id', 'video'),
            'video_url' => $videoUrl ?: null,
            'allow_comments' => Request::bool('allow_comments') ? 1 : 0,
            'is_pinned' => Request::bool('is_pinned') ? 1 : 0,
            'seo_title' => Request::str('seo_title', '', 190) ?: null,
            'seo_description' => Request::str('seo_description', '', 320) ?: null,
        ];
        return [$data, Request::str('tags', '', 2000), $errors];
    }

    public function save(): void
    {
        $id = Request::int('id') ?: null;
        $existing = $id ? db()->fetch('SELECT * FROM posts WHERE id = :id', ['id' => $id]) : null;
        if ($id && !$existing) {
            flash('error', __('Post not found.'));
            Response::redirect('/admin/posts');
        }
        [$data, $tags, $errors] = $this->input($id);

        // Status & publication date
        $action = Request::str('action', 'save');
        $status = in_array($_POST['status'] ?? '', ['draft', 'published', 'scheduled'], true) ? $_POST['status'] : 'draft';
        if ($action === 'draft') {
            $status = 'draft';
        } elseif ($action === 'publish') {
            $status = 'published';
        }
        $publishedAt = $this->datetime('published_at');
        if ($status !== 'draft') {
            if (!$publishedAt) {
                $publishedAt = $existing && $existing['published_at'] && $existing['status'] !== 'draft' ? $existing['published_at'] : now();
            }
            $status = strtotime($publishedAt) > time() ? 'scheduled' : 'published';
        }
        $data['status'] = $status;
        $data['published_at'] = $publishedAt;

        if ($errors) {
            $_SESSION['_post_old'] = array_merge($data, ['id' => $id, 'tags' => $tags, 'slug' => Request::str('slug', '', 200)]);
            flash('error', implode(' ', $errors));
            Response::redirect($id ? "/admin/posts/$id/edit" : '/admin/posts/new');
        }

        $db = db();
        $id = $db->transaction(function ($db) use ($id, $data, $tags) {
            if ($id) {
                $db->update('posts', $data + ['updated_at' => now()], 'id = :id', ['id' => $id]);
            } else {
                $id = $db->insert('posts', $data + ['author_id' => Auth::id(), 'created_at' => now(), 'updated_at' => now()]);
            }
            Post::syncTags($id, $tags);
            return $id;
        });

        $verb = $existing ? 'Updated' : 'Created';
        log_activity($existing ? 'update' : 'create', "$verb post “{$data['title']}” ({$status})", 'post', $id);
        $msg = match ($status) {
            'published' => $existing && $existing['status'] === 'published' ? __('Post updated.') : __('Post published.'),
            'scheduled' => __('Post scheduled for :date.', ['date' => format_date($data['published_at'], 'd M Y, H:i')]),
            default => __('Draft saved.'),
        };
        flash('success', $msg);
        Response::redirect("/admin/posts/$id/edit");
    }

    /** Preview unsaved changes from the editor (opens in a new tab). */
    public function preview(): void
    {
        $id = Request::int('id') ?: null;
        [$data, $tagsCsv] = $this->input($id);
        $existing = $id ? db()->fetch('SELECT * FROM posts WHERE id = :id', ['id' => $id]) : null;
        $me = Auth::user();
        $cat = $data['category_id'] ? db()->fetch('SELECT name, slug FROM categories WHERE id = :id', ['id' => $data['category_id']]) : null;
        $fm = MediaService::find($data['featured_media_id']);
        $vm = MediaService::find($data['video_media_id']);
        $row = array_merge($data, [
            'id' => $id ?: 0,
            'status' => $existing['status'] ?? 'draft',
            'published_at' => $this->datetime('published_at') ?? ($existing['published_at'] ?? now()),
            'updated_at' => now(),
            'views_count' => $existing['views_count'] ?? 0,
            'likes_count' => $existing['likes_count'] ?? 0,
            'comments_count' => $existing['comments_count'] ?? 0,
            'category_name' => $cat['name'] ?? null, 'category_slug' => $cat['slug'] ?? null,
            'author_name' => $me['full_name'], 'author_username' => $me['username'], 'author_avatar' => $me['avatar'], 'author_verified' => $me['is_verified'],
            'fm_file_path' => $fm['file_path'] ?? null, 'fm_sizes' => $fm['sizes'] ?? null, 'fm_width' => $fm['width'] ?? null, 'fm_height' => $fm['height'] ?? null, 'fm_alt_text' => $fm['alt_text'] ?? null, 'fm_title' => $fm['title'] ?? null,
            'vm_file_path' => $vm['file_path'] ?? null, 'vm_mime_type' => $vm['mime_type'] ?? null,
        ]);
        $tags = array_map(static fn($t) => ['name' => trim($t), 'slug' => slugify($t)], array_filter(array_map('trim', explode(',', $tagsCsv))));
        header('X-Robots-Tag: noindex');
        (new FrontPost())->renderPost(Post::hydrate($row), true, $tags);
    }

    public function previewSaved(string $id): void
    {
        $post = Post::findAny((int) $id);
        if (!$post) {
            abort(404);
        }
        (new FrontPost())->renderPost($post, $post['status'] !== 'published' || strtotime((string) $post['published_at']) > time());
    }

    public function delete(string $id): void
    {
        $post = db()->fetch('SELECT id, title FROM posts WHERE id = :id', ['id' => (int) $id]);
        if ($post) {
            db()->delete('posts', 'id = :id', ['id' => (int) $id]);
            log_activity('delete', "Deleted post “{$post['title']}”", 'post', (int) $id);
            flash('success', __('Post deleted.'));
        }
        Response::redirect('/admin/posts');
    }

    public function duplicate(string $id): void
    {
        $post = db()->fetch('SELECT * FROM posts WHERE id = :id', ['id' => (int) $id]);
        if (!$post) {
            Response::redirect('/admin/posts');
        }
        $tags = implode(', ', array_column(Post::tags((int) $id), 'name'));
        unset($post['id']);
        $post['title'] .= ' (copy)';
        $post['slug'] = unique_slug('posts', $post['slug'] . '-copy');
        $post['status'] = 'draft';
        $post['published_at'] = null;
        $post['views_count'] = $post['likes_count'] = $post['comments_count'] = 0;
        $post['created_at'] = $post['updated_at'] = now();
        $post['author_id'] = Auth::id();
        $newId = db()->insert('posts', $post);
        Post::syncTags($newId, $tags);
        log_activity('create', "Duplicated post “{$post['title']}”", 'post', $newId);
        flash('success', __('Post duplicated as a draft.'));
        Response::redirect("/admin/posts/$newId/edit");
    }

    public function bulk(): void
    {
        $ids = array_values(array_filter(array_map('intval', Request::arr('ids'))));
        $action = Request::str('bulk_action');
        if (!$ids || !in_array($action, ['delete', 'publish', 'draft'], true)) {
            flash('error', __('Select posts and an action.'));
            Response::back('/admin/posts');
        }
        [$in, $params] = Database::in($ids);
        $db = db();
        if ($action === 'delete') {
            $n = $db->query("DELETE FROM posts WHERE id IN ($in)", $params)->rowCount();
            log_activity('delete', "Deleted $n posts (bulk)");
        } elseif ($action === 'publish') {
            $n = $db->query("UPDATE posts SET status = 'published', published_at = COALESCE(published_at, :now) WHERE id IN ($in)", $params + ['now' => now()])->rowCount();
            $db->query("UPDATE posts SET published_at = :now WHERE id IN ($in) AND published_at > :now2", $params + ['now' => now(), 'now2' => now()]);
            log_activity('update', "Published $n posts (bulk)");
        } else {
            $n = $db->query("UPDATE posts SET status = 'draft' WHERE id IN ($in)", $params)->rowCount();
            log_activity('update', "Moved $n posts to drafts (bulk)");
        }
        flash('success', __(':n posts updated.', ['n' => $n]));
        Response::back('/admin/posts');
    }
}
