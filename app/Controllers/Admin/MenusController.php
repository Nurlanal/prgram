<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Request;
use App\Core\Response;

final class MenusController extends AdminController
{
    public const LOCATIONS = ['drawer' => 'Side menu (drawer)', 'footer' => 'Footer menu'];

    public function index(): void
    {
        $db = db();
        $items = [];
        foreach (array_keys(self::LOCATIONS) as $loc) {
            $items[$loc] = $db->fetchAll('SELECT * FROM menus WHERE location = :l ORDER BY sort_order, id', ['l' => $loc]);
        }
        $this->view('menus/index', [
            'items' => $items,
            'locations' => self::LOCATIONS,
            'pages' => $db->fetchAll("SELECT title, slug FROM pages WHERE status = 'published' ORDER BY title"),
            'categories' => $db->fetchAll('SELECT name, slug FROM categories ORDER BY name'),
            'edit' => Request::int('edit') ? $db->fetch('SELECT * FROM menus WHERE id = :id', ['id' => Request::int('edit')]) : null,
        ], 'Navigation Menus', 'menus');
    }

    public function save(): void
    {
        $id = Request::int('id') ?: null;
        $label = Request::str('label', '', 120);
        $urlIn = Request::str('url', '', 500);
        $loc = Request::str('location');
        $url = safe_url($urlIn);
        if ($label === '' || $url === '' || !isset(self::LOCATIONS[$loc])) {
            flash('error', __('Label, a valid URL (https://… or /path) and a location are required.'));
            Response::redirect('/admin/menus');
        }
        $data = ['label' => $label, 'url' => $url, 'location' => $loc, 'target' => Request::bool('new_tab') ? '_blank' : '_self'];
        if ($id) {
            db()->update('menus', $data, 'id = :id', ['id' => $id]);
        } else {
            $data['sort_order'] = (int) db()->value('SELECT COALESCE(MAX(sort_order), -1) + 1 FROM menus WHERE location = :l', ['l' => $loc]);
            $data['created_at'] = now();
            db()->insert('menus', $data);
        }
        log_activity('update', "Saved menu item “{$label}”");
        flash('success', __('Menu item saved.'));
        Response::redirect('/admin/menus');
    }

    public function move(string $id): void
    {
        $item = db()->fetch('SELECT * FROM menus WHERE id = :id', ['id' => (int) $id]);
        if ($item) {
            $list = db()->fetchAll('SELECT id FROM menus WHERE location = :l ORDER BY sort_order, id', ['l' => $item['location']]);
            $ids = array_map('intval', array_column($list, 'id'));
            $pos = array_search((int) $id, $ids, true);
            $swap = Request::str('dir') === 'up' ? $pos - 1 : $pos + 1;
            if ($pos !== false && isset($ids[$swap])) {
                [$ids[$pos], $ids[$swap]] = [$ids[$swap], $ids[$pos]];
            }
            foreach ($ids as $i => $mid) {
                db()->update('menus', ['sort_order' => $i], 'id = :id', ['id' => $mid]);
            }
        }
        Response::redirect('/admin/menus');
    }

    public function delete(string $id): void
    {
        db()->delete('menus', 'id = :id', ['id' => (int) $id]);
        flash('success', __('Menu item removed.'));
        Response::redirect('/admin/menus');
    }
}
