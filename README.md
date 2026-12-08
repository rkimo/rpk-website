# rikkikimacovich.ca

The code for my personal site, [rikkikimacovich.ca](https://rikkikimacovich.ca).

Plain HTML, CSS and a little JavaScript, served by Cloudflare. No framework and no build step.

## What's here

- `index.html`, `style.css`, `site.js`: the home page, shared styles, and the click-to-enlarge image overlay
- `curio/`: the Curio case study
- `siplo/`, `bratus/`, `nodesart/`: project pages
- `worker/`: the Cloudflare Worker behind "Recent thoughts" (below)
- `llms.txt`, `sitemap.xml`, `robots.txt`: for search engines and AI tools

## Recent thoughts

The home page shows a couple of my recent posts from X. Once a day, a Cloudflare Worker ([`worker/index.js`](worker/index.js)) asks X for any new posts and saves them in Workers KV. When someone loads the home page, the Worker picks which ones to show using [`worker/rules.json`](worker/rules.json) (a minimum length, plus posts to pin or hide) and writes them into the page with HTMLRewriter.

X charges for each post it returns, so the daily check only asks for posts newer than the last one it saw. If the X token isn't set, nothing is fetched and the section stays hidden.

## Deploying

`./deploy.sh` copies the public files into `dist/`, leaving out notes, drafts and setup files, then deploys with Wrangler. The Worker, custom domain and daily schedule are set in [`wrangler.jsonc`](wrangler.jsonc). The X token is a Worker secret (`npx wrangler secret put X_BEARER_TOKEN`), so it isn't in this repo.
