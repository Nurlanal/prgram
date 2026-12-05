<?php
declare(strict_types=1);

namespace App\Core;

final class View
{
    private static array $shared = [];

    public static function share(string $key, mixed $value): void
    {
        self::$shared[$key] = $value;
    }

    public static function fetch(string $template, array $data = []): string
    {
        $file = VIEW_PATH . '/' . $template . '.php';
        if (!is_file($file)) {
            throw new \RuntimeException("View not found: $template");
        }
        extract(array_merge(self::$shared, $data), EXTR_SKIP);
        ob_start();
        try {
            require $file;
        } catch (\Throwable $e) {
            ob_end_clean();
            throw $e;
        }
        return (string) ob_get_clean();
    }

    /** Render a template wrapped in a layout (null = no layout). */
    public static function render(string $template, array $data = [], ?string $layout = 'front/layout'): void
    {
        $content = self::fetch($template, $data);
        if ($layout === null) {
            echo $content;
            return;
        }
        echo self::fetch($layout, array_merge($data, ['content' => $content]));
    }
}
