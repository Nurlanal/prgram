<?php
/**
 * Build minified assets into assets/dist/.
 *
 *   php tools/minify.php
 *
 * It also regenerates app/lang/js-keys.php, the list of strings the scripts
 * translate with T().
 *
 * The minifier is deliberately conservative: it strips comments and redundant
 * whitespace, keeps line breaks in JavaScript (safe with automatic semicolon
 * insertion) and never rewrites identifiers. asset() serves the .min file
 * automatically when it is at least as new as its source.
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('CLI only');
}

$root = dirname(__DIR__);
$dist = $root . '/assets/dist';
if (!is_dir($dist) && !mkdir($dist, 0755, true)) {
    fwrite(STDERR, "Cannot create $dist\n");
    exit(1);
}

function minify_css(string $css): string
{
    $out = '';
    $len = strlen($css);
    for ($i = 0; $i < $len; $i++) {
        $c = $css[$i];
        if ($c === '"' || $c === "'") {
            $j = $i + 1;
            while ($j < $len && $css[$j] !== $c) {
                $j += $css[$j] === '\\' ? 2 : 1;
            }
            $out .= substr($css, $i, $j - $i + 1);
            $i = $j;
            continue;
        }
        if ($c === '/' && ($css[$i + 1] ?? '') === '*') {
            $end = strpos($css, '*/', $i + 2);
            $i = $end === false ? $len : $end + 1;
            continue;
        }
        $out .= $c;
    }
    // Collapse whitespace outside strings (strings contain no raw newlines in our CSS).
    $parts = preg_split('/("(?:[^"\\\\]|\\\\.)*"|\'(?:[^\'\\\\]|\\\\.)*\')/', $out, -1, PREG_SPLIT_DELIM_CAPTURE);
    foreach ($parts as $k => $p) {
        if ($k % 2 === 1) {
            continue;
        }
        $p = preg_replace('/\s+/', ' ', $p);
        $p = preg_replace('/\s*([{};,>~])\s*/', '$1', $p);
        $p = preg_replace('/:\s+/', ':', $p);
        $p = str_replace(';}', '}', $p);
        $parts[$k] = $p;
    }
    return trim(implode('', $parts));
}

function minify_js(string $js): string
{
    $out = '';
    $len = strlen($js);
    $last = '';   // last significant (non-space) character emitted
    for ($i = 0; $i < $len; $i++) {
        $c = $js[$i];
        $n = $js[$i + 1] ?? '';
        if ($c === '"' || $c === "'" || $c === '`') {
            $j = $i + 1;
            while ($j < $len && $js[$j] !== $c) {
                $j += $js[$j] === '\\' ? 2 : 1;
            }
            $out .= substr($js, $i, $j - $i + 1);
            $i = $j;
            $last = $c;
            continue;
        }
        if ($c === '/' && $n === '*') {
            $end = strpos($js, '*/', $i + 2);
            $i = $end === false ? $len : $end + 1;
            continue;
        }
        if ($c === '/' && $n === '/') {
            $end = strpos($js, "\n", $i);
            $i = ($end === false ? $len : $end) - 1;
            continue;
        }
        $afterKeyword = preg_match('/(?:^|[^\w$.])(?:return|typeof|case|do|else|in|of|void|yield|delete|throw|new)\s*$/', substr($out, -12)) === 1;
        if ($c === '/' && ($last === '' || $afterKeyword || strpos('(,=:[!&|?{};+-*%<>~^', $last) !== false)) {
            // Regular expression literal.
            $j = $i + 1;
            $class = false;
            while ($j < $len) {
                $ch = $js[$j];
                if ($ch === '\\') { $j += 2; continue; }
                if ($ch === '[') { $class = true; }
                elseif ($ch === ']') { $class = false; }
                elseif ($ch === '/' && !$class) { break; }
                elseif ($ch === "\n") { break; }
                $j++;
            }
            $out .= substr($js, $i, $j - $i + 1);
            $i = $j;
            $last = '/';
            continue;
        }
        $out .= $c;
        if (!ctype_space($c)) {
            $last = $c;
        }
    }
    $lines = [];
    foreach (explode("\n", $out) as $line) {
        $line = trim(preg_replace('/[ \t]+/', ' ', $line));
        if ($line !== '') {
            $lines[] = $line;
        }
    }
    return implode("\n", $lines) . "\n";
}

$total = [0, 0];
foreach (['css' => 'minify_css', 'js' => 'minify_js'] as $type => $fn) {
    foreach (glob("$root/assets/$type/*.$type") ?: [] as $file) {
        $src = (string) file_get_contents($file);
        $min = $fn($src);
        $target = "$dist/" . basename($file, ".$type") . ".min.$type";
        file_put_contents($target, $min);
        $total[0] += strlen($src);
        $total[1] += strlen($min);
        printf("%-28s %7s -> %7s\n", basename($file), number_format(strlen($src)), number_format(strlen($min)));
    }
}
printf("Total %s -> %s bytes (%.0f%%)\n", number_format($total[0]), number_format($total[1]), $total[0] ? 100 * $total[1] / $total[0] : 0);

// Collect the T('…') strings used by the scripts so the layouts can send their translations.
$keys = [];
foreach (glob("$root/assets/js/*.js") ?: [] as $file) {
    preg_match_all("/\\bT\\('((?:[^'\\\\]|\\\\.)*)'/", (string) file_get_contents($file), $m);
    foreach ($m[1] as $k) {
        $keys[stripcslashes($k)] = true;
    }
}
$keys = array_keys($keys);
sort($keys);
file_put_contents("$root/app/lang/js-keys.php", "<?php\n// Generated by tools/minify.php — strings translated for JavaScript (T()).\nreturn " . var_export($keys, true) . ";\n");
printf("JS translation keys: %d -> app/lang/js-keys.php\n", count($keys));
