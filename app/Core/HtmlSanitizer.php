<?php
declare(strict_types=1);

namespace App\Core;

use DOMDocument;
use DOMElement;
use DOMNode;

/**
 * Whitelist-based HTML sanitizer for rich editor content.
 * Removes scripts, event handlers, dangerous URLs and unknown tags.
 */
final class HtmlSanitizer
{
    private const TAGS = [
        'p' => ['class', 'style'], 'br' => [], 'hr' => [],
        'h2' => ['id', 'class', 'style'], 'h3' => ['id', 'class', 'style'], 'h4' => ['id', 'class', 'style'],
        'h5' => ['id', 'class', 'style'], 'h6' => ['id', 'class', 'style'],
        'strong' => [], 'b' => [], 'em' => [], 'i' => [], 'u' => [], 's' => [], 'strike' => [], 'del' => [],
        'mark' => [], 'small' => [], 'sub' => [], 'sup' => [], 'code' => [], 'pre' => ['class'], 'kbd' => [],
        'span' => ['class', 'style'], 'div' => ['class', 'style'],
        'a' => ['href', 'title', 'target', 'rel', 'class'],
        'ul' => ['class'], 'ol' => ['class', 'start'], 'li' => [],
        'blockquote' => ['class', 'cite'], 'cite' => [], 'q' => [],
        'table' => ['class'], 'thead' => [], 'tbody' => [], 'tfoot' => [], 'tr' => [],
        'th' => ['colspan', 'rowspan', 'scope', 'style'], 'td' => ['colspan', 'rowspan', 'style'], 'caption' => [],
        'img' => ['src', 'alt', 'title', 'width', 'height', 'class', 'loading', 'srcset', 'sizes'],
        'figure' => ['class'], 'figcaption' => [],
        'video' => ['src', 'poster', 'controls', 'muted', 'loop', 'playsinline', 'preload', 'class', 'width', 'height'],
        'source' => ['src', 'type'],
        'iframe' => ['src', 'width', 'height', 'allow', 'allowfullscreen', 'title', 'loading', 'class'],
    ];

    /** Tags whose content is dropped entirely. */
    private const DROP = ['script', 'style', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'link', 'meta', 'base', 'svg', 'math', 'noscript', 'template', 'frame', 'frameset', 'applet', 'title', 'head'];

    private const IFRAME_HOSTS = ['www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com', 'www.google.com', 'maps.google.com', 'open.spotify.com', 'w.soundcloud.com'];

    public static function clean(?string $html): string
    {
        $html = trim((string) $html);
        if ($html === '') {
            return '';
        }
        $doc = new DOMDocument('1.0', 'UTF-8');
        $prev = libxml_use_internal_errors(true);
        $doc->loadHTML('<?xml encoding="UTF-8"><!DOCTYPE html><html><body><div id="__root">' . $html . '</div></body></html>', LIBXML_NONET | LIBXML_HTML_NODEFDTD);
        libxml_clear_errors();
        libxml_use_internal_errors($prev);

        $root = $doc->getElementById('__root');
        if (!$root) {
            return '';
        }
        self::walk($root);

        $out = '';
        foreach ($root->childNodes as $child) {
            $out .= $doc->saveHTML($child);
        }
        return trim($out);
    }

    private static function walk(DOMNode $node): void
    {
        $children = [];
        foreach ($node->childNodes as $c) {
            $children[] = $c;
        }
        foreach ($children as $child) {
            if ($child->nodeType === XML_COMMENT_NODE || $child->nodeType === XML_PI_NODE || $child->nodeType === XML_CDATA_SECTION_NODE) {
                $node->removeChild($child);
                continue;
            }
            if (!$child instanceof DOMElement) {
                continue;
            }
            $tag = strtolower($child->tagName);
            if ($tag === 'h1') {
                $child = self::rename($child, 'h2');
                $tag = 'h2';
            }
            if (in_array($tag, self::DROP, true)) {
                $node->removeChild($child);
                continue;
            }
            if (!isset(self::TAGS[$tag])) {
                // Unwrap unknown element, keep its (sanitized) children.
                self::walk($child);
                while ($child->firstChild) {
                    $node->insertBefore($child->firstChild, $child);
                }
                $node->removeChild($child);
                continue;
            }
            self::cleanAttributes($child, $tag);
            if ($tag === 'iframe' && !$child->hasAttribute('src')) {
                $node->removeChild($child);
                continue;
            }
            self::walk($child);
        }
    }

