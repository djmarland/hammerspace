import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import localFont from "next/font/local";
import { cx } from "@/components/cx";
import { site } from "@/lib/site";
import "@/styles/globals.css";
import "@/styles/syntax-theme.css";

const firaSans = localFont({
	src: [
		{
			path: "../fonts/fira-sans/fira-sans-latin-300-normal.woff2",
			weight: "300",
			style: "normal",
		},
		{
			path: "../fonts/fira-sans/fira-sans-latin-400-normal.woff2",
			weight: "400",
			style: "normal",
		},
		{
			path: "../fonts/fira-sans/fira-sans-latin-700-normal.woff2",
			weight: "700",
			style: "normal",
		},
	],
	variable: "--piko-font-sans",
});

// The less common faces of the same family: next/font preloads all of a call's
// files or none, so these are separate to be fetched only when used.
const firaSansExtra = localFont({
	src: [
		{
			path: "../fonts/fira-sans/fira-sans-latin-400-italic.woff2",
			weight: "400",
			style: "italic",
		},
		{
			path: "../fonts/fira-sans/fira-sans-latin-500-normal.woff2",
			weight: "500",
			style: "normal",
		},
		{
			path: "../fonts/fira-sans/fira-sans-latin-600-normal.woff2",
			weight: "600",
			style: "normal",
		},
		{
			path: "../fonts/fira-sans/fira-sans-latin-700-italic.woff2",
			weight: "700",
			style: "italic",
		},
	],
	declarations: [{ prop: "font-family", value: "firaSans" }],
	preload: false,
	adjustFontFallback: false,
	variable: "--piko-font-sans-extra",
});

export const metadata: Metadata = {
	metadataBase: new URL(site.url),
	title: "Hammerspace",
	description: site.description,
	openGraph: { siteName: site.name, description: site.description },
	twitter: { card: "summary" },
	// Send the full page URL to HTTPS sites we link to (browsers default to
	// just the origin), so they can see which post sent a visitor their way.
	referrer: "no-referrer-when-downgrade",
	icons: {
		// favicon.ico must declare a fixed size, or Chrome prefers it over the SVG.
		icon: [
			{ url: "/favicon.ico", sizes: "32x32" },
			{ url: "/icon.svg", type: "image/svg+xml" },
		],
		apple: "/apple-touch-icon.png",
	},
	alternates: {
		types: {
			"application/rss+xml": [{ url: "/feed.xml", title: "RSS" }],
		},
	},
	other: {
		"text-scale": "scale",
	},
};

export const viewport: Viewport = {
	width: "device-width",
};

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en" className={cx(firaSans.variable, firaSansExtra.variable)}>
			<head>
				{/* eslint-disable-next-line @next/next/no-css-tags -- /hue.css is a dynamic route handler with its own daily cache, so it can't be imported */}
				<link rel="stylesheet" href="/hue.css" />
			</head>
			<body data-syntax-theme="github">
				<Script
					type="module"
					src="https://cdn.jsdelivr.net/npm/microlighter@2.1.0/dist/microlighter.min.js"
					strategy="afterInteractive"
				/>
				{children}
			</body>
		</html>
	);
}
