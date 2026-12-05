<?php
declare(strict_types=1);

namespace App\Controllers\Front;

use App\Controllers\Controller;
use App\Models\Post;

final class SeoController extends Controller
{
    public function sitemap(): void
    {
        $db = db();
        $urls = [];
        $latest = $db->value("SELECT MAX(updated_at) FROM posts p WHERE " . Post::publicCondition(), ['now' => now()]);
        $urls[] = [abs_url('/'), $latest, 'daily', '1.0'];
        $urls[] = [abs_url('/explore'), $latest, 'daily', '0.6'];
        $urls[] = [abs_url('/profile'), $latest, 'weekly', '0.6'];

        $posts = $db->fetchAll("SELECT p.slug, p.updated_at, p.published_at, p.title, fm.file_path AS img FROM posts p LEFT JOIN media fm ON fm.id = p.featured_media_id WHERE " . Post::publicCondition() . " ORDER BY p.published_at DESC LIMIT 45000", ['now' => now()]);
        foreach ($posts as $p) {
            $urls[] = [abs_url('/post/' . $p['slug']), max($p['updated_at'], $p['published_at']), 'monthly', '0.8', $p['img'] ? [abs_url($p['img']), $p['title']] : null];
        }
        if (setting('seo_sitemap_pages') === '1') {
            foreach ($db->fetchAll("SELECT slug, updated_at FROM pages WHERE status = 'published'") as $pg) {
                $urls[] = [abs_url('/' . $pg['slug']), $pg['updated_at'], 'monthly', '0.5'];
            }
        }
        if (setting('seo_sitemap_categories') === '1') {
            foreach ($db->fetchAll("SELECT c.slug, MAX(p.updated_at) AS lm FROM categories c INNER JOIN posts p ON p.category_id = c.id AND " . Post::publicCondition() . " GROUP BY c.id", ['now' => now()]) as $c) {
                $urls[] = [abs_url('/category/' . $c['slug']), $c['lm'], 'weekly', '0.5'];
            }
        }
        if (setting('seo_sitemap_tags') === '1') {
            foreach ($db->fetchAll("SELECT t.slug, MAX(p.updated_at) AS lm FROM tags t INNER JOIN post_tags pt ON pt.tag_id = t.id INNER JOIN posts p ON p.id = pt.post_id AND " . Post::publicCondition() . " GROUP BY t.id", ['now' => now()]) as $t) {
                $urls[] = [abs_url('/tag/' . $t['slug']), $t['lm'], 'weekly', '0.3'];
            }
        }

        header('Content-Type: application/xml; charset=utf-8');
        header('X-Robots-Tag: noindex');
        $x = fn($s) => htmlspecialchars((string) $s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
        echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' . "\n";
        foreach ($urls as $u) {
            echo '  <url><loc>' . $x($u[0]) . '</loc>';
            if ($u[1]) {
                echo '<lastmod>' . date('c', strtotime((string) $u[1])) . '</lastmod>';
            }
            echo '<changefreq>' . $u[2] . '</changefreq><priority>' . $u[3] . '</priority>';
            if (!empty($u[4])) {
                echo '<image:image><image:loc>' . $x($u[4][0]) . '</image:loc><image:title>' . $x($u[4][1]) . '</image:title></image:image>';
            }
            echo "</url>\n";
        }
        echo '</urlset>';
    }

    public function robots(): void
    {
        header('Content-Type: text/plain; charset=utf-8');
        if (setting('seo_noindex') === '1') {
            echo "User-agent: *\nDisallow: /\n";
            return;
        }
        $base = \App\Core\Request::basePath();
        echo "User-agent: *\n";
        echo "Disallow: {$base}/admin\n";
        echo "Disallow: {$base}/api/\n";
        echo "Disallow: {$base}/search\n";
        echo "Disallow: {$base}/likes\n";
        echo "Allow: {$base}/uploads/\n";
        $extra = trim((string) setting('seo_robots_extra'));
        if ($extra !== '') {
            echo "\n" . preg_replace('/[^\P{C}\n]+/u', '', $extra) . "\n";
        }
        echo "\nSitemap: " . abs_url('/sitemap.xml') . "\n";
    }

    public function feed(): void
    {
        $posts = Post::list([], 1, 20);
        header('Content-Type: application/rss+xml; charset=utf-8');
        $x = fn($s) => htmlspecialchars((string) $s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
        echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        echo '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>';
        echo '<title>' . $x(setting('site_name')) . '</title><link>' . $x(abs_url('/')) . '</link>';
        echo '<description>' . $x(setting('site_description')) . '</description>';
        echo '<language>' . $x(setting('site_language', 'az')) . '</language>';
        echo '<atom:link href="' . $x(abs_url('/feed')) . '" rel="self" type="application/rss+xml"/>';
        foreach ($posts as $p) {
            echo '<item><title>' . $x($p['title']) . '</title><link>' . $x(abs_url('/post/' . $p['slug'])) . '</link>';
            echo '<guid isPermaLink="true">' . $x(abs_url('/post/' . $p['slug'])) . '</guid>';
            echo '<pubDate>' . date(DATE_RSS, strtotime((string) $p['published_at'])) . '</pubDate>';
            if ($p['category_name']) {
                echo '<category>' . $x($p['category_name']) . '</category>';
            }
            echo '<description>' . $x($p['summary']) . '</description></item>';
        }
        echo '</channel></rss>';
    }
}
