<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\App;

final class Taxonomy
{
    /** Categories with number of public posts. */
    public static function categories(bool $onlyWithPosts = false): array
    {
        $sql = "SELECT c.*, (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id AND " . Post::publicCondition() . ") AS post_count
                FROM categories c ORDER BY c.sort_order ASC, c.name ASC";
        $rows = App::db()->fetchAll($sql, ['now' => now()]);
        return $onlyWithPosts ? array_values(array_filter($rows, static fn($r) => (int) $r['post_count'] > 0)) : $rows;
    }

    public static function popularTags(int $limit = 20): array
    {
        return App::db()->fetchAll(
            "SELECT t.*, COUNT(p.id) AS post_count FROM tags t
             INNER JOIN post_tags pt ON pt.tag_id = t.id
             INNER JOIN posts p ON p.id = pt.post_id AND " . Post::publicCondition() . "
             GROUP BY t.id ORDER BY post_count DESC, t.name ASC LIMIT $limit",
            ['now' => now()]
        );
    }

    public static function menu(string $location): array
    {
        return App::db()->fetchAll('SELECT * FROM menus WHERE location = :l ORDER BY sort_order ASC, id ASC', ['l' => $location]);
    }
}
