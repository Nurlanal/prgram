<?php $max = max(1, max(array_column($chart, 'views')), max(array_column($chart, 'likes'))); ?>
<div class="stat-grid">
  <a class="stat-card" href="<?= e(url('/admin/posts')) ?>"><span class="sc-ico"><?= icon('file') ?></span><strong><?= number_format((int) $stats['total']) ?></strong><small><?= __('Total posts') ?></small></a>
  <a class="stat-card" href="<?= e(url('/admin/posts?status=published')) ?>"><span class="sc-ico green"><?= icon('check') ?></span><strong><?= number_format((int) $stats['published']) ?></strong><small><?= __('Published') ?></small></a>
  <a class="stat-card" href="<?= e(url('/admin/posts?status=draft')) ?>"><span class="sc-ico gray"><?= icon('edit') ?></span><strong><?= number_format((int) $stats['drafts']) ?></strong><small><?= __('Drafts') ?><?php if ((int) $stats['scheduled']): ?> · <?= __(':n scheduled', ['n' => (int) $stats['scheduled']]) ?><?php endif; ?></small></a>
  <div class="stat-card"><span class="sc-ico blue"><?= icon('eye') ?></span><strong><?= number_format((int) $stats['views']) ?></strong><small><?= __('Total views') ?></small></div>
  <div class="stat-card"><span class="sc-ico red"><?= icon('heart') ?></span><strong><?= number_format((int) $stats['likes']) ?></strong><small><?= __('Total likes') ?></small></div>
  <a class="stat-card" href="<?= e(url('/admin/comments')) ?>"><span class="sc-ico amber"><?= icon('message') ?></span><strong><?= number_format($stats['comments']) ?></strong><small><?= __('Comments') ?><?php if ($stats['pending']): ?> · <b><?= __(':n pending', ['n' => (int) $stats['pending']]) ?></b><?php endif; ?></small></a>
  <a class="stat-card" href="<?= e(url('/admin/stories')) ?>"><span class="sc-ico purple"><?= icon('stories') ?></span><strong><?= number_format($stats['stories']) ?></strong><small><?= __('Stories') ?> · <?= __(':n active', ['n' => (int) $stats['active_stories']]) ?></small></a>
  <a class="stat-card" href="<?= e(url('/admin/media')) ?>"><span class="sc-ico"><?= icon('image') ?></span><strong><?= number_format($stats['media']) ?></strong><small><?= __('Media files') ?></small></a>
</div>

<div class="grid-2">
  <section class="panel">
    <div class="panel-head"><h2><?= __('Last 14 days') ?></h2><span class="legend"><i class="lg-views"></i> <?= __('Unique views') ?> <i class="lg-likes"></i> <?= __('Likes') ?></span></div>
    <div class="chart" role="img" aria-label="<?= __('Views and likes chart for the last 14 days') ?>">
      <?php foreach ($chart as $d): ?>
        <div class="chart-col" title="<?= e(date('d M', strtotime($d['date']))) ?>: <?= __(':views views, :likes likes', ['views' => (int) $d['views'], 'likes' => (int) $d['likes']]) ?>">
          <div class="bars"><span class="bar-v" style="height:<?= round($d['views'] / $max * 100, 1) ?>%"></span><span class="bar-l" style="height:<?= round($d['likes'] / $max * 100, 1) ?>%"></span></div>
          <small><?= e(date('d', strtotime($d['date']))) ?></small>
        </div>
      <?php endforeach; ?>
    </div>
    <p class="muted small"><?= __('Total in period: :views views, :likes likes.', ['views' => array_sum(array_column($chart, 'views')), 'likes' => array_sum(array_column($chart, 'likes'))]) ?></p>
  </section>
  <section class="panel">
    <div class="panel-head"><h2><?= __('Quick actions') ?></h2></div>
    <div class="quick">
      <a href="<?= e(url('/admin/posts/new')) ?>"><?= icon('pen') ?> <?= __('Write post') ?></a>
      <a href="<?= e(url('/admin/stories/new')) ?>"><?= icon('stories') ?> <?= __('Add story') ?></a>
      <a href="<?= e(url('/admin/media')) ?>"><?= icon('upload') ?> <?= __('Upload media') ?></a>
      <a href="<?= e(url('/admin/pages/new')) ?>"><?= icon('page') ?> <?= __('New page') ?></a>
      <a href="<?= e(url('/admin/backup')) ?>"><?= icon('database') ?> <?= __('Backup') ?></a>
      <a href="<?= e(url('/')) ?>" target="_blank" rel="noopener"><?= icon('external') ?> <?= __('View site') ?></a>
    </div>
    <h3 class="sub"><?= __('Top posts') ?></h3>
    <?php if ($topPosts): ?>
      <ol class="top-list"><?php foreach ($topPosts as $p): ?><li><a href="<?= e(url('/admin/posts/' . (int) $p['id'] . '/edit')) ?>"><?= e($p['title']) ?></a><span><?= icon('eye') ?> <?= number_short($p['views_count']) ?> <?= icon('heart') ?> <?= number_short($p['likes_count']) ?></span></li><?php endforeach; ?></ol>
    <?php else: ?><p class="muted small"><?= __('No published posts yet.') ?></p><?php endif; ?>
  </section>
