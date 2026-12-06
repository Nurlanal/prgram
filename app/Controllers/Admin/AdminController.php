<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Controllers\Controller;
use App\Core\View;

abstract class AdminController extends Controller
{
    protected function view(string $template, array $data = [], string $title = '', string $active = ''): void
    {
        View::render('admin/' . $template, array_merge($data, ['title' => __($title), 'active' => $active]), 'admin/layout');
    }

    protected function counts(): array
    {
        $db = db();
        return [
            'pending_comments' => (int) $db->value("SELECT COUNT(*) FROM comments WHERE status = 'pending'"),
            'drafts' => (int) $db->value("SELECT COUNT(*) FROM posts WHERE status = 'draft'"),
        ];
    }

    /** Validates an optional media id, returns int or null. */
    protected function mediaId(string $field, ?string $type = null): ?int
    {
        $id = (int) ($_POST[$field] ?? 0);
        if ($id <= 0) {
            return null;
        }
        $sql = 'SELECT id FROM media WHERE id = :id' . ($type ? ' AND media_type = :t' : '');
        $params = ['id' => $id] + ($type ? ['t' => $type] : []);
        return db()->value($sql, $params) ? $id : null;
    }

    /** Parses a datetime-local input; returns 'Y-m-d H:i:s' or null. */
    protected function datetime(string $field): ?string
    {
        $v = trim((string) ($_POST[$field] ?? ''));
        if ($v === '') {
            return null;
        }
        $ts = strtotime($v);
        return $ts ? date('Y-m-d H:i:s', $ts) : null;
    }
}
