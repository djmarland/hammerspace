import { useContext } from "react";
import { PathnameContext } from "./pathname";

export class NotFoundError extends Error {
	constructor() {
		super("NEXT_NOT_FOUND");
		this.name = "NotFoundError";
	}
}

export class RedirectError extends Error {
	url: string;

	constructor(url: string) {
		super(`NEXT_REDIRECT: ${url}`);
		this.name = "RedirectError";
		this.url = url;
	}
}

export function notFound(): never {
	throw new NotFoundError();
}

export function redirect(url: string): never {
	throw new RedirectError(url);
}

export function usePathname() {
	const pathname = useContext(PathnameContext);
	if (!pathname && typeof window !== "undefined") {
		return window.location.pathname;
	}
	return pathname;
}

export function useSearchParams() {
	if (typeof window === "undefined") return new URLSearchParams();
	return new URLSearchParams(window.location.search);
}

export function useRouter() {
	return {
		push(href: string) {
			location.assign(href);
		},
		replace(href: string) {
			location.replace(href);
		},
		refresh() {
			location.reload();
		},
		back() {
			history.back();
		},
		prefetch() {},
	};
}
