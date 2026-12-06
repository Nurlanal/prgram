<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Auth;
use App\Core\HtmlSanitizer;
use App\Core\MediaService;
use App\Core\Request;
use App\Core\Response;

final class PagesController extends AdminController
{
    /** Slugs reserved by the router. */
    private const RESERVED = ['admin', 'api', 'post', 'category', 'tag', 'explore', 'search', 'likes', 'profile', 'feed', 'install', 'uploads', 'assets', 'sitemap-xml', 'robots-txt'];

    public function index(): void
    {
        $rows = db()->fetchAll('SELECT id, title, slug, status, updated_at FROM pages ORDER BY title');
        $this->view('pages/index', ['rows' => $rows], 'Pages', 'pages');
    }

    public function form(?string $id = null): void
    {
        $page = $id ? db()->fetch('SELECT * FROM pages WHERE id = :id', ['id' => (int) $id]) : null;
        if ($id && !$page) {
            Response::redirect('/admin/pages');
        }
        $page ??= ['id' => null, 'title' => '', 'slug' => '', 'content' => '', 'status' => 'draft', 'seo_title' => '', 'seo_description' => '', 'featured_media_id' => null];
        $old = $_SESSION['_page_old'] ?? null;
        unset($_SESSION['_page_old']);
        if (is_array($old)) {
            $page = array_merge($page, $old);
        }
        $this->view('pages/form', [
            'page' => $page,
            'featured' => MediaService::find($page['featured_media_id'] ? (int) $page['featured_media_id'] : null),
            'useEditor' => true,
        ], $page['id'] ? 'Edit page' : 'New page', 'pages');
    }

    public function save(): void
    {
        $id = Request::int('id') ?: null;
        $title = Request::str('title', '', 255);
        $slug = slugify(Request::str('slug', '', 200) ?: $title);
        if (in_array($slug, self::RESERVED, true)) {
            $slug .= '-page';
        }
        $data = [
            'title' => $title,
            'slug' => $slug !== '' ? unique_slug('pages', $slug, $id) : 'page-' . time(),
            'content' => HtmlSanitizer::clean((string) ($_POST['content'] ?? '')),
            'status' => Request::str('status') === 'published' ? 'published' : 'draft',
            'seo_title' => Request::str('seo_title', '', 190) ?: null,
            'seo_description' => Request::str('seo_description', '', 320) ?: null,
            'featured_media_id' => $this->mediaId('featured_media_id', 'image'),
        ];
        if ($title === '') {
            $_SESSION['_page_old'] = $data + ['id' => $id];
            flash('error', __('Page title is required.'));
            Response::redirect($id ? "/admin/pages/$id/edit" : '/admin/pages/new');
        }
        if ($id) {
            db()->update('pages', $data + ['updated_at' => now()], 'id = :id', ['id' => $id]);
        } else {
            $id = db()->insert('pages', $data + ['author_id' => Auth::id(), 'created_at' => now(), 'updated_at' => now()]);
        }
        log_activity('update', "Saved page “{$title}”", 'page', $id);
        flash('success', $data['status'] === 'published' ? __('Page published.') : __('Page saved as draft.'));
        Response::redirect("/admin/pages/$id/edit");
    }

    public function delete(string $id): void
    {
        $p = db()->fetch('SELECT title FROM pages WHERE id = :id', ['id' => (int) $id]);
        if ($p) {
            db()->delete('pages', 'id = :id', ['id' => (int) $id]);
            log_activity('delete', "Deleted page “{$p['title']}”", 'page', (int) $id);
            flash('success', __('Page deleted.'));
        }
        Response::redirect('/admin/pages');
    }
}
