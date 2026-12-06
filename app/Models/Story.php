<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\App;

final class Story
{
    /** Active, non-expired stories for the public viewer. */
    public static function active(): array
    {
        $rows = App::db()->fetchAll(
            "SELECT s.*, m.file_path, m.media_type, m.mime_type, m.sizes, m.width, m.height, m.alt_text
             FROM stories s INNER JOIN media m ON m.id = s.media_id
             WHERE s.is_active = 1 AND (s.expires_at IS NULL OR s.expires_at > :now)
             ORDER BY s.sort_order ASC, s.created_at DESC",
            ['now' => now()]
        );
        return array_map([self::class, 'toPublic'], $rows);
    }

    public static function toPublic(array $s): array
    {
        $isVideo = $s['media_type'] === 'video';
        return [
            'id' => (int) $s['id'],
            'title' => $s['title'],
            'type' => $isVideo ? 'video' : 'image',
            'src' => $isVideo ? media_url($s['file_path']) : media_src($s, 'large'),
            'thumb' => $isVideo ? '' : media_src($s, 'thumb'),
            'link' => safe_url($s['link_url']) !== '' ? link_url(safe_url($s['link_url'])) : '',
            'link_label' => $s['link_label'] ?: __('Open link'),
            'duration' => max(3, min(60, (int) $s['duration_seconds'])),
            'created' => time_ago($s['created_at']),
            'created_at' => $s['created_at'],
            'is_new' => strtotime($s['created_at']) > time() - 86400,
        ];
    }

    public static function status(array $s): string
    {
        if (!(int) $s['is_active']) {
            return 'inactive';
        }
        if ($s['expires_at'] && strtotime($s['expires_at']) <= time()) {
            return 'expired';
        }
        return 'active';
    }
}
