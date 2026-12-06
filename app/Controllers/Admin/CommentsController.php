<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Auth;
use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Models\Post;

final class CommentsController extends AdminController
{
    public function index(): void
    {
        $db = db();
        $status = in_array($_GET['status'] ?? '', ['pending', 'approved', 'spam'], true) ? $_GET['status'] : '';
        $q = Request::str('q', '', 100);
        $where = ['1=1'];
        $params = [];
        if ($status) {
            $where[] = 'c.status = :s';
            $params['s'] = $status;
        }
        if ($q !== '') {
            $where[] = '(c.content LIKE :q OR c.author_name LIKE :q2 OR c.author_email LIKE :q3)';
            $like = '%' . Post::likeEscape($q) . '%';
            $params += ['q' => $like, 'q2' => $like, 'q3' => $like];
        }
        $w = implode(' AND ', $where);
        $per = 25;
        $page = $this->page();
        $total = (int) $db->value("SELECT COUNT(*) FROM comments c WHERE $w", $params);
        $rows = $db->fetchAll("SELECT c.*, p.title AS post_title, p.slug AS post_slug, pc.author_name AS parent_author FROM comments c
            INNER JOIN posts p ON p.id = c.post_id LEFT JOIN comments pc ON pc.id = c.parent_id
            WHERE $w ORDER BY c.created_at DESC LIMIT $per OFFSET " . (($page - 1) * $per), $params);
        $counts = ['all' => 0, 'pending' => 0, 'approved' => 0, 'spam' => 0];
        foreach ($db->fetchAll('SELECT status, COUNT(*) c FROM comments GROUP BY status') as $r) {
            $counts[$r['status']] = (int) $r['c'];
            $counts['all'] += (int) $r['c'];
        }
        $this->view('comments/index', ['rows' => $rows, 'counts' => $counts, 'status' => $status, 'q' => $q, 'page' => $page, 'pages' => max(1, (int) ceil($total / $per))], 'Comments', 'comments');
    }

    public function status(string $id): void
    {
        $s = Request::str('status');
        $c = db()->fetch('SELECT * FROM comments WHERE id = :id', ['id' => (int) $id]);
        if ($c && in_array($s, ['pending', 'approved', 'spam'], true)) {
            db()->update('comments', ['status' => $s], 'id = :id', ['id' => (int) $id]);
            Post::recountComments((int) $c['post_id']);
            log_activity('comment', "Marked comment by {$c['author_name']} as $s", 'comment', (int) $id);
            flash('success', __('Comment marked as :status.', ['status' => __($s)]));
        }
        Response::back('/admin/comments');
    }

    public function reply(string $id): void
    {
        $c = db()->fetch('SELECT * FROM comments WHERE id = :id', ['id' => (int) $id]);
        $content = Request::str('content', '', 3000);
        if (!$c || mb_strlen($content) < 1) {
            flash('error', __('Reply cannot be empty.'));
            Response::back('/admin/comments');
        }
        $me = Auth::user();
        db()->insert('comments', [
            'post_id' => $c['post_id'],
            'parent_id' => $c['parent_id'] ?: $c['id'],
            'author_name' => $me['full_name'],
            'author_email' => $me['email'],
            'content' => $content,
            'status' => 'approved',
            'is_admin' => 1,
            'ip_address' => Request::ip(),
            'user_agent' => Request::userAgent(),
            'created_at' => now(),
        ]);
        if ($c['status'] !== 'approved') {
            db()->update('comments', ['status' => 'approved'], 'id = :id', ['id' => $c['id']]);
        }
        Post::recountComments((int) $c['post_id']);
        log_activity('comment', "Replied to {$c['author_name']}", 'comment', (int) $id);
        flash('success', __('Reply published.'));
        Response::back('/admin/comments');
    }

    public function delete(string $id): void
    {
        $c = db()->fetch('SELECT * FROM comments WHERE id = :id', ['id' => (int) $id]);
        if ($c) {
            db()->delete('comments', 'id = :id', ['id' => (int) $id]);
            Post::recountComments((int) $c['post_id']);
            log_activity('delete', "Deleted comment by {$c['author_name']}", 'comment', (int) $id);
            flash('success', __('Comment deleted.'));
        }
        Response::back('/admin/comments');
    }

    public function bulk(): void
    {
        $ids = array_values(array_filter(array_map('intval', Request::arr('ids'))));
        $action = Request::str('bulk_action');
        if (!$ids || !in_array($action, ['approved', 'pending', 'spam', 'delete'], true)) {
            flash('error', __('Select comments and an action.'));
            Response::back('/admin/comments');
        }
        [$in, $params] = Database::in($ids);
        $postIds = db()->column("SELECT DISTINCT post_id FROM comments WHERE id IN ($in)", $params);
        if ($action === 'delete') {
            db()->query("DELETE FROM comments WHERE id IN ($in)", $params);
        } else {
            db()->query("UPDATE comments SET status = :s WHERE id IN ($in)", $params + ['s' => $action]);
        }
        foreach ($postIds as $pid) {
            Post::recountComments((int) $pid);
        }
        log_activity('comment', count($ids) . " comments: $action (bulk)");
        flash('success', __(':n comments updated.', ['n' => count($ids)]));
        Response::back('/admin/comments');
    }
}
