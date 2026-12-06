<?php
declare(strict_types=1);

namespace App\Core;

/**
 * Database (and optional media) backup & restore without shell access (works on shared hosting).
 */
final class Backup
{
    public const TABLES = ['administrators', 'media', 'categories', 'tags', 'posts', 'post_tags', 'stories', 'pages', 'comments', 'likes', 'post_views', 'settings', 'menus', 'password_resets', 'login_attempts', 'activity_log'];

    public static function dir(): string
    {
        $d = STORAGE_PATH . '/backups';
        if (!is_dir($d)) {
            mkdir($d, 0750, true);
        }
        return $d;
    }

    public static function list(): array
    {
        $files = [];
        foreach (glob(self::dir() . '/*.{sql,zip}', GLOB_BRACE) ?: [] as $f) {
            $files[] = ['name' => basename($f), 'size' => filesize($f), 'time' => filemtime($f), 'type' => pathinfo($f, PATHINFO_EXTENSION)];
        }
        usort($files, static fn($a, $b) => $b['time'] <=> $a['time']);
        return $files;
    }

    public static function path(string $name): ?string
    {
        if (!preg_match('/^[A-Za-z0-9_.\-]+\.(sql|zip)$/', $name)) {
            return null;
        }
        $p = self::dir() . '/' . $name;
        return is_file($p) ? $p : null;
    }

    private static function quote(mixed $v): string
    {
        if ($v === null) {
            return 'NULL';
        }
        if (is_int($v) || is_float($v)) {
            return (string) $v;
        }
        $s = strtr((string) $v, ["\\" => "\\\\", "\0" => "\\0", "\n" => "\\n", "\r" => "\\r", "'" => "\\'", '"' => '\\"', "\x1a" => "\\Z"]);
        return "'" . $s . "'";
    }

    /** Writes the SQL dump to $file. */
    public static function dumpSql(string $file): void
    {
        $pdo = App::db()->pdo();
        $fh = fopen($file, 'wb');
        if (!$fh) {
            throw new \RuntimeException(__('Cannot write backup file.'));
        }
        fwrite($fh, "-- nurlan.az database backup\n-- Created: " . date('c') . "\n-- Version: " . APP_VERSION . "\n");
        fwrite($fh, "SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS=0;\n");
        foreach (self::TABLES as $table) {
            $create = $pdo->query("SHOW CREATE TABLE `$table`")->fetch(\PDO::FETCH_NUM)[1] ?? null;
            if (!$create) {
                continue;
            }
            fwrite($fh, "DROP TABLE IF EXISTS `$table`;\n");
            fwrite($fh, preg_replace('/\s*\R\s*/', ' ', $create) . ";\n");
            $stmt = $pdo->query("SELECT * FROM `$table`");
            $batch = [];
            $cols = null;
            while ($row = $stmt->fetch(\PDO::FETCH_ASSOC)) {
                $cols ??= '(`' . implode('`,`', array_keys($row)) . '`)';
                $batch[] = '(' . implode(',', array_map([self::class, 'quote'], array_values($row))) . ')';
                if (count($batch) >= 100) {
                    fwrite($fh, "INSERT INTO `$table` $cols VALUES " . implode(',', $batch) . ";\n");
                    $batch = [];
                }
            }
            if ($batch) {
                fwrite($fh, "INSERT INTO `$table` $cols VALUES " . implode(',', $batch) . ";\n");
            }
        }
        fwrite($fh, "SET FOREIGN_KEY_CHECKS=1;\n-- end of backup\n");
        fclose($fh);
    }

