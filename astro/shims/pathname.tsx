import { createContext, type ReactNode } from "react";

export const PathnameContext = createContext("");

export function PathnameProvider({
	pathname,
	children,
}: {
	pathname: string;
	children: ReactNode;
}) {
	return <PathnameContext value={pathname}>{children}</PathnameContext>;
}
