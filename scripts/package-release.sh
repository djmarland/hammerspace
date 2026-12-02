#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 ]]; then
	echo "Usage: $0 <release-name> <output-dir>" >&2
	exit 1
fi

release_name="$1"
output_dir="$2"

if [[ ! -f dist/server/entry.mjs ]]; then
	echo "Astro build output not found at dist/server/entry.mjs. Run npm run build first." >&2
	exit 1
fi

if [[ ! -d dist/client ]]; then
	echo "Astro client build output not found at dist/client. Run npm run build first." >&2
	exit 1
fi

if [[ ! -d node_modules ]]; then
	echo "node_modules not found. Run npm ci first." >&2
	exit 1
fi

rm -rf "$output_dir"
mkdir -p "$output_dir"

# `astro build` produces dist/server (the Node server, entry.mjs) and
# dist/client (static assets, including everything copied from public/). The
# server finds dist/client relative to itself, so dist/ ships as-is.
cp -R dist "$output_dir/dist"

cp -R prisma "$output_dir/prisma"
cp package.json package-lock.json "$output_dir/"
cp prisma.config.ts "$output_dir/"

# The server bundle imports its dependencies (react, the Prisma runtime,
# better-sqlite3 and so on) from node_modules at runtime, and `prisma migrate
# deploy` needs the prisma CLI from it too. The generated Prisma client is
# bundled into dist/server, so src/generated isn't shipped. node_modules is
# expected to be the production-only tree (npm prune --omit=dev), keeping the
# compiled better-sqlite3 binary from the install.
cp -R node_modules "$output_dir/node_modules"

mkdir -p "$output_dir/scripts"
cp scripts/vps-install.sh scripts/vps-first-install.sh scripts/vps-deploy.sh scripts/create-initial-admin.ts scripts/migrate-postgres-to-sqlite.ts "$output_dir/scripts/"
chmod +x "$output_dir/scripts/vps-install.sh" "$output_dir/scripts/vps-first-install.sh" "$output_dir/scripts/vps-deploy.sh"

cat > "$output_dir/.release-info" <<EOF
release=${release_name}
created_at=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
EOF

tar -czf "${release_name}.tar.gz" -C "$(dirname "$output_dir")" "$(basename "$output_dir")"
