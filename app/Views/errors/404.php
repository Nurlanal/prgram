<div class="empty empty-404">
  <div class="big-404">404</div>
  <h1>Page not found</h1>
  <p class="muted">The page you’re looking for doesn’t exist or was moved.</p>
  <form class="search-field" action="<?= e(url('/search')) ?>" method="get" role="search"><?= icon('search') ?><input type="search" name="q" placeholder="Search the blog…" aria-label="Search"></form>
  <p><a class="btn btn-dark" href="<?= e(url('/')) ?>"><?= icon('home') ?> Back home</a></p>
</div>
