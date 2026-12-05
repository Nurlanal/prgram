<?php $max = max(1, max(array_column($chart, 'views')), max(array_column($chart, 'likes'))); ?>
<div class="stat-grid">
  <a class="stat-card" href="<?= e(url('/admin/posts')) ?>"><span class="sc-ico"><?= icon('file') ?></span><strong><?= number_format((int) $stats['total']) ?></strong><small>Total posts</small></a>
  <a class="stat-card" href="<?= e(url('/admin/posts?status=published')) ?>"><span class="sc-ico green"><?= icon('check') ?></span><strong><?= number_format((int) $stats['published']) ?></strong><small>Published</small></a>
  <a class="stat-card" href="<?= e(url('/admin/posts?status=draft')) ?>"><span class="sc-ico gray"><?= icon('edit') ?></span><strong><?= number_format((int) $stats['drafts']) ?></strong><small>Drafts<?php if ((int) $stats['scheduled']): ?> · <?= (int) $stats['scheduled'] ?> scheduled<?php endif; ?></small></a>
  <div class="stat-card"><span class="sc-ico blue"><?= icon('eye') ?></span><strong><?= number_format((int) $stats['views']) ?></strong><small>Total views</small></div>
  <div class="stat-card"><span class="sc-ico red"><?= icon('heart') ?></span><strong><?= number_format((int) $stats['likes']) ?></strong><small>Total likes</small></div>
  <a class="stat-card" href="<?= e(url('/admin/comments')) ?>"><span class="sc-ico amber"><?= icon('message') ?></span><strong><?= number_format($stats['comments']) ?></strong><small>Comments<?php if ($stats['pending']): ?> · <b><?= (int) $stats['pending'] ?> pending</b><?php endif; ?></small></a>
  <a class="stat-card" href="<?= e(url('/admin/stories')) ?>"><span class="sc-ico purple"><?= icon('stories') ?></span><strong><?= number_format($stats['stories']) ?></strong><small>Stories · <?= (int) $stats['active_stories'] ?> active</small></a>
  <a class="stat-card" href="<?= e(url('/admin/media')) ?>"><span class="sc-ico"><?= icon('image') ?></span><strong><?= number_format($stats['media']) ?></strong><small>Media files</small></a>
</div>

<div class="grid-2">
  <section class="panel">
    <div class="panel-head"><h2>Last 14 days</h2><span class="legend"><i class="lg-views"></i> Unique views <i class="lg-likes"></i> Likes</span></div>
    <div class="chart" role="img" aria-label="Views and likes chart for the last 14 days">
      <?php foreach ($chart as $d): ?>
        <div class="chart-col" title="<?= e(date('d M', strtotime($d['date']))) ?>: <?= (int) $d['views'] ?> views, <?= (int) $d['likes'] ?> likes">
          <div class="bars"><span class="bar-v" style="height:<?= round($d['views'] / $max * 100, 1) ?>%"></span><span class="bar-l" style="height:<?= round($d['likes'] / $max * 100, 1) ?>%"></span></div>
          <small><?= e(date('d', strtotime($d['date']))) ?></small>
        </div>
      <?php endforeach; ?>
    </div>
    <p class="muted small">Total in period: <?= array_sum(array_column($chart, 'views')) ?> views, <?= array_sum(array_column($chart, 'likes')) ?> likes.</p>
  </section>
  <section class="panel">
    <div class="panel-head"><h2>Quick actions</h2></div>
    <div class="quick">
      <a href="<?= e(url('/admin/posts/new')) ?>"><?= icon('pen') ?> Write post</a>
      <a href="<?= e(url('/admin/stories/new')) ?>"><?= icon('stories') ?> Add story</a>
      <a href="<?= e(url('/admin/media')) ?>"><?= icon('upload') ?> Upload media</a>
      <a href="<?= e(url('/admin/pages/new')) ?>"><?= icon('page') ?> New page</a>
      <a href="<?= e(url('/admin/backup')) ?>"><?= icon('database') ?> Backup</a>
      <a href="<?= e(url('/')) ?>" target="_blank" rel="noopener"><?= icon('external') ?> View site</a>
    </div>
    <h3 class="sub">Top posts</h3>
    <?php if ($topPosts): ?>
      <ol class="top-list"><?php foreach ($topPosts as $p): ?><li><a href="<?= e(url('/admin/posts/' . (int) $p['id'] . '/edit')) ?>"><?= e($p['title']) ?></a><span><?= icon('eye') ?> <?= number_short($p['views_count']) ?> <?= icon('heart') ?> <?= number_short($p['likes_count']) ?></span></li><?php endforeach; ?></ol>
    <?php else: ?><p class="muted small">No published posts yet.</p><?php endif; ?>
  </section>
</div>

<div class="grid-2">
  <section class="panel">
    <div class="panel-head"><h2>Recent posts</h2><a href="<?= e(url('/admin/posts')) ?>" class="small">All posts →</a></div>
    <?php if ($recentPosts): ?>
      <ul class="list">
        <?php foreach ($recentPosts as $p): ?>
          <li><a href="<?= e(url('/admin/posts/' . (int) $p['id'] . '/edit')) ?>"><strong><?= e($p['title']) ?></strong></a><span class="muted small"><?= status_badge($p['status']) ?> <?= e(time_ago($p['updated_at'])) ?></span></li>
        <?php endforeach; ?>
      </ul>
    <?php else: ?><div class="empty-sm">No posts yet. <a href="<?= e(url('/admin/posts/new')) ?>">Write your first post →</a></div><?php endif; ?>
  </section>
  <section class="panel">
    <div class="panel-head"><h2>Recent comments</h2><a href="<?= e(url('/admin/comments')) ?>" class="small">Moderate →</a></div>
    <?php if ($recentComments): ?>
      <ul class="list">
        <?php foreach ($recentComments as $cm): ?>
          <li><span><strong><?= e($cm['author_name']) ?></strong> on <a href="<?= e(url('/post/' . $cm['post_slug'])) ?>" target="_blank"><?= e($cm['post_title']) ?></a><br><span class="muted small"><?= e(text_excerpt($cm['content'], 90)) ?></span></span><span><?= status_badge($cm['status']) ?></span></li>
        <?php endforeach; ?>
      </ul>
    <?php else: ?><div class="empty-sm">No comments yet.</div><?php endif; ?>
  </section>
</div>

<section class="panel">
  <div class="panel-head"><h2>Recent activity</h2></div>
  <?php if ($activity): ?>
    <ul class="activity">
      <?php foreach ($activity as $a): ?>
        <li><span class="act-dot act-<?= e($a['action']) ?>"></span><span><?= e($a['description']) ?></span><time class="muted small" title="<?= e($a['created_at']) ?>"><?= e(time_ago($a['created_at'])) ?></time></li>
      <?php endforeach; ?>
    </ul>
  <?php else: ?><p class="muted">No activity recorded yet.</p><?php endif; ?>
</section>
