# CLI handoff: build and host on entropytwo-web

Repository: https://github.com/entropytwo-ai/hyperv-upgrades (branch `main`)

This repo holds the complete source for a **static** web guide. A local agent on (or with shell access to) `entropytwo-web` builds it with Node.js and serves the `out/` folder with the existing web server. No backend, database or secrets are needed.

What was verified before handoff: the source builds and type-checks with the pinned versions, and the static output renders and substitutes custom values when served by a plain static server. Not verified: anything on `entropytwo-web` (it was unreachable from the publishing environment), and the Hyper-V/StarWind/Veeam procedure itself (never executed).

## Copy/paste prompt for the local agent

```text
Build and host the static web guide from https://github.com/entropytwo-ai/hyperv-upgrades (branch: main) on this LAN server, entropytwo-web.

Rules:
- Do NOT run any Hyper-V, failover-cluster, StarWind or Veeam command shown in the guide. The guide is reference text only.
- Do NOT overwrite, remove or reconfigure any existing website, virtual host, port binding or document root. Add a new, separate site.
- Ask me before installing system packages, opening firewall ports, or restarting a shared web server, and tell me exactly what you will change.
- No secrets are required; do not add any.

Steps:
1. Clone: git clone --branch main --depth 1 https://github.com/entropytwo-ai/hyperv-upgrades.git into a working directory you choose (not inside an existing site root). Read README.md, DEPLOY.md and this CLI_HANDOFF.md first.
2. Inspect this machine and report back before changing anything: OS and version; whether Node.js >= 20.9 and npm are installed; which web server(s) are installed and running (nginx, Apache, IIS, Caddy, other); their existing site configs, listening ports and document roots; and a free port or hostname/sub-path that does not collide with existing sites.
3. Build: npm install, then npm run typecheck, then npm run build. Confirm out/index.html exists. If hosting under a sub-path, build with NEXT_BASE_PATH set to that path (see DEPLOY.md). If Node.js is missing, propose the install method for this OS and wait for my approval.
4. Deploy: copy the contents of out/ to a new dedicated directory (for example /var/www/hyperv-guide or C:\inetpub\hyperv-guide) and add a new site/server block/alias for it using the existing web server, following DEPLOY.md. Validate the config (for example nginx -t) before reloading.
5. Verify from the LAN: fetch the new URL (HTTP 200), confirm the page title "Hyper-V Cluster Rolling Upgrade Guide" and that /_next/static assets load, and confirm the existing sites still respond as before.
6. Report: the final LAN URL, the files and config you added or changed, how to roll back (remove the new config + directory, reload), and how to update later (git pull, rebuild, recopy out/).
```

## Updating later

```bash
git pull
npm install
npm run build
# then recopy out/ to the site directory
```
