#!/bin/sh
# Publish the site to rikkikimacovich.ca.
# Copies the public files into dist/ (leaving out notes, drafts and setup files), then deploys.
set -e
cd "$(dirname "$0")"
rsync -a --delete --delete-excluded \
  --exclude '_*' --exclude '.*' --exclude '*.md' --exclude 'writing' \
  --exclude 'dist' --exclude 'worker' --exclude 'node_modules' \
  --exclude 'wrangler.jsonc' --exclude 'deploy.sh' \
  ./ dist/
npx -y wrangler deploy
