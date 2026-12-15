# PortMotif
PortMotif

## Cloudflare Pages

This repository serves the static buyer website. Connect the GitHub repository to Cloudflare **Pages** using Git integration.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Leave blank (repository root) |
| Build command | Leave blank |
| Build output directory | `dist` |

No local build or secrets are needed. Serve locally with `python3 -m http.server 3000 --directory dist`. Edit public files in `dist/` and push to main to trigger deployment. Pages also compiles the two routes in `functions/` to return HTTP 404 for retired pages even during asset cache retention. Keep `dist/_routes.json` restricted to those paths so all other requests remain static.

The canonical origin for search, sitemap and AI-readable files is `https://portmotif.com`. Domain binding is a separate Pages setup step. Verify the homepage, category pages, PDF catalog, quote draft and 404 response after deployment. The inquiry form prepares an email for the buyer to send in their mail client. It has no server-side delivery service.
