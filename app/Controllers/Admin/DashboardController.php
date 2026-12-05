<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

final class DashboardController extends AdminController
{
    public function index(): void
    {
        $db = db();
        $stats = $db->fetch("SELECT
            COUNT(*) AS total,
            SUM(status = 'published' AND published_at <= :now) AS published,
            SUM(status = 'draft') AS drafts,
            SUM(status = 'scheduled' AND published_at > :now2) AS scheduled,
            COALESCE(SUM(views_count), 0) AS views,
            COALESCE(SUM(likes_count), 0) AS likes
            FROM posts", ['now' => now(), 'now2' => now()]);
        $stats['comments'] = (int) $db->value('SELECT COUNT(*) FROM comments');
        $stats['pending'] = (int) $db->value("SELECT COUNT(*) FROM comments WHERE status = 'pending'");
        $stats['stories'] = (int) $db->value('SELECT COUNT(*) FROM stories');
        $stats['active_stories'] = (int) $db->value('SELECT COUNT(*) FROM stories WHERE is_active = 1 AND (expires_at IS NULL OR expires_at > :n)', ['n' => now()]);
        $stats['media'] = (int) $db->value('SELECT COUNT(*) FROM media');
        $stats['pages'] = (int) $db->value('SELECT COUNT(*) FROM pages');

        // Daily unique views for the last 14 days (real data from post_views).
        $from = date('Y-m-d', strtotime('-13 days'));
        $rows = $db->fetchAll('SELECT viewed_on, COUNT(*) AS c FROM post_views WHERE viewed_on >= :f GROUP BY viewed_on', ['f' => $from]);
        $byDay = [];
        foreach ($rows as $r) {
            $byDay[$r['viewed_on']] = (int) $r['c'];
        }
        $likeRows = $db->fetchAll('SELECT DATE(created_at) AS d, COUNT(*) AS c FROM likes WHERE created_at >= :f GROUP BY DATE(created_at)', ['f' => $from . ' 00:00:00']);
        $likesByDay = [];
        foreach ($likeRows as $r) {
            $likesByDay[$r['d']] = (int) $r['c'];
        }
        $chart = [];
        for ($i = 13; $i >= 0; $i--) {
            $d = date('Y-m-d', strtotime("-$i days"));
            $chart[] = ['date' => $d, 'views' => $byDay[$d] ?? 0, 'likes' => $likesByDay[$d] ?? 0];
        }

        $this->view('dashboard', [
            'stats' => $stats,
            'chart' => $chart,
            'recentPosts' => $db->fetchAll('SELECT id, title, slug, status, published_at, updated_at, views_count, likes_count, comments_count FROM posts ORDER BY updated_at DESC LIMIT 6'),
            'topPosts' => $db->fetchAll("SELECT id, title, slug, views_count, likes_count FROM posts WHERE status = 'published' ORDER BY views_count DESC LIMIT 5"),
            'recentComments' => $db->fetchAll('SELECT c.*, p.title AS post_title, p.slug AS post_slug FROM comments c INNER JOIN posts p ON p.id = c.post_id ORDER BY c.created_at DESC LIMIT 5'),
            'activity' => $db->fetchAll('SELECT l.*, a.full_name FROM activity_log l LEFT JOIN administrators a ON a.id = l.admin_id ORDER BY l.created_at DESC, l.id DESC LIMIT 12'),
        ], 'Dashboard', 'dashboard');
    }
}