    public static function create(bool $withMedia): string
    {
        @set_time_limit(300);
        $base = 'backup-' . date('Ymd-His') . '-' . bin2hex(random_bytes(4));
        $sql = self::dir() . '/' . $base . '.sql';
        self::dumpSql($sql);
        if (!$withMedia) {
            return basename($sql);
        }
        if (!class_exists('ZipArchive')) {
            throw new \RuntimeException(__('ZIP extension is not available; created database-only backup.'));
        }
        $zipPath = self::dir() . '/' . $base . '.zip';
        $zip = new \ZipArchive();
        if ($zip->open($zipPath, \ZipArchive::CREATE | \ZipArchive::OVERWRITE) !== true) {
            throw new \RuntimeException(__('Cannot create ZIP archive.'));
        }
        $zip->addFile($sql, 'database.sql');
        $it = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator(UPLOAD_PATH, \FilesystemIterator::SKIP_DOTS));
        foreach ($it as $f) {
            if ($f->isFile() && preg_match('/\.(jpe?g|png|webp|gif|mp4|webm)$/i', $f->getFilename())) {
                $rel = 'uploads/' . ltrim(str_replace('\\', '/', substr($f->getPathname(), strlen(UPLOAD_PATH))), '/');
                $zip->addFile($f->getPathname(), $rel);
            }
        }
        $zip->close();
        @unlink($sql);
        return basename($zipPath);
    }

    /** Restores from a .sql or .zip file. Returns number of statements executed. */
    public static function restore(string $file): int
    {
        @set_time_limit(600);
        $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
        $sqlFile = $file;
        $tmp = null;
        if ($ext === 'zip') {
            if (!class_exists('ZipArchive')) {
                throw new \RuntimeException(__('ZIP extension is not available.'));
            }
            $zip = new \ZipArchive();
            if ($zip->open($file) !== true) {
                throw new \RuntimeException(__('Cannot open ZIP archive.'));
            }
            $sql = $zip->getFromName('database.sql');
            if ($sql === false) {
                $zip->close();
                throw new \RuntimeException('database.sql not found in archive.');
            }
            $tmp = tempnam(STORAGE_PATH . '/cache', 'rst');
            file_put_contents($tmp, $sql);
            $sqlFile = $tmp;
            // Extract media safely: only allowed extensions, only below uploads/.
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $name = (string) $zip->getNameIndex($i);
                if (!preg_match('#^uploads/(\d{4}/\d{2}/)?[A-Za-z0-9_.\-]+\.(jpe?g|png|webp|gif|mp4|webm)$#i', $name)) {
                    continue;
                }
                $target = BASE_PATH . '/' . $name;
                if (!is_dir(dirname($target))) {
                    mkdir(dirname($target), 0755, true);
                }
                $stream = $zip->getStream($name);
                if ($stream) {
                    file_put_contents($target, $stream);
                    fclose($stream);
                }
            }
            $zip->close();
        }
        try {
            return self::runSql($sqlFile);
        } finally {
            if ($tmp) {
                @unlink($tmp);
            }
        }
    }

    private static function runSql(string $file): int
    {
        $fh = fopen($file, 'rb');
        if (!$fh) {
            throw new \RuntimeException(__('Cannot read backup file.'));
        }
        $first = (string) fgets($fh);
        if (!str_starts_with($first, '-- nurlan.az database backup')) {
            fclose($fh);
            throw new \RuntimeException(__('This file is not a nurlan.az backup.'));
        }
        $tables = implode('|', self::TABLES);
        $allowed = "/^(SET (NAMES utf8mb4|FOREIGN_KEY_CHECKS=[01]);|DROP TABLE IF EXISTS `($tables)`;|CREATE TABLE `($tables)` |INSERT INTO `($tables)` )/";
        // Validate every statement before touching the database.
        $count = 0;
        while (($line = fgets($fh)) !== false) {
            $line = rtrim($line, "\r\n");
            if ($line === '' || str_starts_with($line, '--')) {
                continue;
            }
            if (!preg_match($allowed, $line) || !str_ends_with($line, ';')) {
                fclose($fh);
                throw new \RuntimeException(__('Backup contains an unexpected statement; restore aborted (line :n).', ['n' => $count + 1]));
            }
            $count++;
        }
        rewind($fh);
        $pdo = App::db()->pdo();
        $n = 0;
        while (($line = fgets($fh)) !== false) {
            $line = rtrim($line, "\r\n");
            if ($line === '' || str_starts_with($line, '--')) {
                continue;
            }
            $pdo->exec($line);
            $n++;
        }
        fclose($fh);
        $pdo->exec('SET FOREIGN_KEY_CHECKS=1');
        return $n;
    }
}
