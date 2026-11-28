# Hyper-V Cluster Rolling Upgrade Guide (customizable web page)

A single-page, fully static web guide for a **two-node Hyper-V failover cluster rolling upgrade from Windows Server 2016 to 2019**, with **StarWind VSAN** storage and **Veeam** backup/replication.

You enter your own values (node hostnames, cluster name, sync interface alias, backup path) and every phase, prose line and PowerShell snippet is rendered with them. Settings and checklist progress are stored only in the browser (`localStorage`) and can be reset.

> **Draft operational guide.** Not endorsed by Microsoft, StarWind or Veeam. No zero-downtime guarantee. The page **never executes commands**; it only renders text with copy buttons. Validate the procedure in a lab before using it in production.

## Verification scope (read this)

| What | Status |
|---|---|
| Page builds (`npm run build`, TypeScript check) | Verified on the publishing machine with the pinned versions in `package.json` |
| Static `out/` served by a plain static server renders and substitutes custom values (no leftover defaults, apostrophes escaped as `''` in single-quoted PowerShell strings) | Verified on the publishing machine |
| Deployment to `entropytwo-web` | **Not done** - the LAN host was not reachable from the publishing environment. See `CLI_HANDOFF.md`. |
| The Hyper-V / StarWind / Veeam procedure itself | **Not executed or lab-tested** by the author. Treat it as reviewed draft guidance. |
| Citations | Links to Microsoft Learn, StarWind and Veeam docs are embedded in the page and listed in `SOURCES.md`; re-check them against your product versions. |

Known limitations of the page:
- The default cluster name `Cluster_Name` is intentionally rejected (underscore, placeholder). Commands stay hidden until you enter your real cluster name.
- The **Cleanup cutoff date** field is validated and saved, but no rendered content uses it any more: the draft's date-based `Snapshots Cache` deletion was replaced with inspection-first checkpoint guidance.

## Repository layout

```
app/                  layout.tsx, page.tsx, globals.css
components/guide/     guide-app.tsx (all phase content), guide-context.tsx (settings + localStorage),
                      settings-panel.tsx, phase-nav.tsx, ui-blocks.tsx (Cmd/Gate/CopyBtn blocks)
lib/validation.ts     input validators, psQuote() single-quote escaping, clipboard copy with fallback
public/favicon.svg
next.config.mjs       output: 'export' (static site written to ./out)
DEPLOY.md             build + static hosting instructions
CLI_HANDOFF.md        prompt for a local agent to build/deploy on entropytwo-web
SOURCES.md            primary documentation cited in the guide
```

## Architecture

- Static site only: no backend, database, API keys, analytics or accounts.
- Built with a React-based static site generator (Next.js `output: 'export'`) and Tailwind CSS. The build output in `out/` is plain HTML/CSS/JS.
- Fonts are downloaded **at build time** and self-hosted in `out/`; the finished site makes no runtime requests to external CDNs.
- User input is validated (NetBIOS-style hostnames, no control characters, backticks or `$(` in alias/path) and always interpolated as PowerShell single-quoted literals with embedded `'` doubled.
- Copy buttons use `navigator.clipboard` with an `execCommand` fallback, so copy also works over plain `http://` on a LAN.

## Build quick start

```bash
npm install          # Node.js >= 20.9 required
npm run typecheck
npm run build        # writes ./out
python3 -m http.server 8080 --directory out   # local preview at http://localhost:8080/
```

The built static site (`out/`) is **not committed** (it contains binary font files); build it locally with `npm run build`. See `DEPLOY.md` for hosting on a LAN web server.
