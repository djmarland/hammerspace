// PM2 config for the production environment (www.hammerspace.co.uk).
//
// This file lives in git for reference, but the copy that actually controls
// the running process is the one on the VPS at:
//   /var/www/www.hammerspace.co.uk/ecosystem.config.cjs
//
// scripts/vps-install.sh and scripts/vps-first-install.sh never overwrite
// ecosystem.config.cjs inside the install directory, so place this file
// there once during initial setup and it will be preserved across releases.
//
// Deploy layout (see scripts/package-release.sh and scripts/vps-install.sh):
// each release tarball unpacks flat into the install directory as:
//   <install-dir>/dist/              Astro build: dist/server/entry.mjs is the
//                                    Node server PM2 actually runs, and
//                                    dist/client holds the static assets
//   <install-dir>/prisma/            schema + migrations
//   <install-dir>/node_modules/      pruned prod deps, imported by the server
//                                    at runtime and used by
//                                    `npx prisma migrate deploy`
//   <install-dir>/package.json, package-lock.json, prisma.config.ts
//   <install-dir>/.env, ecosystem.config.cjs   (preserved across releases)
//
// Secrets and settings (DATABASE_PATH, AUTH_JWT_SECRET, etc.) come from
// /var/www/www.hammerspace.co.uk/.env, which the install scripts source
// into the shell before calling `pm2 start`/`pm2 restart`.
//
// PORT is hardcoded here (not left to .env) so prod is guaranteed to run on
// 3001 regardless of what's in that shared .env file, and can never
// accidentally collide with the beta app's port. This must stay in sync
// with the `upstream` port in deploy/nginx/www.hammerspace.co.uk.conf.
module.exports = {
	apps: [
		{
			name: "www-hammerspace",
			script: "dist/server/entry.mjs",
			cwd: "/var/www/www.hammerspace.co.uk",
			interpreter: "node",
			// Astro does not read .env itself; Node loads it here without
			// overriding anything already in the environment.
			node_args: "--env-file-if-exists=.env",
			instances: 1,
			exec_mode: "fork",
			autorestart: true,
			max_memory_restart: "300M",
			env: {
				HOST: "127.0.0.1",
				PORT: 3001,
			},
		},
	],
};
