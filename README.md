# nurlan.az — personal blogging platform

A self-hosted, single-author blogging platform written in plain PHP 8.2+ and MySQL 8, with no framework, Composer or Node.js required at runtime. It is built to run on ordinary shared hosting (DirectAdmin, cPanel, Plesk) under Apache or LiteSpeed.

**Public site**
- A mobile-first, social-feed style front end.
- Stories (photo and video, with expiry and a full-screen viewer).
- Feed cards with likes, views, shares and comments.
- A floating bottom navigation bar, dark mode, search and an explore page.
- Profile, likes and category/tag archives.

**Admin panel** (`/admin`)
- Posts with a rich-text editor: drafts, publishing, scheduling and previews.
- Categories, tags, stories, a media library and comment moderation.
- Static pages, navigation menus and appearance settings.
- SEO and general settings, backup and restore, security tools and a profile page.

---

## Requirements

| | Minimum |
|---|---|
| PHP | **8.2** or newer |
| Database | **MySQL 8.0+** (MariaDB 10.6+ also works) |
| Web server | Apache 2.4 or LiteSpeed with `mod_rewrite` and `.htaccess` enabled (default on DirectAdmin) |
| Required PHP extensions | `pdo_mysql`, `mbstring`, `gd`, `fileinfo`, `dom`, `openssl`, `json` |
| Recommended extensions | `zip` (media backups), `exif` (photo orientation), `intl` |

The installer checks all of these before it does anything.

---

## Installation on DirectAdmin (step by step)

1. **Create a database.**
   1. In DirectAdmin open **Account Manager → MySQL Management → Create new database**.
   2. Enter a database name and a user, and generate a strong password.
   3. Note the full names DirectAdmin shows (usually `username_dbname` and `username_dbuser`).

2. **Choose the PHP version.** In **Account Manager → PHP Version Selector** (or *Select PHP version*), pick **PHP 8.2 or newer**. Enable the extensions listed above if they are not enabled already.

3. **Upload the files.**
   1. Open **System Info & Files → File Manager** (or connect over FTP/SFTP).
   2. Go to `domains/nurlan.az/public_html/`.
   3. Upload the whole project so that `index.php` and `.htaccess` sit directly in `public_html`.
   4. Make sure the hidden `.htaccess` files are uploaded too. Some FTP clients hide dotfiles by default.

4. **Check permissions.** These folders must be writable by PHP. On DirectAdmin they usually are already, because PHP runs as your user. If not, set `755` on folders and `644` on files.
   - `app/config/`
   - `storage/`, plus its sub-folders `backups`, `cache`, `logs` and `sessions`
   - `uploads/`

5. **Enable SSL.** Go to **Account Manager → SSL Certificates → Free & automatic certificate from Let's Encrypt**, then turn on **Force SSL with https redirect**. Do this before installing, so that the site URL and secure cookies use `https://`.

6. **Run the installer.** Open `https://nurlan.az/install` in a browser and follow the steps:
   1. **Welcome**
   2. **Server check:** every required item must be green.
   3. **Database:** enter the host (usually `localhost`), port `3306`, database name, user and password. The connection is tested before you can continue. If the database already contains tables, you can choose to replace them.
   4. **Website:** site name, URL (pre-filled), description and time zone.
   5. **Administrator account:** full name, username, e-mail and password (twice).
      - The password needs 10+ characters with upper-case and lower-case letters and a digit.
      - Common usernames such as `admin` are refused.
      - There are **no default credentials**.
   6. **Install:** the installer creates all tables, your administrator account and the default settings. It then writes `app/config/config.php` and the `storage/installed.lock` lock file.

7. **Log in** at `https://nurlan.az/admin`.

Once installed, `/install` refuses to run again. To reinstall on purpose, delete both `app/config/config.php` and `storage/installed.lock`. This does not delete your database tables, and the installer will offer to replace them.

### Installing in a sub-folder

The app works from a sub-folder such as `https://example.com/blog/`. Set `RewriteBase /blog/` in the root `.htaccess` and use the full sub-folder URL as the site URL in the installer.

### Running behind Cloudflare or another proxy

To log real visitor IPs (used for login rate-limiting and comment throttling), set `'trust_proxy' => true` in `app/config/config.php`. Only do this when the site really is behind a proxy you control.

---

## First steps after installing

1. **Profile:** add your avatar, cover photo, bio and social links. The verified badge on your posts is switched on here.
2. **General settings:** site name, tagline, logo, favicon, language, time zone, date format, posts per page, comment rules, contact details, social links, footer text, upload limits, analytics code and maintenance mode.
3. **Appearance:** primary, accent and background colours, default theme (light, dark or auto), card corner radius, feed or grid homepage layout, and the stories row.
4. **SEO settings:**
   - Default meta description and social share image.
   - Google and Bing verification codes.
   - Whether search engines may index the site. The sitemap is at `/sitemap.xml`, robots at `/robots.txt` and RSS at `/feed`.
5. **Navigation menus:** add pages, categories or links to the drawer menu and the footer.
6. **Write your first post:** go to **Posts → Add New Post**, then publish, schedule (by setting a future date) or save as a draft.

---

## Using the editor

- **Toolbar:** headings, bold/italic/underline/strikethrough, inline code, lists, quotes, alignment and links.
- **Inserts:** images (one or many from the media library), YouTube and Vimeo embeds, uploaded videos, tables and call-to-action buttons. **HTML** switches to source mode.
- **Images:** paste or drag them straight into the editor and they are uploaded automatically. Double-click an image in the editor to edit its alt text and caption.
- **Sidebar fields:** status, publish date, category, tags, featured image, video format, pinning, comments toggle, slug, excerpt, and SEO title and description with a live search-result preview.
- **Preview** shows unsaved changes in a new tab without saving them.

