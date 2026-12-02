import { AsyncLocalStorage } from "node:async_hooks";
import type { AstroCookies } from "astro";

export const requestCookies = new AsyncLocalStorage<AstroCookies>();
