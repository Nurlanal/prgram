<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\App;
use App\Core\Database;

final class Post
{
    public const SELECT = "p.*, c.name AS category_name, c.slug AS category_slug,
        a.full_name AS author_name, a.username AS author_username, a.avatar AS author_avatar, a.is_verified AS author_verified,
        fm.file_path AS fm_file_path, fm.sizes AS fm_sizes, fm.width AS fm_width, fm.height AS fm_height, fm.alt_text AS fm_alt_text, fm.title AS fm_title,
        vm.file_path AS vm_file_path, vm.mime_type AS vm_mime_type";

    public const JOINS = "LEFT JOIN categories c ON c.id = p.category_id
        LEFT JOIN administrators a ON a.id = p.author_id
        LEFT JOIN media fm ON fm.id = p.featured_media_id
        LEFT JOIN media vm ON vm.id = p.video_media_id";

    public static function publicCondition(): string
    {
        return "p.status IN ('published','scheduled') AND p.published_at IS NOT NULL AND p.published_at <= :now";
    }

    public static function hydrate(array $row): array
    {
        $row['featured'] = !empty($row['fm_file_path']) ? [
            'file_path' => $row['fm_file_path'], 'sizes' => $row['fm_sizes'], 'width' => $row['fm_width'],
            'height' => $row['fm_height'], 'alt_text' => $row['fm_alt_text'] ?: $row['title'], 'title' => $row['fm_title'],
        ] : null;
        $row['video'] = !empty($row['vm_file_path']) ? ['url' => media_url($row['vm_file_path']), 'mime' => $row['vm_mime_type']] : null;
        $row['embed'] = video_embed_url($row['video_url'] ?? '');
        $row['is_video'] = $row['post_format'] === 'video' && ($row['video'] || $row['embed']);
        $row['summary'] = trim((string) $row['excerpt']) !== '' ? (string) $row['excerpt'] : text_excerpt($row['content'] ?? '', 180);
        return $row;
    }

    /**
     * Public listing with filters: category_id, tag_id, q, in (title|content|all), order (latest|popular|liked), ids.
     */
    public static function list(array $f = [], int $page = 1, int $perPage = 10): array
    {
        [$where, $params, $joins] = self::filters($f);
        $order = match ($f['order'] ?? 'latest') {
            'popular' => 'p.views_count DESC, p.likes_count DESC, p.published_at DESC',
            'liked' => 'p.likes_count DESC, p.published_at DESC',
            'pinned' => 'p.is_pinned DESC, p.published_at DESC',
            'relevance' => 'relevance DESC, p.published_at DESC',
            default => 'p.published_at DESC, p.id DESC',
        };
        $relevance = '';
        if (($f['order'] ?? '') === 'relevance' && !empty($f['q'])) {
            $relevance = ', (CASE WHEN p.title LIKE :rq THEN 2 ELSE 0 END + CASE WHEN p.excerpt LIKE :rq2 THEN 1 ELSE 0 END) AS relevance';
            $params['rq'] = '%' . self::likeEscape($f['q']) . '%';
            $params['rq2'] = $params['rq'];
        }
        $offset = max(0, ($page - 1) * $perPage);
        $sql = 'SELECT ' . self::SELECT . $relevance . ' FROM posts p ' . self::JOINS . ' ' . $joins . ' WHERE ' . $where
            . " ORDER BY $order LIMIT $perPage OFFSET $offset";
        return array_map([self::class, 'hydrate'], App::db()->fetchAll($sql, $params));
    }

    public static function count(array $f = []): int
    {
        [$where, $params, $joins] = self::filters($f);
        return (int) App::db()->value('SELECT COUNT(*) FROM posts p ' . $joins . ' WHERE ' . $where, $params);
    }

