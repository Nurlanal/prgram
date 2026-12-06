<section class="profile">
  <div class="profile-cover"<?php if (!empty($owner['cover'])): ?> style="background-image:url('<?= e(media_url($owner['cover'])) ?>')"<?php endif; ?>></div>
  <div class="profile-body">
    <div class="profile-avatar">
      <?php if (!empty($owner['avatar'])): ?><img src="<?= e(media_url($owner['avatar'])) ?>" alt="<?= e($owner['full_name'] ?? '') ?>" width="112" height="112"><?php else: ?><span class="avatar-fallback"><?= e(mb_strtoupper(mb_substr($owner['full_name'] ?? 'N', 0, 1))) ?></span><?php endif; ?>
    </div>
    <h1 class="profile-name"><?= e($owner['full_name'] ?? '') ?><?php if (!empty($owner['is_verified'])): ?><span class="verified" title="<?= __('Verified') ?>"><?= icon('verified') ?></span><?php endif; ?></h1>
    <p class="profile-handle">@<?= e($owner['username'] ?? '') ?></p>
    <?php if (!empty($owner['bio'])): ?><p class="profile-bio"><?= nl2br(e($owner['bio'])) ?></p><?php endif; ?>
    <?php if (setting('site_description')): ?><p class="profile-site"><?= icon('globe') ?> <?= e(setting('site_description')) ?></p><?php endif; ?>
    <div class="profile-stats">
      <div><strong><?= number_short($stats['posts']) ?></strong><span><?= __('Posts') ?></span></div>
      <div><strong><?= number_short($stats['views']) ?></strong><span><?= __('Views') ?></span></div>
      <div><strong><?= number_short($stats['likes']) ?></strong><span><?= __('Likes') ?></span></div>
      <div><strong><?= number_short($stats['comments']) ?></strong><span><?= __('Comments') ?></span></div>
    </div>
    <?php if ($social): ?>
      <div class="social-row social-lg">
        <?php foreach ($social as $net => $u): if (!isset(social_networks()[$net])) continue; ?>
          <a href="<?= e($u) ?>" target="_blank" rel="noopener me" aria-label="<?= e(social_networks()[$net]) ?>" title="<?= e(social_networks()[$net]) ?>"><?= icon($net) ?></a>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
    <?php if (setting('contact_email') || setting('contact_phone') || setting('contact_address')): ?>
      <div class="contact-row">
        <?php if (setting('contact_email')): ?><a href="mailto:<?= e(setting('contact_email')) ?>"><?= icon('mail') ?> <?= e(setting('contact_email')) ?></a><?php endif; ?>
        <?php if (setting('contact_phone')): ?><a href="tel:<?= e(preg_replace('/[^\d+]/', '', (string) setting('contact_phone'))) ?>"><?= icon('phone') ?> <?= e(setting('contact_phone')) ?></a><?php endif; ?>
        <?php if (setting('contact_address')): ?><span><?= icon('pin') ?> <?= e(setting('contact_address')) ?></span><?php endif; ?>
      </div>
    <?php endif; ?>
    <?php if (is_admin()): ?><a class="btn btn-soft btn-sm" href="<?= e(url('/admin/profile')) ?>"><?= icon('edit') ?> <?= __('Edit profile') ?></a><?php endif; ?>
  </div>
</section>
<section class="section">
  <div class="section-head"><h2><?= icon('grid') ?> <?= __('Posts') ?></h2></div>
  <?php if ($posts): ?>
    <div class="tiles" id="profile-grid"><?php foreach ($posts as $post): ?><?php require __DIR__ . '/partials/tile.php'; ?><?php endforeach; ?></div>
    <?php $layoutType = 'tile'; $target = '#profile-grid'; $feedQuery = []; require __DIR__ . '/partials/pagination.php'; ?>
  <?php else: ?>
    <div class="empty"><div class="empty-ico"><?= icon('file') ?></div><p><?= __('No posts published yet.') ?></p></div>
  <?php endif; ?>
</section>
