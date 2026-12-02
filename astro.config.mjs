import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import node from "@astrojs/node";
import { Features } from "lightningcss";

const fromRoot = (path) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
	srcDir: "./astro",
	outDir: "./dist",
	output: "server",
	adapter: node({ mode: "standalone" }),
	integrations: [react()],
	server: { host: true, port: 4321 },
	security: { checkOrigin: false },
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
				{ find: /^@\/(.*)$/, replacement: `${fromRoot("./src")}/$1` },
				{
					find: /^next\/headers$/,
					replacement: fromRoot("./astro/shims/next-headers.ts"),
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