    private static function filters(array $f): array
    {
        $where = [self::publicCondition()];
        $params = ['now' => now()];
        $joins = '';
        if (!empty($f['category_id'])) {
            $where[] = 'p.category_id = :cat';
            $params['cat'] = (int) $f['category_id'];
        }
        if (!empty($f['tag_id'])) {
            $joins .= ' INNER JOIN post_tags ptf ON ptf.post_id = p.id AND ptf.tag_id = :tag';
            $params['tag'] = (int) $f['tag_id'];
        }
        if (!empty($f['visitor'])) {
            $joins .= ' INNER JOIN likes lk ON lk.post_id = p.id AND lk.visitor_hash = :visitor';
            $params['visitor'] = $f['visitor'];
        }
        if (!empty($f['exclude'])) {
            $where[] = 'p.id <> :exclude';
            $params['exclude'] = (int) $f['exclude'];
        }
        if (!empty($f['format'])) {
            $where[] = 'p.post_format = :fmt';
            $params['fmt'] = $f['format'];
        }
        if (isset($f['q']) && $f['q'] !== '') {
            $like = '%' . self::likeEscape($f['q']) . '%';
            $in = $f['in'] ?? 'all';
            if ($in === 'title') {
                $where[] = 'p.title LIKE :q1';
                $params['q1'] = $like;
            } elseif ($in === 'content') {
                $where[] = '(p.content LIKE :q2 OR p.excerpt LIKE :q3)';
                $params['q2'] = $like;
                $params['q3'] = $like;
            } else {
                $where[] = '(p.title LIKE :q1 OR p.excerpt LIKE :q2 OR p.content LIKE :q3)';
                $params['q1'] = $like;
                $params['q2'] = $like;
                $params['q3'] = $like;
            }
        }
        return [implode(' AND ', $where), $params, $joins];
    }

    public static function likeEscape(string $s): string
    {
        return addcslashes($s, '%_\\');
    }

    public static function findPublic(string $slug): ?array
    {
        $row = App::db()->fetch('SELECT ' . self::SELECT . ' FROM posts p ' . self::JOINS . ' WHERE p.slug = :slug AND ' . self::publicCondition(), ['slug' => $slug, 'now' => now()]);
        return $row ? self::hydrate($row) : null;
    }

    public static function findAny(int $id): ?array
    {
        $row = App::db()->fetch('SELECT ' . self::SELECT . ' FROM posts p ' . self::JOINS . ' WHERE p.id = :id', ['id' => $id]);
        return $row ? self::hydrate($row) : null;
    }

    public static function findBySlugAny(string $slug): ?array
    {
        $row = App::db()->fetch('SELECT ' . self::SELECT . ' FROM posts p ' . self::JOINS . ' WHERE p.slug = :slug', ['slug' => $slug]);
        return $row ? self::hydrate($row) : null;
    }

    public static function tags(int $postId): array
    {
        return App::db()->fetchAll('SELECT t.* FROM tags t INNER JOIN post_tags pt ON pt.tag_id = t.id WHERE pt.post_id = :id ORDER BY t.name', ['id' => $postId]);
    }

    /** Map postId => [tags] for a list of posts (avoids N+1 queries). */
    public static function tagsFor(array $posts): array
    {
        $ids = array_map(static fn($p) => (int) $p['id'], $posts);
        if (!$ids) {
            return [];
        }
        [$in, $params] = Database::in($ids);
        $rows = App::db()->fetchAll("SELECT pt.post_id, t.name, t.slug FROM post_tags pt INNER JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id IN ($in) ORDER BY t.name", $params);
        $map = [];
        foreach ($rows as $r) {
            $map[(int) $r['post_id']][] = $r;
        }
        return $map;
    }

    /** Ids of the given posts that the current visitor has liked. */
    public static function likedIds(array $posts): array
    {
        $ids = array_map(static fn($p) => (int) $p['id'], $posts);
        if (!$ids) {
            return [];
        }
        [$in, $params] = Database::in($ids);
        $params['v'] = visitor_hash();
        return array_map('intval', App::db()->column("SELECT post_id FROM likes WHERE visitor_hash = :v AND post_id IN ($in)", $params));
    }

