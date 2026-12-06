<?php
$url = abs_url('/post/' . $post['slug']);
$owner = owner();
?>
<?php if ($isPreview): ?>
  <div class="preview-bar"><?= __('Preview — this post is :status and not visible to visitors.', ['status' => '<strong>' . e(__((string) ($post['status'] ?? 'draft'))) . '</strong>']) ?><?php if (!empty($post['id'])): ?> <a href="<?= e(url('/admin/posts/' . (int) $post['id'] . '/edit')) ?>"><?= __('Edit') ?></a><?php endif; ?></div>
<?php endif; ?>
<article class="article" itemscope itemtype="https://schema.org/BlogPosting">
  <nav class="crumbs" aria-label="<?= __('Breadcrumb') ?>">
    <a href="<?= e(url('/')) ?>"><?= __('Home') ?></a>
    <?php if ($post['category_slug']): ?><span>/</span><a href="<?= e(url('/category/' . $post['category_slug'])) ?>"><?= e($post['category_name']) ?></a><?php endif; ?>
  </nav>
  <header class="article-head">
    <?php if ($post['category_slug']): ?><a class="chip chip-sm" href="<?= e(url('/category/' . $post['category_slug'])) ?>"><?= e($post['category_name']) ?></a><?php endif; ?>
    <h1 itemprop="headline"><?= e($post['title']) ?></h1>
    <?php if (trim((string) $post['excerpt']) !== ''): ?><p class="article-lead"><?= e($post['excerpt']) ?></p><?php endif; ?>
    <div class="article-meta">
      <a href="<?= e(url('/profile')) ?>" class="am-author">
        <?php if (!empty($post['author_avatar'])): ?><img src="<?= e(media_url($post['author_avatar'])) ?>" alt="" width="44" height="44"><?php else: ?><span class="avatar-fallback"><?= e(mb_strtoupper(mb_substr($post['author_name'] ?? 'A', 0, 1))) ?></span><?php endif; ?>
        <span><span class="am-name"><strong itemprop="author"><?= e($post['author_name'] ?? '') ?></strong><?php if (!empty($post['author_verified'])): ?><span class="verified"><?= icon('verified') ?></span><?php endif; ?></span>
        <small><?php if ($post['published_at']): ?><time itemprop="datePublished" datetime="<?= e(date('c', strtotime($post['published_at']))) ?>"><?= e(format_date($post['published_at'])) ?></time> · <?php endif; ?><?= __(':n min read', ['n' => reading_time($post['content'])]) ?> · <?= icon('eye') ?> <?= number_short($post['views_count']) ?></small></span>
      </a>
    </div>
  </header>

  <?php if ($post['is_video']): ?>
    <figure class="article-hero article-video">
      <?php if ($post['video']): ?>
        <video src="<?= e($post['video']['url']) ?>" controls playsinline preload="metadata"<?= $post['featured'] ? ' poster="' . e(media_src($post['featured'], 'large')) . '"' : '' ?>></video>
      <?php else: ?>
        <div class="embed"><iframe src="<?= e($post['embed']) ?>" title="<?= e($post['title']) ?>" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
      <?php endif; ?>
    </figure>
  <?php elseif ($post['featured']): ?>
    <figure class="article-hero"><?= img_tag($post['featured'], '(min-width: 900px) 760px, 100vw', '', true) ?></figure>
  <?php endif; ?>

  <div class="prose" itemprop="articleBody"><?= $post['content'] /* sanitized on save */ ?></div>

  <?php if ($tags): ?>
    <div class="article-tags"><?php foreach ($tags as $t): ?><a class="chip chip-sm" href="<?= e(url('/tag/' . $t['slug'])) ?>">#<?= e($t['name']) ?></a><?php endforeach; ?></div>
  <?php endif; ?>

  <div class="article-actions">
    <?php if (!empty($post['id'])): ?>
    <button type="button" class="action-pill like-btn<?= $liked ? ' liked' : '' ?>" data-like="<?= (int) $post['id'] ?>" aria-pressed="<?= $liked ? 'true' : 'false' ?>"><?= icon('heart') ?><span><?= number_short($post['likes_count']) ?></span></button>
    <?php endif; ?>
    <a class="action-pill" href="#comments"><?= icon('message') ?><span><?= number_short($post['comments_count']) ?></span></a>
    <button type="button" class="action-pill" data-share data-url="<?= e($url) ?>" data-title="<?= e($post['title']) ?>"><?= icon('share') ?><span><?= __('Share') ?></span></button>
    <button type="button" class="action-pill" data-copy="<?= e($url) ?>"><?= icon('link') ?><span><?= __('Copy link') ?></span></button>
    <?php if (is_admin() && !empty($post['id'])): ?><a class="action-pill" href="<?= e(url('/admin/posts/' . (int) $post['id'] . '/edit')) ?>"><?= icon('edit') ?><span><?= __('Edit') ?></span></a><?php endif; ?>
  </div>
  <div class="share-row" aria-label="<?= __('Share') ?>">
    <a href="https://www.facebook.com/sharer/sharer.php?u=<?= rawurlencode($url) ?>" target="_blank" rel="noopener" aria-label="<?= __('Share on Facebook') ?>"><?= icon('facebook') ?></a>
    <a href="https://twitter.com/intent/tweet?url=<?= rawurlencode($url) ?>&amp;text=<?= rawurlencode($post['title']) ?>" target="_blank" rel="noopener" aria-label="<?= __('Share on X') ?>"><?= icon('x') ?></a>
    <a href="https://www.linkedin.com/sharing/share-offsite/?url=<?= rawurlencode($url) ?>" target="_blank" rel="noopener" aria-label="<?= __('Share on LinkedIn') ?>"><?= icon('linkedin') ?></a>
    <a href="https://t.me/share/url?url=<?= rawurlencode($url) ?>&amp;text=<?= rawurlencode($post['title']) ?>" target="_blank" rel="noopener" aria-label="<?= __('Share on Telegram') ?>"><?= icon('telegram') ?></a>
  </div>

  <aside class="author-box">
    <?php if (!empty($owner['avatar'])): ?><img src="<?= e(media_url($owner['avatar'])) ?>" alt="" width="64" height="64" loading="lazy"><?php else: ?><span class="avatar-fallback"><?= e(mb_strtoupper(mb_substr($owner['full_name'] ?? 'N', 0, 1))) ?></span><?php endif; ?>
    <div>
      <strong><?= e($owner['full_name'] ?? '') ?><?php if (!empty($owner['is_verified'])): ?><span class="verified"><?= icon('verified') ?></span><?php endif; ?></strong>
      <?php if (!empty($owner['bio'])): ?><p><?= e(text_excerpt($owner['bio'], 200)) ?></p><?php endif; ?>
      <a href="<?= e(url('/profile')) ?>" class="link-arrow"><?= __('View profile') ?> <?= icon('arrow-right') ?></a>
    </div>
  </aside>

  <?php if ($prev || $next): ?>
  <nav class="post-nav" aria-label="<?= __('More posts') ?>">
    <?php if ($prev): ?><a href="<?= e(url('/post/' . $prev['slug'])) ?>" rel="prev"><small><?= icon('chev-left') ?> <?= __('Previous') ?></small><strong><?= e($prev['title']) ?></strong></a><?php else: ?><span></span><?php endif; ?>
    <?php if ($next): ?><a href="<?= e(url('/post/' . $next['slug'])) ?>" rel="next" class="right"><small><?= __('Next') ?> <?= icon('chev-right') ?></small><strong><?= e($next['title']) ?></strong></a><?php endif; ?>
  </nav>
  <?php endif; ?>
