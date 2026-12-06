<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Auth;
use App\Core\MediaService;
use App\Core\Request;
use App\Core\Response;
use App\Models\Story;

final class StoriesController extends AdminController
{
    public function index(): void
    {
        $rows = db()->fetchAll('SELECT s.*, m.file_path, m.media_type, m.sizes FROM stories s LEFT JOIN media m ON m.id = s.media_id ORDER BY s.sort_order ASC, s.created_at DESC');
        foreach ($rows as &$r) {
            $r['state'] = Story::status($r);
        }
        $this->view('stories/index', ['rows' => $rows], 'Stories', 'stories');
    }

    public function form(?string $id = null): void
    {
        $story = $id ? db()->fetch('SELECT * FROM stories WHERE id = :id', ['id' => (int) $id]) : null;
        if ($id && !$story) {
            Response::redirect('/admin/stories');
        }
        $story ??= ['id' => null, 'title' => '', 'media_id' => null, 'link_url' => '', 'link_label' => '', 'duration_seconds' => 6, 'expires_at' => date('Y-m-d H:i:s', time() + 86400), 'is_active' => 1, 'sort_order' => 0, 'views_count' => 0];
        $this->view('stories/form', ['story' => $story, 'media' => MediaService::find($story['media_id'] ? (int) $story['media_id'] : null)], $story['id'] ? 'Edit story' : 'Add story', 'stories');
    }

    public function save(): void
    {
        $id = Request::int('id') ?: null;
        $title = Request::str('title', '', 120);
        $mediaId = $this->mediaId('media_id');
        // Direct upload from the form is also supported.
        if (!$mediaId && !empty($_FILES['upload']['name'])) {
            try {
                $mediaId = (int) MediaService::upload($_FILES['upload'])['id'];
            } catch (\RuntimeException $e) {
                flash('error', $e->getMessage());
                Response::back('/admin/stories');
            }
        }
        $errors = [];
        if ($title === '') {
            $errors[] = __('Story title is required.');
        }
        if (!$mediaId) {
            $errors[] = __('Please select or upload a photo or short video.');
        }
        $link = Request::str('link_url', '', 500);
        if ($link !== '' && safe_url($link) === '') {
            $errors[] = __('Story link must start with http://, https:// or /.');
        }
        $expiryMode = Request::str('expiry', 'custom');
        $expires = match ($expiryMode) {
            'never' => null,
            '24h' => date('Y-m-d H:i:s', time() + 86400),
            '48h' => date('Y-m-d H:i:s', time() + 172800),
            '7d' => date('Y-m-d H:i:s', time() + 604800),
            default => $this->datetime('expires_at'),
        };
        if ($errors) {
            flash('error', implode(' ', $errors));
            Response::redirect($id ? "/admin/stories/$id/edit" : '/admin/stories/new');
        }
        $data = [
            'title' => $title,
            'media_id' => $mediaId,
            'link_url' => $link !== '' ? safe_url($link) : null,
            'link_label' => Request::str('link_label', '', 60) ?: null,
            'duration_seconds' => max(3, min(60, Request::int('duration_seconds', 6))),
            'expires_at' => $expires,
            'is_active' => Request::bool('is_active') ? 1 : 0,
            'sort_order' => Request::int('sort_order'),
        ];
        if ($id) {
            db()->update('stories', $data, 'id = :id', ['id' => $id]);
            flash('success', __('Story updated.'));
        } else {
            $id = db()->insert('stories', $data + ['created_by' => Auth::id(), 'created_at' => now()]);
            flash('success', __('Story published.'));
        }
        log_activity('story', "Saved story “{$title}”", 'story', $id);
        Response::redirect('/admin/stories');
    }

    public function toggle(string $id): void
    {
        db()->query('UPDATE stories SET is_active = 1 - is_active WHERE id = :id', ['id' => (int) $id]);
        flash('success', __('Story visibility changed.'));
        Response::redirect('/admin/stories');
    }

    public function delete(string $id): void
    {
        $s = db()->fetch('SELECT title FROM stories WHERE id = :id', ['id' => (int) $id]);
        if ($s) {
            db()->delete('stories', 'id = :id', ['id' => (int) $id]);
            log_activity('delete', "Deleted story “{$s['title']}”", 'story', (int) $id);
            flash('success', __('Story deleted. Its media file remains in the library.'));
        }
        Response::redirect('/admin/stories');
    }

    public function purgeExpired(): void
    {
        $n = db()->query('DELETE FROM stories WHERE expires_at IS NOT NULL AND expires_at <= :n', ['n' => now()])->rowCount();
        log_activity('delete', "Removed $n expired stories");
        flash('success', __(':n expired stories removed.', ['n' => $n]));
        Response::redirect('/admin/stories');
    }
}
