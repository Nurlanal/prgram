<?php
$sbPopular = App\Models\Post::list(['order' => 'popular'], 1, 4);
$sbTags = App\Models\Taxonomy::popularTags(14);
$sbSocial = array_filter(array_map('safe_url', json_arr($owner['social_links'] ?? '{}')));
?>
<div class="profile-mini">
  <div class="pm-cover"<?php if (!empty($owner['cover'])): ?> style="background-image:url('<?= e(media_url($owner['cover'])) ?>')"<?php endif; ?>></div>
  <a href="<?= e(url('/profile')) ?>" class="pm-avatar">
    <?php if (!empty($owner['avatar'])): ?><img src="<?= e(media_url($owner['avatar'])) ?>" alt="<?= e($owner['full_name'] ?? '') ?>" width="72" height="72" loading="lazy"><?php else: ?><span class="avatar-fallback"><?= e(mb_strtoupper(mb_substr($owner['full_name'] ?? 'N', 0, 1))) ?></span><?php endif; ?>
  </a>
  <a href="<?= e(url('/profile')) ?>" class="pm-name"><?= e($owner['full_name'] ?? '') ?><?php if (!empty($owner['is_verified'])): ?><span class="verified" title="<?= __('Verified') ?>"><?= icon('verified') ?></span><?php endif; ?></a>
  <p class="pm-handle">@<?= e($owner['username'] ?? '') ?></p>
  <?php if (!empty($owner['bio'])): ?><p class="pm-bio"><?= e(text_excerpt($owner['bio'], 140)) ?></p><?php endif; ?>
  <?php if ($sbSocial): ?>
    <div class="social-row">
      <?php foreach ($sbSocial as $net => $u): if (!isset(social_networks()[$net])) continue; ?>
        <a href="<?= e($u) ?>" target="_blank" rel="noopener me" aria-label="<?= e(social_networks()[$net]) ?>"><?= icon($net) ?></a>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>
</div>
<?php if ($sbPopular): ?>
  <div class="side-block">
    <h3><?= icon('trend') ?> <?= __('Popular') ?></h3>
    <?php foreach ($sbPopular as $p): ?>
      <a class="mini-post" href="<?= e(post_url($p)) ?>">
        <?php if ($p['featured']): ?><img src="<?= e(media_src($p['featured'], 'thumb')) ?>" alt="" width="56" height="56" loading="lazy"><?php else: ?><span class="mini-ph"><?= icon('file') ?></span><?php endif; ?>
        <span><strong><?= e($p['title']) ?></strong><small><?= icon('eye') ?> <?= number_short($p['views_count']) ?> · <?= e(time_ago($p['published_at'])) ?></small></span>
      </a>
    <?php endforeach; ?>
  </div>
<?php endif; ?>
<?php if ($sbTags): ?>
  <div class="side-block">
    <h3><?= icon('hash') ?> <?= __('Tags') ?></h3>
    <div class="chips"><?php foreach ($sbTags as $t): ?><a class="chip chip-sm" href="<?= e(url('/tag/' . $t['slug'])) ?>">#<?= e($t['name']) ?></a><?php endforeach; ?></div>
  </div>
<?php endif; ?>