</article>

<?php if ($related): ?>
<section class="section">
  <div class="section-head"><h2><?= __('Related articles') ?></h2></div>
  <div class="tiles"><?php foreach ($related as $rp): $post_ = $post; $post = $rp; require __DIR__ . '/partials/tile.php'; $post = $post_; endforeach; ?></div>
</section>
<?php endif; ?>

<?php if (setting('comments_enabled') === '1' && (int) ($post['allow_comments'] ?? 0)): ?>
<section class="comments" id="comments">
  <h2><?= __('Comments') ?> <span class="muted">(<?= (int) $post['comments_count'] ?>)</span></h2>
  <?php if (!$comments): ?><p class="muted"><?= __('No comments yet. Be the first to share your thoughts.') ?></p><?php endif; ?>
  <ol class="comment-list">
    <?php foreach ($comments as $c): ?>
      <li class="comment" id="comment-<?= (int) $c['id'] ?>">
        <?php require __DIR__ . '/partials/comment.php'; ?>
        <?php if ($c['replies']): ?>
          <ol class="comment-replies">
            <?php foreach ($c['replies'] as $c2): $cTmp = $c; $c = $c2; ?><li class="comment" id="comment-<?= (int) $c['id'] ?>"><?php require __DIR__ . '/partials/comment.php'; ?></li><?php $c = $cTmp; endforeach; ?>
          </ol>
        <?php endif; ?>
      </li>
    <?php endforeach; ?>
  </ol>
  <?php if (!$isPreview): ?>
  <form class="comment-form" method="post" action="<?= e(url('/post/' . $post['slug'] . '/comment')) ?>">
    <?= csrf_field() ?>
    <input type="hidden" name="ct" value="<?= e($commentToken) ?>">
    <input type="hidden" name="parent_id" value="" data-reply-parent>
    <div class="hp" aria-hidden="true"><label><?= __('Website') ?><input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
    <h3><?= __('Leave a comment') ?> <span class="reply-to" hidden><?= __('— replying to') ?> <strong></strong> <button type="button" class="link-btn" data-cancel-reply><?= __('cancel') ?></button></span></h3>
    <div class="form-row">
      <label><?= __('Name *') ?><input name="name" required maxlength="80" value="<?= e(old('name')) ?>" autocomplete="name"></label>
      <label><?= __('E-mail') ?> <small><?= __('(optional, never shown)') ?></small><input type="email" name="email" maxlength="190" value="<?= e(old('email')) ?>" autocomplete="email"></label>
    </div>
    <label><?= __('Comment *') ?><textarea name="content" required rows="4" maxlength="3000"><?= e(old('content')) ?></textarea></label>
    <button type="submit" class="btn btn-dark"><?= icon('send') ?> <?= __('Post comment') ?></button>
    <?php if (setting('comments_moderation') === '1'): ?><p class="muted small"><?= __('Comments are reviewed before they appear.') ?></p><?php endif; ?>
  </form>
  <?php endif; ?>
</section>
<?php endif; ?>
