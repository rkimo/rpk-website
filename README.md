# rikkikimacovich.ca

The code for my personal site, [rikkikimacovich.ca](https://rikkikimacovich.ca).

Plain HTML, CSS and a little JavaScript, served by Cloudflare. No framework and no build step.

## What's here

- `index.html`, `style.css`, `site.js`: the home page, shared styles, and the click-to-enlarge image overlay
- `curio/`: the Curio case study
- `siplo/`, `bratus/`, `nodesart/`: project pages
- `llms.txt`, `sitemap.xml`, `robots.txt`: for search engines and AI tools

## Deploying

`./deploy.sh` copies the public files into `dist/`, leaving out notes, drafts and setup files, then deploys with Wrangler. The custom domain is set in [`wrangler.jsonc`](wrangler.jsonc).
