<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\App;

final class Comment
{
    /** Approved comments for a post as a threaded tree (1 level of replies). */
    public static function forPost(int $postId): array
    {
        $rows = App::db()->fetchAll("SELECT * FROM comments WHERE post_id = :p AND status = 'approved' ORDER BY created_at ASC", ['p' => $postId]);
        $top = [];
        $children = [];
        foreach ($rows as $r) {
            if ($r['parent_id']) {
                $children[(int) $r['parent_id']][] = $r;
            } else {
                $top[] = $r;
            }
        }
        foreach ($top as &$t) {
            $t['replies'] = $children[(int) $t['id']] ?? [];
        }
        return $top;
    }

    public static function avatarColor(string $name): string
    {
        $colors = ['#ff9f43', '#ee5253', '#0abde3', '#10ac84', '#5f27cd', '#f368e0', '#222f3e', '#ff6b6b', '#48dbfb', '#1dd1a1'];
        return $colors[abs(crc32(mb_strtolower($name))) % count($colors)];
    }
}
