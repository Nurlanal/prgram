<a class="tile<?= $post['featured'] ? '' : ' tile-plain' ?>" href="<?= e(post_url($post)) ?>">
  <?php if ($post['featured']): ?><?= img_tag($post['featured'], '(min-width: 700px) 300px, 50vw', 'tile-img', false, 'medium') ?><?php else: ?><span class="tile-text"><?= e(text_excerpt($post['title'], 70)) ?></span><?php endif; ?>
  <?php if ($post['is_video']): ?><span class="tile-badge"><?= icon('play') ?></span><?php endif; ?>
  <span class="tile-info">
    <strong><?= e($post['title']) ?></strong>
    <small><?= icon('heart') ?> <?= number_short($post['likes_count']) ?> <?= icon('eye') ?> <?= number_short($post['views_count']) ?></small>
  </span>
</a>
