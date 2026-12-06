<?php
/** @var array $post */
$liked = $liked ?? false;
$tags = $tags ?? [];
$eager = $eager ?? false;
$url = post_url($post);
$authorAvatar = $post['author_avatar'] ?? null;
?>
<article class="card<?= $post['is_video'] ? ' card-video' : '' ?><?= $post['featured'] || $post['video'] ? '' : ' card-plain' ?>" data-post="<?= (int) $post['id'] ?>">
  <div class="card-media">
    <a href="<?= e($url) ?>" class="card-link" aria-label="<?= e($post['title']) ?>" tabindex="-1">
      <?php if ($post['video']): ?>
        <video class="card-vid" src="<?= e($post['video']['url']) ?>" muted loop playsinline preload="none"<?= $post['featured'] ? ' poster="' . e(media_src($post['featured'], 'large')) . '"' : '' ?> aria-hidden="true"></video>
      <?php elseif ($post['featured']): ?>
        <?= img_tag($post['featured'], '(min-width: 1100px) 600px, (min-width: 700px) 70vw, 100vw', 'card-img', $eager) ?>
      <?php else: ?>
        <span class="card-plain-bg"><?php if ($post['summary'] !== ''): ?><span class="cpb-quote"><?= e(text_excerpt($post['summary'], 150)) ?></span><?php else: ?><span class="cpb-icon"><?= icon('page') ?></span><?php endif; ?></span>
      <?php endif; ?>
    </a>
    <div class="card-author glass">
      <a href="<?= e(url('/profile')) ?>" class="ca-avatar" tabindex="-1">
        <?php if ($authorAvatar): ?><img src="<?= e(media_url($authorAvatar)) ?>" alt="" width="36" height="36" loading="lazy"><?php else: ?><span><?= e(mb_strtoupper(mb_substr($post['author_name'] ?? 'A', 0, 1))) ?></span><?php endif; ?>
      </a>
      <span class="ca-text">
        <a href="<?= e(url('/profile')) ?>" class="ca-name"><?= e($post['author_name'] ?? '') ?><?php if (!empty($post['author_verified'])): ?><span class="verified"><?= icon('verified') ?></span><?php endif; ?></a>
        <small><time datetime="<?= e(date('c', strtotime((string) $post['published_at']))) ?>"><?= e(time_ago($post['published_at'])) ?></time><?php if ($post['category_name']): ?> · <?= e($post['category_name']) ?><?php endif; ?></small>
      </span>
    </div>
    <div class="card-more">
      <button type="button" class="glass-btn" data-menu aria-haspopup="true" aria-expanded="false" aria-label="<?= __('More options') ?>"><?= icon('more') ?></button>
      <div class="pop-menu" role="menu" hidden>
        <a role="menuitem" href="<?= e($url) ?>"><?= icon('arrow-up-right') ?> <?= __('Open post') ?></a>
        <button role="menuitem" type="button" data-share data-url="<?= e(abs_url('/post/' . $post['slug'])) ?>" data-title="<?= e($post['title']) ?>"><?= icon('share') ?> <?= __('Share') ?></button>
        <button role="menuitem" type="button" data-copy="<?= e(abs_url('/post/' . $post['slug'])) ?>"><?= icon('copy') ?> <?= __('Copy link') ?></button>
        <?php if ($post['category_slug']): ?><a role="menuitem" href="<?= e(url('/category/' . $post['category_slug'])) ?>"><?= icon('folder') ?> <?= __('More in :category', ['category' => e($post['category_name'])]) ?></a><?php endif; ?>
        <?php if (is_admin()): ?><a role="menuitem" href="<?= e(url('/admin/posts/' . (int) $post['id'] . '/edit')) ?>"><?= icon('edit') ?> <?= __('Edit post') ?></a><?php endif; ?>
      </div>
    </div>
    <?php if ($post['is_video']): ?><span class="card-play glass" aria-hidden="true"><?= icon('play') ?></span><?php endif; ?>
    <?php if ((int) $post['is_pinned']): ?><span class="card-pin glass" title="<?= __('Pinned') ?>"><?= icon('pinned') ?></span><?php endif; ?>
    <div class="card-overlay">
      <div class="card-stats">
        <button type="button" class="stat like-btn<?= $liked ? ' liked' : '' ?>" data-like="<?= (int) $post['id'] ?>" aria-pressed="<?= $liked ? 'true' : 'false' ?>" aria-label="<?= __('Like') ?>"><?= icon('heart') ?><span><?= number_short($post['likes_count']) ?></span></button>
        <a class="stat" href="<?= e($url) ?>#comments" aria-label="<?= __('Comments') ?>"><?= icon('message') ?><span><?= number_short($post['comments_count']) ?></span></a>
        <span class="stat" aria-label="<?= __('Views') ?>"><?= icon('eye') ?><span><?= number_short($post['views_count']) ?></span></span>
        <button type="button" class="stat" data-share data-url="<?= e(abs_url('/post/' . $post['slug'])) ?>" data-title="<?= e($post['title']) ?>" aria-label="<?= __('Share') ?>"><?= icon('send') ?></button>
      </div>
      <h2 class="card-title"><a href="<?= e($url) ?>"><?= e($post['title']) ?></a></h2>
      <?php if ($post['summary'] !== ''): ?><p class="card-excerpt"><?= e(text_excerpt($post['summary'], 140)) ?></p><?php endif; ?>
      <?php if ($tags): ?><p class="card-tags"><?php foreach (array_slice($tags, 0, 4) as $t): ?><a href="<?= e(url('/tag/' . $t['slug'])) ?>">#<?= e($t['name']) ?></a> <?php endforeach; ?></p><?php endif; ?>
    </div>
  </div>
</article>
