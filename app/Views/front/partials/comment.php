<div class="comment-avatar" style="background:<?= e($c['is_admin'] ? 'var(--primary)' : App\Models\Comment::avatarColor($c['author_name'])) ?>"><?= e(mb_strtoupper(mb_substr($c['author_name'], 0, 1))) ?></div>
<div class="comment-body">
  <div class="comment-meta"><strong><?= e($c['author_name']) ?></strong><?php if ($c['is_admin']): ?><span class="verified"><?= icon('verified') ?></span><span class="badge-author"><?= __('Author') ?></span><?php endif; ?> <time datetime="<?= e(date('c', strtotime($c['created_at']))) ?>"><?= e(time_ago($c['created_at'])) ?></time></div>
  <p><?= nl2br(e($c['content'])) ?></p>
  <?php if (empty($c['parent_id'])): ?><button type="button" class="link-btn" data-reply="<?= (int) $c['id'] ?>" data-reply-name="<?= e($c['author_name']) ?>"><?= __('Reply') ?></button><?php endif; ?>
</div>
