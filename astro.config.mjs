import { fileURLToPath } from "node:url";
import { defineConfig, passthroughImageService } from "astro/config";
import react from "@astrojs/react";
import node from "@astrojs/node";
import { Features } from "lightningcss";

// Asset uploads are limited to 10 MB; the extra covers multipart framing.
const ACTION_BODY_LIMIT_BYTES = 12 * 1024 * 1024;

const fromRoot = (path) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
	srcDir: "./astro",
	outDir: "./dist",
	output: "server",
	adapter: node({ mode: "standalone" }),
	image: { service: passthroughImageService() },
	integrations: [react()],
	server: { host: true, port: 4321 },
	security: {
		checkOrigin: false,
		actionBodySizeLimit: ACTION_BODY_LIMIT_BYTES,
	},
	vite: {
		css: {
			transformer: "lightningcss",
			lightningcss: {
				exclude: Features.Nesting | Features.LightDark,
			},
		},
		build: { cssMinify: "lightningcss" },
		resolve: {
			alias: [
				{
					find: /^@\/lib\/actions\/asset-actions$/,
					replacement: fromRoot("./astro/shims/asset-actions.ts"),
				},
				{ find: /^@\/(.*)$/, replacement: `${fromRoot("./src")}/$1` },
				{
					find: /^next\/headers$/,
					replacement: fromRoot("./astro/shims/next-headers.ts"),
				},
				{
					find: /^next\/cache$/,
					replacement: fromRoot("./astro/shims/next-cache.ts"),
				},
				{
					find: /^next\/navigation$/,
					replacement: fromRoot("./astro/shims/next-navigation.ts"),
				},
			],
		},
		ssr: {
			external: ["better-sqlite3", "@prisma/adapter-better-sqlite3"],
		},
	},
});
