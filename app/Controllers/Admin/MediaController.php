<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\MediaService;
use App\Core\Request;
use App\Core\Response;
use App\Models\Post;

final class MediaController extends AdminController
{
    private function query(int $page, int $per): array
    {
        $where = ['1=1'];
        $params = [];
        $type = Request::str('type');
        if (in_array($type, ['image', 'video'], true)) {
            $where[] = 'media_type = :t';
            $params['t'] = $type;
        }
        $q = Request::str('q', '', 100);
        if ($q !== '') {
            $where[] = '(file_name LIKE :q OR original_name LIKE :q2 OR title LIKE :q3 OR alt_text LIKE :q4)';
            $like = '%' . Post::likeEscape($q) . '%';
            $params += ['q' => $like, 'q2' => $like, 'q3' => $like, 'q4' => $like];
        }
        $month = Request::str('month');
        if (preg_match('/^\d{4}-\d{2}$/', $month)) {
            $where[] = 'created_at >= :m1 AND created_at < :m2';
            $params['m1'] = $month . '-01 00:00:00';
            $params['m2'] = date('Y-m-01 00:00:00', strtotime($month . '-01 +1 month'));
        }
        $w = implode(' AND ', $where);
        $total = (int) db()->value("SELECT COUNT(*) FROM media WHERE $w", $params);
        $offset = ($page - 1) * $per;
        $rows = db()->fetchAll("SELECT * FROM media WHERE $w ORDER BY created_at DESC, id DESC LIMIT $per OFFSET $offset", $params);
        return [$rows, $total];
    }

    public function index(): void
    {
        $page = $this->page();
        $per = 40;
        [$rows, $total] = $this->query($page, $per);
        $months = db()->fetchAll("SELECT DATE_FORMAT(created_at, '%Y-%m') AS m, COUNT(*) AS c FROM media GROUP BY m ORDER BY m DESC");
        $usage = db()->fetch('SELECT COUNT(*) AS n, COALESCE(SUM(file_size),0) AS bytes FROM media');
        $this->view('media/index', [
            'rows' => $rows, 'total' => $total, 'page' => $page, 'pages' => max(1, (int) ceil($total / $per)),
            'months' => $months, 'usage' => $usage,
        ], 'Media Library', 'media');
    }

    public function json(): void
    {
        $page = $this->page();
        [$rows, $total] = $this->query($page, 30);
        Response::json(['ok' => true, 'items' => array_map([MediaService::class, 'toArray'], $rows), 'next' => $page * 30 < $total ? $page + 1 : null, 'total' => $total]);
    }

    public function upload(): void
    {
        if (empty($_FILES['file'])) {
            $max = ini_get('post_max_size');
            Response::json(['ok' => false, 'error' => __('No file received. The upload may exceed the server limit (:max).', ['max' => $max])], 422);
        }
        try {
            $only = in_array(Request::str('only'), ['image', 'video'], true) ? Request::str('only') : null;
            $m = MediaService::upload($_FILES['file'], $only);
            log_activity('upload', "Uploaded media “{$m['file_name']}”", 'media', (int) $m['id']);
            Response::json(['ok' => true, 'item' => MediaService::toArray($m)]);
        } catch (\RuntimeException $e) {
            Response::json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function show(string $id): void
    {
        $m = MediaService::find((int) $id);
        if (!$m) {
            Response::json(['ok' => false, 'error' => __('Not found')], 404);
        }
        $db = db();
        $path = $m['file_path'];
        $usedIn = $db->fetchAll('SELECT id, title FROM posts WHERE featured_media_id = :id OR video_media_id = :id2 OR content LIKE :p LIMIT 10', ['id' => $m['id'], 'id2' => $m['id'], 'p' => '%' . Post::likeEscape($path) . '%']);
        $item = MediaService::toArray($m);
        $item['used_in'] = array_map(static fn($p) => ['title' => $p['title'], 'url' => url('/admin/posts/' . $p['id'] . '/edit')], $usedIn);
        $item['stories'] = (int) $db->value('SELECT COUNT(*) FROM stories WHERE media_id = :id', ['id' => $m['id']]);
        Response::json(['ok' => true, 'item' => $item]);
    }

    public function update(string $id): void
    {
        $m = MediaService::find((int) $id);
        if (!$m) {
            Response::json(['ok' => false, 'error' => __('Not found')], 404);
        }
        try {
            $newName = Request::str('file_name', '', 120);
            if ($newName !== '' && $newName !== pathinfo($m['file_name'], PATHINFO_FILENAME)) {
                $m = MediaService::rename((int) $id, $newName);
            }
            db()->update('media', [
                'title' => Request::str('title', '', 190) ?: null,
                'alt_text' => Request::str('alt_text', '', 255) ?: null,
                'caption' => Request::str('caption', '', 500) ?: null,
            ], 'id = :id', ['id' => (int) $id]);
            log_activity('update', "Updated media “{$m['file_name']}”", 'media', (int) $id);
            Response::json(['ok' => true, 'item' => MediaService::toArray(MediaService::find((int) $id))]);
        } catch (\RuntimeException $e) {
            Response::json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function delete(string $id): void
    {
        $m = MediaService::find((int) $id);
        if ($m && MediaService::delete((int) $id)) {
            log_activity('delete', "Deleted media “{$m['file_name']}”", 'media', (int) $id);
        }
        if (\App\Core\Request::wantsJson()) {
            Response::json(['ok' => true]);
        }
        flash('success', __('File deleted.'));
        Response::redirect('/admin/media');
    }
}