    public static function related(array $post, int $limit = 4): array
    {
        $params = ['id' => (int) $post['id'], 'now' => now(), 'cat' => (int) ($post['category_id'] ?? 0)];
        $sql = 'SELECT ' . self::SELECT . ',
                (SELECT COUNT(*) FROM post_tags a1 INNER JOIN post_tags b1 ON a1.tag_id = b1.tag_id WHERE a1.post_id = p.id AND b1.post_id = :id2) AS shared_tags
            FROM posts p ' . self::JOINS . '
            WHERE ' . self::publicCondition() . ' AND p.id <> :id
            ORDER BY (shared_tags * 2 + (p.category_id = :cat)) DESC, p.published_at DESC
            LIMIT ' . $limit;
        $params['id2'] = (int) $post['id'];
        return array_map([self::class, 'hydrate'], App::db()->fetchAll($sql, $params));
    }

    public static function adjacent(array $post): array
    {
        $db = App::db();
        $base = 'SELECT p.title, p.slug FROM posts p WHERE ' . self::publicCondition();
        $prev = $db->fetch($base . ' AND p.published_at < :d ORDER BY p.published_at DESC LIMIT 1', ['now' => now(), 'd' => $post['published_at']]);
        $next = $db->fetch($base . ' AND p.published_at > :d ORDER BY p.published_at ASC LIMIT 1', ['now' => now(), 'd' => $post['published_at']]);
        return [$prev, $next];
    }

    /** Replace a post's tags from a comma separated list of names. */
    public static function syncTags(int $postId, string $csv): void
    {
        $db = App::db();
        $names = array_unique(array_filter(array_map(static fn($t) => mb_substr(trim($t), 0, 60), explode(',', $csv)), static fn($t) => $t !== ''));
        $db->delete('post_tags', 'post_id = :id', ['id' => $postId]);
        foreach (array_slice($names, 0, 30) as $name) {
            $slug = slugify($name);
            if ($slug === '') {
                continue;
            }
            $tagId = (int) $db->value('SELECT id FROM tags WHERE slug = :s', ['s' => $slug]);
            if (!$tagId) {
                $tagId = $db->insert('tags', ['name' => $name, 'slug' => $slug, 'created_at' => now()]);
            }
            $db->query('INSERT IGNORE INTO post_tags (post_id, tag_id) VALUES (:p, :t)', ['p' => $postId, 't' => $tagId]);
        }
    }

    public static function recountComments(int $postId): void
    {
        App::db()->query("UPDATE posts SET comments_count = (SELECT COUNT(*) FROM comments WHERE post_id = :id AND status = 'approved'), updated_at = updated_at WHERE id = :id2", ['id' => $postId, 'id2' => $postId]);
    }

    /** Record a unique daily view. Returns true when counted. */
    public static function recordView(int $postId): bool
    {
        $db = App::db();
        $stmt = $db->query('INSERT IGNORE INTO post_views (post_id, visitor_hash, viewed_on, created_at) VALUES (:p, :v, :d, :c)', [
            'p' => $postId, 'v' => visitor_hash(), 'd' => date('Y-m-d'), 'c' => now(),
        ]);
        if ($stmt->rowCount() > 0) {
            $db->query('UPDATE posts SET views_count = views_count + 1, updated_at = updated_at WHERE id = :id', ['id' => $postId]);
            return true;
        }
        return false;
    }

    /** Toggle like for current visitor. Returns [liked, count]. */
    public static function toggleLike(int $postId): array
    {
        $db = App::db();
        return $db->transaction(static function ($db) use ($postId) {
            $v = visitor_hash();
            $exists = $db->value('SELECT id FROM likes WHERE post_id = :p AND visitor_hash = :v', ['p' => $postId, 'v' => $v]);
            if ($exists) {
                $db->delete('likes', 'id = :id', ['id' => $exists]);
                $liked = false;
            } else {
                $db->query('INSERT IGNORE INTO likes (post_id, visitor_hash, created_at) VALUES (:p, :v, :c)', ['p' => $postId, 'v' => $v, 'c' => now()]);
                $liked = true;
            }
            $count = (int) $db->value('SELECT COUNT(*) FROM likes WHERE post_id = :p', ['p' => $postId]);
            $db->query('UPDATE posts SET likes_count = :c, updated_at = updated_at WHERE id = :id', ['c' => $count, 'id' => $postId]);
            return [$liked, $count];
        });
    }
}