All post HTML is sanitised on the server against a strict allow-list before it is stored, so scripts, event handlers and `javascript:` links are removed.

## Media library

- **Formats:** JPG, JPEG, PNG, WEBP, GIF, MP4 and WEBM.
- **Upload checks:** each file is checked by extension, real MIME type and image structure.
- **Processing:** images are re-encoded to strip any hidden payloads. Thumbnails (400 px square, 800 px and 1600 px wide) are generated and served with `srcset`.
- **Storage:** files are stored by date (`uploads/YYYY/MM/`). PHP execution is disabled inside `uploads/`.
- **Managing files:** you can rename a file (links in posts and pages are updated), edit its title, alt text and caption, and see where a file is used before deleting it.

## Stories

A story is a photo or video with an optional link and button label. It expires after 24 hours, 48 hours, 7 days, at a custom time, or never. Expired stories disappear from the site automatically and can be re-activated or purged in **Stories**.

---

## Backups

- **Create:**
  1. Go to **Backup → Create backup now**.
  2. Tick **Include media files** to get a ZIP with the database dump plus the `uploads/` folder.
  3. Backups are stored in `storage/backups/` (not web-accessible) and can be downloaded.
- **Restore:**
  1. Pick a backup from the list, or upload a `.sql`/`.zip` file.
  2. Confirm with your password.
  3. A safety copy of the current database is made automatically first.
- **Large backups:** a backup bigger than the server's upload limit can be uploaded to `storage/backups/` via FTP or File Manager, and restored from the list.

---

## Security

- **Passwords and sessions:**
  - Passwords are hashed with Argon2id (bcrypt fallback).
  - Sessions use HttpOnly, SameSite=Lax cookies, which are Secure on HTTPS.
  - Sessions are regenerated at login and expire after an idle timeout you can configure.
  - **Security → Sign out all sessions** invalidates every session.
- **Requests:**
  - CSRF tokens protect every form and AJAX request.
  - All SQL goes through PDO prepared statements.
  - All output is escaped.
- **Abuse protection:**
  - Logins are rate-limited by IP and username.
  - Password resets use single-use, hashed tokens that expire after 60 minutes.
  - Comments have a honeypot, a timing token, rate limiting and optional moderation.
- **Server protection:**
  - `.htaccess` blocks `app/`, `storage/`, `tools/`, dotfiles, `.sql`, `.log` and `.zip` files, and disables PHP inside `uploads/`.
  - Security headers are sent with every response.

**Password reset e-mails** are sent with PHP `mail()` from `no-reply@<your domain>`, which works on DirectAdmin out of the box. If reset e-mails don't arrive, check your spam folder and make sure the domain's mail (SPF/DKIM in DirectAdmin's DNS management) is set up.

---

## Languages

The whole interface — the public site, the admin panel, the installer, JavaScript messages and dates — is available in **Azerbaijani (default)** and **English**.

- Visitors switch with the **AZ / EN** links in the side menu or the footer; the choice is kept in a cookie (`nlang`) for a year.
- The admin panel has the same switch in the sidebar, and the installer in its header.
- The default language for new visitors is set in **Settings → General → Default language**.
- Your own content (posts, pages, categories, menu labels, footer text) is shown as you wrote it.

Translations live in `app/lang/az.php`: each key is the English text used in the code, and the value is its Azerbaijani version. A missing key falls back to English. Placeholders such as `:n` or `:name` are filled in at runtime.

## Development

To run locally:

```bash
php -S 127.0.0.1:8080 index.php
```

Then open `http://127.0.0.1:8080/install`.

The front assets live in `assets/css` and `assets/js`. After editing them, rebuild the minified copies:

```bash
php tools/minify.php
```

The site automatically serves `assets/dist/*.min.*` when they are at least as new as the source files. The same command regenerates `app/lang/js-keys.php`, the list of strings the scripts translate with `T()`; add their Azerbaijani versions to `app/lang/az.php`.

### Project structure

```
index.php              Front controller (routing, PHP dev-server support)
.htaccess              Rewrites, file protection, caching, security headers
app/
  bootstrap.php        Constants, autoloader, error handling
  routes.php           All routes
  Core/                Router, Request/Response, Database, Auth, Session, Csrf,
                       Settings, View, HtmlSanitizer, MediaService, Backup, Mailer, helpers
  Models/              Post, Story, Comment, Taxonomy
  Controllers/         InstallController, Front/*, Admin/*
  Views/               install/, front/, admin/, errors/, shared/
  lang/                az.php (Azerbaijani translations), js-keys.php (generated)
  database/schema.sql  Database schema (16 InnoDB tables, foreign keys, indexes)
  config/              config.php (generated by the installer — never commit it)
assets/                css/, js/, dist/ (minified), img/
storage/               backups/, cache/, logs/, sessions/ (all private)
uploads/               Media library (PHP execution disabled)
tools/minify.php       Asset minifier (CLI only)
```

### Database tables

- **Admin and security:** `administrators`, `password_resets`, `login_attempts`, `activity_log`
- **Content:** `posts`, `post_tags`, `categories`, `tags`, `pages`, `stories`, `media`
- **Visitors:** `comments`, `likes`, `post_views`
- **Site:** `settings`, `menus`

## Troubleshooting

- **"500 — Something went wrong":** look in `storage/logs/php-error.log`. The reference code on the error page matches a line in the log.
- **Every page except the home page gives 404:** `mod_rewrite` or `.htaccess` is not active. Make sure the `.htaccess` file was uploaded.
- **Uploads fail for large videos:** raise `upload_max_filesize` and `post_max_size` in DirectAdmin's PHP settings. The media library shows the current limit.
- **Locked out after failed logins:** wait 15 minutes, or use **Forgot password**.
