import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import astro from "eslint-plugin-astro";
import globals from "globals";

export default defineConfig(
	{ ignores: [".astro/", "build/", "dist/", "src/generated/"] },
	js.configs.recommended,
	tseslint.configs.recommended,
	astro.configs.recommended,
	{
		files: ["**/*.{ts,tsx}"],
		...reactHooks.configs.flat["recommended-latest"],
	},
	{
		languageOptions: {
			globals: { ...globals.browser, ...globals.node },
		},
	},
);
