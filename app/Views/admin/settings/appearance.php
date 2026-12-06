<form method="post" action="<?= e(url('/admin/appearance')) ?>" class="settings-form">
  <?= csrf_field() ?>
  <div class="grid-side grid-side-rev">
    <section class="panel">
      <h2 class="panel-title"><?= __('Colors') ?></h2>
      <div class="field-row">
        <label class="field"><?= __('Primary (buttons, active nav)') ?><span class="color-field"><input type="color" name="color_primary" value="<?= e(hex_color($s['color_primary'], '#111111')) ?>" data-color-preview="--p"><code><?= e($s['color_primary']) ?></code></span></label>
        <label class="field"><?= __('Accent (likes, links, story rings)') ?><span class="color-field"><input type="color" name="color_accent" value="<?= e(hex_color($s['color_accent'], '#ff3b30')) ?>" data-color-preview="--a"><code><?= e($s['color_accent']) ?></code></span></label>
        <label class="field"><?= __('Background (light mode)') ?><span class="color-field"><input type="color" name="color_background" value="<?= e(hex_color($s['color_background'], '#ffffff')) ?>" data-color-preview="--b"><code><?= e($s['color_background']) ?></code></span></label>
      </div>
      <h2 class="panel-title"><?= __('Theme') ?></h2>
      <div class="seg seg-wrap">
        <?php foreach (['light' => __('Always light'), 'dark' => __('Always dark'), 'auto' => __('Follow device (auto)')] as $k => $l): ?>
          <label><input type="radio" name="dark_mode" value="<?= $k ?>"<?= $s['dark_mode'] === $k ? ' checked' : '' ?>> <?= $l ?></label>
        <?php endforeach; ?>
      </div>
      <p class="muted small"><?= __('Visitors can still switch theme from the menu; this sets the default.') ?></p>
      <label class="field"><?= __('Card corner radius:') ?> <strong data-radius-out><?= (int) $s['card_radius'] ?><?= __('px') ?></strong><input type="range" name="card_radius" min="8" max="40" value="<?= (int) $s['card_radius'] ?>" data-radius></label>
      <h2 class="panel-title"><?= __('Homepage') ?></h2>
      <div class="seg">
        <label><input type="radio" name="homepage_layout" value="feed"<?= $s['homepage_layout'] === 'feed' ? ' checked' : '' ?>> <?= __('Feed') ?></label>
        <label><input type="radio" name="homepage_layout" value="grid"<?= $s['homepage_layout'] === 'grid' ? ' checked' : '' ?>> <?= __('Grid') ?></label>
      </div>
      <label class="check"><input type="checkbox" name="show_stories" value="1"<?= $s['show_stories'] === '1' ? ' checked' : '' ?>> <?= __('Show stories row') ?></label>
      <div class="form-actions"><button class="btn btn-primary"><?= __('Save appearance') ?></button><a class="btn btn-light" href="<?= e(url('/')) ?>" target="_blank"><?= __('View site ↗') ?></a></div>
    </section>
    <section class="panel">
      <h2 class="panel-title"><?= __('Preview') ?></h2>
      <div class="ap-preview" data-ap-preview style="--p:<?= e($s['color_primary']) ?>;--a:<?= e($s['color_accent']) ?>;--b:<?= e($s['color_background']) ?>;--r:<?= (int) $s['card_radius'] ?>px">
        <div class="ap-stories"><span></span><span></span><span></span><span></span></div>
        <div class="ap-card"><div class="ap-pill"></div><div class="ap-heart">♥ 128</div></div>
        <div class="ap-nav"><i class="on"></i><i></i><i></i><i></i></div>
      </div>
    </section>
  </div>
</form>
