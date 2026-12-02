import { defineConfig, passthroughImageService } from "astro/config";
import react from "@astrojs/react";
import node from "@astrojs/node";
import babel from "@rolldown/plugin-babel";
import { Features } from "lightningcss";

// Asset uploads are limited to 10 MB; the extra covers multipart framing.
const ACTION_BODY_LIMIT_BYTES = 12 * 1024 * 1024;

export default defineConfig({
	output: "server",
	adapter: node({ mode: "standalone" }),
	image: { service: passthroughImageService() },
	integrations: [react()],
	security: {
		checkOrigin: false,
		actionBodySizeLimit: ACTION_BODY_LIMIT_BYTES,
	},
	vite: {
		plugins: [
			babel({
				include: /\.[jt]sx$/,
				exclude: /node_modules/,
				plugins: ["babel-plugin-react-compiler"],
			}),
		],
		css: {
			transformer: "lightningcss",
			lightningcss: {
				exclude: Features.Nesting | Features.LightDark,
			},
		},
		build: { cssMinify: "lightningcss" },
		ssr: {
			external: ["better-sqlite3", "@prisma/adapter-better-sqlite3"],
		},
	},
});
