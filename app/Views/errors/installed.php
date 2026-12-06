<!DOCTYPE html><html lang="<?= e(locale()) ?>"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title><?= __('Already installed') ?></title>
<link rel="stylesheet" href="<?= asset('assets/css/install.css') ?>"></head>
<body><main class="wiz"><section class="wiz-card"><h1><?= __('Already installed') ?></h1><p class="lead"><?= __('This website is already installed and the installer is locked for security.') ?></p>
<div class="actions"><a class="btn btn-ghost" href="<?= e(url('/')) ?>"><?= __('Home') ?></a><a class="btn" href="<?= e(url('/admin')) ?>"><?= __('Admin panel') ?></a></div></section></main></body></html>