</div>

<div class="grid-2">
  <section class="panel">
    <div class="panel-head"><h2><?= __('Recent posts') ?></h2><a href="<?= e(url('/admin/posts')) ?>" class="small"><?= __('All posts →') ?></a></div>
    <?php if ($recentPosts): ?>
      <ul class="list">
        <?php foreach ($recentPosts as $p): ?>
          <li><a href="<?= e(url('/admin/posts/' . (int) $p['id'] . '/edit')) ?>"><strong><?= e($p['title']) ?></strong></a><span class="muted small"><?= status_badge($p['status']) ?> <?= e(time_ago($p['updated_at'])) ?></span></li>
        <?php endforeach; ?>
      </ul>
    <?php else: ?><div class="empty-sm"><?= __('No posts yet.') ?> <a href="<?= e(url('/admin/posts/new')) ?>"><?= __('Write your first post →') ?></a></div><?php endif; ?>
  </section>
  <section class="panel">
    <div class="panel-head"><h2><?= __('Recent comments') ?></h2><a href="<?= e(url('/admin/comments')) ?>" class="small"><?= __('Moderate →') ?></a></div>
    <?php if ($recentComments): ?>
      <ul class="list">
        <?php foreach ($recentComments as $cm): ?>
          <li><span><?= __(':author on :post', ['author' => '<strong>' . e($cm['author_name']) . '</strong>', 'post' => '<a href="' . e(url('/post/' . $cm['post_slug'])) . '" target="_blank">' . e($cm['post_title']) . '</a>']) ?><br><span class="muted small"><?= e(text_excerpt($cm['content'], 90)) ?></span></span><span><?= status_badge($cm['status']) ?></span></li>
        <?php endforeach; ?>
      </ul>
    <?php else: ?><div class="empty-sm"><?= __('No comments yet.') ?></div><?php endif; ?>
  </section>
</div>

<section class="panel">
  <div class="panel-head"><h2><?= __('Recent activity') ?></h2></div>
  <?php if ($activity): ?>
    <ul class="activity">
      <?php foreach ($activity as $a): ?>
        <li><span class="act-dot act-<?= e($a['action']) ?>"></span><span><?= e($a['description']) ?></span><time class="muted small" title="<?= e($a['created_at']) ?>"><?= e(time_ago($a['created_at'])) ?></time></li>
      <?php endforeach; ?>
    </ul>
  <?php else: ?><p class="muted"><?= __('No activity recorded yet.') ?></p><?php endif; ?>
</section>
