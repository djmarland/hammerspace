import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const config = [
	...nextCoreWebVitals,
	...nextTypescript,
	{
		ignores: [".next/", ".astro/", "build/", "dist/"],
	},
	{
		rules: {
			"@next/next/no-html-link-for-pages": "off",
			"@next/next/no-img-element": "off",
		},
	},
];

export default config;
