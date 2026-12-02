import { requestCookies } from "./request-cookies";

export async function cookies() {
	const store = requestCookies.getStore();
	if (!store) {
		throw new Error("cookies() called outside of a request");
	}
	return {
		get(name: string) {
			const cookie = store.get(name);
			return cookie ? { name, value: cookie.value } : undefined;
		},
	};
}
