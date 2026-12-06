<?php
declare(strict_types=1);

namespace App\Core;

/**
 * Secure upload handling, thumbnail generation and media file management.
 */
final class MediaService
{
    public const IMAGE_TYPES = [
        'jpg' => ['image/jpeg'],
        'jpeg' => ['image/jpeg'],
        'png' => ['image/png'],
        'webp' => ['image/webp'],
        'gif' => ['image/gif'],
    ];
    public const VIDEO_TYPES = [
        'mp4' => ['video/mp4', 'application/mp4', 'video/quicktime', 'video/x-m4v'],
        'webm' => ['video/webm', 'audio/webm'],
    ];
    /** label => [width, height, crop] */
    public const SIZES = [
        'thumb' => [400, 400, true],
        'medium' => [800, 0, false],
        'large' => [1600, 0, false],
    ];

    public static function accept(): string
    {
        return '.jpg,.jpeg,.png,.webp,.gif,.mp4,.webm';
    }

    /**
     * Validate and store an uploaded file ($_FILES entry). Returns media row.
     * @throws \RuntimeException with a user friendly message.
     */
    public static function upload(array $file, ?string $only = null): array
    {
        if (!isset($file['error']) || is_array($file['error'])) {
            throw new \RuntimeException(__('Invalid upload.'));
        }
        switch ($file['error']) {
            case UPLOAD_ERR_OK:
                break;
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                throw new \RuntimeException(__('File is larger than the server allows (:max).', ['max' => ini_get('upload_max_filesize')]));
            case UPLOAD_ERR_NO_FILE:
                throw new \RuntimeException(__('No file was selected.'));
            default:
                throw new \RuntimeException(__('Upload failed (error code :code).', ['code' => (int) $file['error']]));
        }
        if (!is_uploaded_file($file['tmp_name']) && PHP_SAPI !== 'cli') {
            throw new \RuntimeException(__('Invalid upload source.'));
        }

        $original = (string) $file['name'];
        $ext = strtolower(pathinfo($original, PATHINFO_EXTENSION));
        $isImage = isset(self::IMAGE_TYPES[$ext]);
        $isVideo = isset(self::VIDEO_TYPES[$ext]);
        if (!$isImage && !$isVideo) {
            throw new \RuntimeException(__('File type not allowed. Allowed: JPG, JPEG, PNG, WEBP, GIF, MP4, WEBM.'));
        }
        if ($only === 'image' && !$isImage) {
            throw new \RuntimeException(__('Please upload an image (JPG, PNG, WEBP or GIF).'));
        }
        if ($only === 'video' && !$isVideo) {
            throw new \RuntimeException(__('Please upload a video (MP4 or WEBM).'));
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = (string) $finfo->file($file['tmp_name']);
        $allowedMimes = $isImage ? self::IMAGE_TYPES[$ext] : self::VIDEO_TYPES[$ext];
        if (!in_array($mime, $allowedMimes, true)) {
            throw new \RuntimeException(__('File content does not match its extension (:mime).', ['mime' => $mime]));
        }

        $size = (int) filesize($file['tmp_name']);
        $maxMb = (int) Settings::get($isImage ? 'upload_max_image_mb' : 'upload_max_video_mb', $isImage ? '10' : '100');
        if ($size <= 0 || $size > $maxMb * 1024 * 1024) {
            throw new \RuntimeException($isImage ? __('File too large. Maximum :n MB for images.', ['n' => $maxMb]) : __('File too large. Maximum :n MB for videos.', ['n' => $maxMb]));
        }

        $width = $height = null;
        if ($isImage) {
            $info = @getimagesize($file['tmp_name']);
            if (!$info || $info[0] < 1 || $info[1] < 1) {
                throw new \RuntimeException(__('The image is corrupted or unreadable.'));
            }
            if ($info[0] * $info[1] > 40000000) {
                throw new \RuntimeException(__('Image dimensions are too large (max 40 megapixels).'));
            }
            [$width, $height] = $info;
            // Reject files carrying embedded PHP or HTML payloads.
            $head = (string) file_get_contents($file['tmp_name'], false, null, 0, 1024 * 256);
            if (preg_match('/<\?php|<script|<\?=/i', $head)) {
                throw new \RuntimeException(__('The image contains suspicious content.'));
            }
        }

        $dirRel = 'uploads/' . date('Y') . '/' . date('m');
        $dirAbs = BASE_PATH . '/' . $dirRel;
        if (!is_dir($dirAbs) && !mkdir($dirAbs, 0755, true) && !is_dir($dirAbs)) {
            throw new \RuntimeException(__('Cannot create upload folder. Check permissions of /uploads.'));
        }
        $baseName = slugify(pathinfo($original, PATHINFO_FILENAME), 80) ?: 'file';
        $fileName = self::uniqueName($dirAbs, $baseName, $ext);
        $target = $dirAbs . '/' . $fileName;

        $moved = PHP_SAPI === 'cli' ? copy($file['tmp_name'], $target) : move_uploaded_file($file['tmp_name'], $target);
        if (!$moved) {
            throw new \RuntimeException(__('Could not save the uploaded file.'));
        }
        @chmod($target, 0644);

        $sizes = [];
        if ($isImage) {
            self::fixOrientation($target, $mime);
            $dim = @getimagesize($target);
            if ($dim) {
                [$width, $height] = $dim;
            }
            $sizes = self::makeThumbnails($target, $dirRel, $mime);
            clearstatcache(true, $target);
            $size = (int) filesize($target);
        }

        $title = mb_substr(trim(preg_replace('/[-_]+/', ' ', pathinfo($original, PATHINFO_FILENAME)) ?? ''), 0, 190);
        $id = App::db()->insert('media', [
            'uploaded_by' => Auth::id(),
            'file_name' => $fileName,
            'file_path' => $dirRel . '/' . $fileName,
            'original_name' => mb_substr($original, 0, 255),
            'title' => $title,
            'alt_text' => $isImage ? $title : null,
            'mime_type' => $mime,
            'media_type' => $isImage ? 'image' : 'video',
            'file_size' => $size,
            'width' => $width,
            'height' => $height,
            'sizes' => $sizes ? json_encode($sizes, JSON_UNESCAPED_SLASHES) : null,
            'created_at' => now(),
        ]);
        return App::db()->fetch('SELECT * FROM media WHERE id = :id', ['id' => $id]);
    }

    private static function uniqueName(string $dir, string $base, string $ext): string
    {
        $name = "$base.$ext";
        $i = 2;
        $rel = ltrim(substr($dir, strlen(BASE_PATH)), '/');
        while (file_exists("$dir/$name") || App::db()->value('SELECT id FROM media WHERE file_path = :p', ['p' => "$rel/$name"])) {
            $name = "$base-$i.$ext";
            $i++;
        }
        return $name;
    }

    private static function load(string $path, string $mime): ?\GdImage
    {
        $img = match ($mime) {
            'image/jpeg' => @imagecreatefromjpeg($path),
            'image/png' => @imagecreatefrompng($path),
            'image/webp' => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($path) : false,
            'image/gif' => @imagecreatefromgif($path),
            default => false,
        };
        return $img instanceof \GdImage ? $img : null;
    }

    private static function save(\GdImage $img, string $path, string $mime): bool
    {
        return match ($mime) {
            'image/jpeg' => imagejpeg($img, $path, 82),
            'image/png' => imagepng($img, $path, 7),
            'image/webp' => function_exists('imagewebp') ? imagewebp($img, $path, 80) : false,
            'image/gif' => imagegif($img, $path),
            default => false,
        };
    }

    /** Rotates JPEGs according to EXIF and re-encodes (strips metadata/payloads). */
    private static function fixOrientation(string $path, string $mime): void
    {
        if (!extension_loaded('gd') || $mime === 'image/gif') {
            return; // GIFs kept as-is to preserve animation.
        }
        $img = self::load($path, $mime);
        if (!$img) {
            return;
        }
        if ($mime === 'image/jpeg' && function_exists('exif_read_data')) {
            $exif = @exif_read_data($path);
            $o = (int) ($exif['Orientation'] ?? 1);
            $rotated = match ($o) {
                3 => imagerotate($img, 180, 0),
                6 => imagerotate($img, -90, 0),
                8 => imagerotate($img, 90, 0),
                default => null,
            };
            if ($rotated instanceof \GdImage) {
                $img = $rotated;
            }
        }
        if ($mime === 'image/png' || $mime === 'image/webp') {
            imagealphablending($img, false);
            imagesavealpha($img, true);
        }
        self::save($img, $path, $mime);
    }

    public static function makeThumbnails(string $source, string $dirRel, string $mime): array
    {
        if (!extension_loaded('gd')) {
            return [];
        }
        $img = self::load($source, $mime);
        if (!$img) {
            return [];
        }
        $w = imagesx($img);
        $h = imagesy($img);
        $info = pathinfo($source);
        $out = [];
        foreach (self::SIZES as $label => [$tw, $th, $crop]) {
            if ($crop) {
                $side = min($w, $h);
                $sx = (int) (($w - $side) / 2);
                $sy = (int) (($h - $side) / 2);
                $dw = min($tw, $side);
                $dh = $dw;
                $srcW = $srcH = $side;
            } else {
                if ($w <= $tw) {
                    continue; // no upscaling
                }
                $sx = $sy = 0;
                $srcW = $w;
                $srcH = $h;
                $dw = $tw;
                $dh = (int) round($h * ($tw / $w));
            }
            $dst = imagecreatetruecolor($dw, $dh);
            if ($mime === 'image/png' || $mime === 'image/webp' || $mime === 'image/gif') {
                imagealphablending($dst, false);
                imagesavealpha($dst, true);
                imagefill($dst, 0, 0, imagecolorallocatealpha($dst, 0, 0, 0, 127));
            }
            imagecopyresampled($dst, $img, 0, 0, $sx, $sy, $dw, $dh, $srcW, $srcH);
            $name = $info['filename'] . "-{$dw}x{$dh}." . $info['extension'];
            if (self::save($dst, $info['dirname'] . '/' . $name, $mime)) {
                $out[$label] = ['path' => $dirRel . '/' . $name, 'width' => $dw, 'height' => $dh];
            }
        }
        return $out;
    }

    /** All files (original + thumbnails) belonging to a media row. */
    public static function files(array $media): array
    {
        $files = [BASE_PATH . '/' . $media['file_path']];
        foreach (media_sizes($media) as $s) {
            if (!empty($s['path'])) {
                $files[] = BASE_PATH . '/' . $s['path'];
            }
        }
        return $files;
    }

    public static function delete(int $id): bool
    {
        $media = App::db()->fetch('SELECT * FROM media WHERE id = :id', ['id' => $id]);
        if (!$media) {
            return false;
        }
        foreach (self::files($media) as $f) {
            if (self::insideUploads($f) && is_file($f)) {
                @unlink($f);
            }
        }
        App::db()->delete('media', 'id = :id', ['id' => $id]);
        return true;
    }

    /** Renames the physical file (and thumbnails) and updates references in content. */
    public static function rename(int $id, string $newBase): array
    {
        $db = App::db();
        $media = $db->fetch('SELECT * FROM media WHERE id = :id', ['id' => $id]);
        if (!$media) {
            throw new \RuntimeException(__('Media not found.'));
        }
        $newBase = slugify($newBase, 80);
        if ($newBase === '') {
            throw new \RuntimeException(__('Please enter a valid file name.'));
        }
        $ext = strtolower(pathinfo($media['file_name'], PATHINFO_EXTENSION));
        $dirRel = dirname($media['file_path']);
        $dirAbs = BASE_PATH . '/' . $dirRel;
        if ($newBase . '.' . $ext === $media['file_name']) {
            return $media;
        }
        $newName = self::uniqueName($dirAbs, $newBase, $ext);
        $newBase = pathinfo($newName, PATHINFO_FILENAME);
        $oldBase = pathinfo($media['file_name'], PATHINFO_FILENAME);

        $replacements = [$media['file_path'] => $dirRel . '/' . $newName];
        if (!@rename($dirAbs . '/' . $media['file_name'], $dirAbs . '/' . $newName)) {
            throw new \RuntimeException(__('Could not rename the file on disk.'));
        }
        $sizes = media_sizes($media);
        foreach ($sizes as $label => $s) {
            $oldThumb = basename($s['path']);
            $newThumb = $newBase . substr($oldThumb, strlen($oldBase));
            if (@rename($dirAbs . '/' . $oldThumb, $dirAbs . '/' . $newThumb)) {
                $replacements[$s['path']] = $dirRel . '/' . $newThumb;
                $sizes[$label]['path'] = $dirRel . '/' . $newThumb;
            }
        }
        $db->update('media', [
            'file_name' => $newName,
            'file_path' => $dirRel . '/' . $newName,
            'sizes' => $sizes ? json_encode($sizes, JSON_UNESCAPED_SLASHES) : null,
        ], 'id = :id', ['id' => $id]);

        // Update references in posts, pages, settings and profile images.
        foreach ($replacements as $old => $new) {
            foreach (['posts' => 'content', 'pages' => 'content'] as $table => $col) {
                $db->query("UPDATE `$table` SET `$col` = REPLACE(`$col`, :o, :n) WHERE `$col` LIKE :l", ['o' => $old, 'n' => $new, 'l' => '%' . $old . '%']);
            }
            $db->query("UPDATE settings SET value = :n WHERE value = :o", ['o' => $old, 'n' => $new]);
            $db->query("UPDATE administrators SET avatar = :n WHERE avatar = :o", ['o' => $old, 'n' => $new]);
            $db->query("UPDATE administrators SET cover = :n WHERE cover = :o", ['o' => $old, 'n' => $new]);
        }
        return $db->fetch('SELECT * FROM media WHERE id = :id', ['id' => $id]);
    }

    public static function insideUploads(string $path): bool
    {
        $real = realpath(dirname($path));
        $uploads = realpath(UPLOAD_PATH);
        return $real !== false && $uploads !== false && str_starts_with($real . '/', $uploads . '/');
    }

    public static function find(?int $id): ?array
    {
        if (!$id) {
            return null;
        }
        return App::db()->fetch('SELECT * FROM media WHERE id = :id', ['id' => $id]);
    }

    /** Public JSON representation for the admin media picker. */
    public static function toArray(array $m): array
    {
        return [
            'id' => (int) $m['id'],
            'url' => media_url($m['file_path']),
            'thumb' => $m['media_type'] === 'image' ? media_src($m, 'thumb') : media_url($m['file_path']),
            'large' => $m['media_type'] === 'image' ? media_src($m, 'large') : media_url($m['file_path']),
            'path' => $m['file_path'],
            'type' => $m['media_type'],
            'mime' => $m['mime_type'],
            'name' => $m['file_name'],
            'original' => $m['original_name'],
            'title' => (string) $m['title'],
            'alt' => (string) $m['alt_text'],
            'caption' => (string) $m['caption'],
            'size' => human_bytes((int) $m['file_size']),
            'width' => $m['width'] ? (int) $m['width'] : null,
            'height' => $m['height'] ? (int) $m['height'] : null,
            'date' => format_date($m['created_at'], 'd M Y, H:i'),
            'srcset' => media_srcset($m),
        ];
    }
}
