<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\View;

abstract class Controller
{
    protected function render(string $template, array $data = [], ?string $layout = 'front/layout'): void
    {
        View::render($template, $data, $layout);
    }

    protected function page(): int
    {
        $p = (int) ($_GET['page'] ?? 1);
        return max(1, min($p, 100000));
    }

    protected function perPage(): int
    {
        return max(1, min(50, (int) setting('posts_per_page', '10')));
    }
}
