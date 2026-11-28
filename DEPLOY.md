# Build and host the guide (static site)

## Prerequisites

- Node.js **20.9 or newer** and npm (only on the machine that builds; the web server does not need Node).
- Internet access **during `npm install` and `npm run build`** (npm packages; fonts are fetched once at build time and bundled into `out/`).
  If the server is offline, build on another machine and copy `out/` over.
- Any static web server: nginx, Apache, IIS, Caddy, etc.

## Build

```bash
npm install
npm run typecheck
npm run build
```

Result: `out/` containing `index.html`, `404.html`, `favicon.svg` and `_next/static/...`.

To host under a sub-path (for example `http://entropytwo-web/hyperv-guide/`), build with the base path set:

```bash
NEXT_BASE_PATH=/hyperv-guide npm run build
```

and publish `out/` at that sub-path. Without `NEXT_BASE_PATH` the site expects to be served at the root of its own site/port.

## Host

Copy the **contents** of `out/` to a dedicated directory, for example `/var/www/hyperv-guide/` (Linux) or `C:\inetpub\hyperv-guide\` (Windows). Do not overwrite an existing site's document root.

### nginx (new server block or include; adjust port/name)

```nginx
server {
    listen 8080;
    server_name entropytwo-web;
    root /var/www/hyperv-guide;
    index index.html;
    location / {
        try_files $uri $uri/ $uri/index.html =404;
    }
}
```

Then `sudo nginx -t` and reload nginx.

### Apache

A `<VirtualHost>` or `Alias` pointing at the directory with `DirectoryIndex index.html` is sufficient.

### IIS

Create a new site or application pointing at the folder, with the Static Content role service installed and `index.html` as default document.

### Quick test without a web server

```bash
python3 -m http.server 8080 --directory out
```

## Verify

Open the URL, enter test hostnames, and confirm commands update, copy works, and settings survive a reload. Settings live only in each browser's `localStorage`.
