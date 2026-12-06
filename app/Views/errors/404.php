<div class="empty empty-404">
  <div class="big-404">404</div>
  <h1><?= __('Page not found') ?></h1>
  <p class="muted"><?= __('The page you’re looking for doesn’t exist or was moved.') ?></p>
  <form class="search-field" action="<?= e(url('/search')) ?>" method="get" role="search"><?= icon('search') ?><input type="search" name="q" placeholder="<?= __('Search the blog…') ?>" aria-label="<?= __('Search') ?>"></form>
  <p><a class="btn btn-dark" href="<?= e(url('/')) ?>"><?= icon('home') ?> <?= __('Back home') ?></a></p>
</div>
