<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Request;
use App\Core\Response;
use App\Models\Post;

final class TaxonomyController extends AdminController
{
    public function categories(?string $id = null): void
    {
        $db = db();
        $edit = $id ? $db->fetch('SELECT * FROM categories WHERE id = :id', ['id' => (int) $id]) : null;
        $rows = $db->fetchAll('SELECT c.*, p.name AS parent_name, (SELECT COUNT(*) FROM posts WHERE category_id = c.id) AS post_count FROM categories c LEFT JOIN categories p ON p.id = c.parent_id ORDER BY c.sort_order, c.name');
        $this->view('taxonomy/categories', ['rows' => $rows, 'edit' => $edit], 'Categories', 'categories');
    }

    public function saveCategory(): void
    {
        $id = Request::int('id') ?: null;
        $name = Request::str('name', '', 120);
        if ($name === '') {
            flash('error', __('Category name is required.'));
            Response::back('/admin/categories');
        }
        $parent = Request::int('parent_id') ?: null;
        if ($parent && ($parent === $id || !db()->value('SELECT id FROM categories WHERE id = :id', ['id' => $parent]))) {
            $parent = null;
        }
        $data = [
            'name' => $name,
            'slug' => unique_slug('categories', Request::str('slug', '', 150) ?: $name, $id),
            'description' => Request::str('description', '', 2000) ?: null,
            'parent_id' => $parent,
            'sort_order' => Request::int('sort_order'),
            'seo_title' => Request::str('seo_title', '', 190) ?: null,
            'seo_description' => Request::str('seo_description', '', 320) ?: null,
        ];
        if ($id) {
            db()->update('categories', $data, 'id = :id', ['id' => $id]);
            log_activity('update', "Updated category “{$name}”", 'category', $id);
            flash('success', __('Category updated.'));
        } else {
            $id = db()->insert('categories', $data + ['created_at' => now()]);
            log_activity('create', "Created category “{$name}”", 'category', $id);
            flash('success', __('Category created.'));
        }
        Response::redirect('/admin/categories');
    }

    public function deleteCategory(string $id): void
    {
        $cat = db()->fetch('SELECT * FROM categories WHERE id = :id', ['id' => (int) $id]);
        if ($cat) {
            db()->delete('categories', 'id = :id', ['id' => (int) $id]);
            log_activity('delete', "Deleted category “{$cat['name']}”", 'category', (int) $id);
            flash('success', __('Category deleted. Its posts are now uncategorized.'));
        }
        Response::redirect('/admin/categories');
    }

    public function tags(?string $id = null): void
    {
        $db = db();
        $edit = $id ? $db->fetch('SELECT * FROM tags WHERE id = :id', ['id' => (int) $id]) : null;
        $q = Request::str('q', '', 100);
        $params = [];
        $where = '';
        if ($q !== '') {
            $where = 'WHERE t.name LIKE :q';
            $params['q'] = '%' . Post::likeEscape($q) . '%';
        }
        $rows = $db->fetchAll("SELECT t.*, COUNT(pt.post_id) AS post_count FROM tags t LEFT JOIN post_tags pt ON pt.tag_id = t.id $where GROUP BY t.id ORDER BY t.name", $params);
        $this->view('taxonomy/tags', ['rows' => $rows, 'edit' => $edit, 'q' => $q], 'Tags', 'tags');
    }

    public function tagsJson(): void
    {
        $q = Request::str('q', '', 60);
        $rows = db()->fetchAll('SELECT name FROM tags WHERE name LIKE :q ORDER BY name LIMIT 15', ['q' => Post::likeEscape($q) . '%']);
        Response::json(['ok' => true, 'tags' => array_column($rows, 'name')]);
    }

    public function saveTag(): void
    {
        $id = Request::int('id') ?: null;
        $name = Request::str('name', '', 120);
        if ($name === '') {
            flash('error', __('Tag name is required.'));
            Response::back('/admin/tags');
        }
        $data = [
            'name' => $name,
            'slug' => unique_slug('tags', Request::str('slug', '', 150) ?: $name, $id),
            'description' => Request::str('description', '', 2000) ?: null,
        ];
        if ($id) {
            db()->update('tags', $data, 'id = :id', ['id' => $id]);
            flash('success', __('Tag updated.'));
        } else {
            $id = db()->insert('tags', $data + ['created_at' => now()]);
            flash('success', __('Tag created.'));
        }
        log_activity('update', "Saved tag “{$name}”", 'tag', $id);
        Response::redirect('/admin/tags');
    }

    public function deleteTag(string $id): void
    {
        $tag = db()->fetch('SELECT * FROM tags WHERE id = :id', ['id' => (int) $id]);
        if ($tag) {
            db()->delete('tags', 'id = :id', ['id' => (int) $id]);
            log_activity('delete', "Deleted tag “{$tag['name']}”", 'tag', (int) $id);
            flash('success', __('Tag deleted.'));
        }
        Response::redirect('/admin/tags');
    }
}