    private static function rename(DOMElement $el, string $newTag): DOMElement
    {
        $new = $el->ownerDocument->createElement($newTag);
        while ($el->firstChild) {
            $new->appendChild($el->firstChild);
        }
        $el->parentNode->replaceChild($new, $el);
        return $new;
    }

    private static function cleanAttributes(DOMElement $el, string $tag): void
    {
        $allowed = self::TAGS[$tag];
        $remove = [];
        foreach ($el->attributes as $attr) {
            $name = strtolower($attr->name);
            if (!in_array($name, $allowed, true)) {
                $remove[] = $attr->name;
                continue;
            }
            $value = trim($attr->value);
            switch ($name) {
                case 'href':
                case 'src':
                case 'poster':
                case 'cite':
                    $safe = self::safeUrl($value, $name === 'href');
                    if ($safe === null) {
                        $remove[] = $attr->name;
                    } elseif ($safe !== $value) {
                        $el->setAttribute($attr->name, $safe);
                    }
                    break;
                case 'srcset':
                    if (preg_match('/javascript:|data:|vbscript:/i', $value)) {
                        $remove[] = $attr->name;
                    }
                    break;
                case 'style':
                    $style = self::cleanStyle($value);
                    if ($style === '') {
                        $remove[] = $attr->name;
                    } else {
                        $el->setAttribute('style', $style);
                    }
                    break;
                case 'class':
                    $cls = preg_replace('/[^A-Za-z0-9_\- ]/', '', $value) ?? '';
                    $cls = trim(preg_replace('/\s+/', ' ', $cls) ?? '');
                    if ($cls === '') {
                        $remove[] = $attr->name;
                    } else {
                        $el->setAttribute('class', mb_substr($cls, 0, 120));
                    }
                    break;
                case 'target':
                    if (!in_array($value, ['_blank', '_self'], true)) {
                        $remove[] = $attr->name;
                    }
                    break;
                case 'width':
                case 'height':
                case 'colspan':
                case 'rowspan':
                case 'start':
                    if (!preg_match('/^\d{1,4}%?$/', $value)) {
                        $remove[] = $attr->name;
                    }
                    break;
                case 'id':
                    if (!preg_match('/^[A-Za-z][A-Za-z0-9_\-]{0,80}$/', $value)) {
                        $remove[] = $attr->name;
                    }
                    break;
            }
        }
        foreach ($remove as $r) {
            $el->removeAttribute($r);
        }
        if ($tag === 'a' && $el->getAttribute('target') === '_blank') {
            $el->setAttribute('rel', 'noopener noreferrer');
        }
        if ($tag === 'iframe') {
            $host = strtolower((string) parse_url($el->getAttribute('src'), PHP_URL_HOST));
            if (!in_array($host, self::IFRAME_HOSTS, true) || !str_starts_with($el->getAttribute('src'), 'https://')) {
                $el->removeAttribute('src');
            } else {
                $el->setAttribute('loading', 'lazy');
                $el->setAttribute('allowfullscreen', '');
                $el->setAttribute('allow', 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen');
            }
        }
        if ($tag === 'img' && !$el->hasAttribute('loading')) {
            $el->setAttribute('loading', 'lazy');
        }
        if ($tag === 'img' && !$el->hasAttribute('alt')) {
            $el->setAttribute('alt', '');
        }
    }

    private static function safeUrl(string $url, bool $isHref): ?string
    {
        $decoded = html_entity_decode($url, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $compact = strtolower(preg_replace('/[\x00-\x20]+/', '', $decoded) ?? '');
        if ($compact === '') {
            return null;
        }
        if (preg_match('/^(https?:|\/|#|\.\/|\?)/', $compact)) {
            return $decoded;
        }
        if ($isHref && preg_match('/^(mailto:|tel:)/', $compact)) {
            return $decoded;
        }
        if (!preg_match('/^[a-z][a-z0-9+.\-]*:/', $compact)) {
            return $decoded; // relative path like "uploads/..."
        }
        return null;
    }

    private static function cleanStyle(string $style): string
    {
        $out = [];
        foreach (explode(';', $style) as $decl) {
            if (!str_contains($decl, ':')) {
                continue;
            }
            [$prop, $val] = array_map('trim', explode(':', $decl, 2));
            $prop = strtolower($prop);
            $val = strtolower($val);
            if ($prop === 'text-align' && in_array($val, ['left', 'right', 'center', 'justify', 'start', 'end'], true)) {
                $out[] = "text-align: $val";
            }
        }
        return implode('; ', $out);
    }
}
