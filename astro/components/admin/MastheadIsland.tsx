import Masthead from "@/components/Organisms/Masthead/Masthead";
import { ToastProvider } from "@/components/Molecules/Toast/ToastProvider";

export default function MastheadIsland({
	isAuthenticated,
}: {
	isAuthenticated: boolean;
}) {
	return (
		<ToastProvider>
			<Masthead isAuthenticated={isAuthenticated} />
		</ToastProvider>
	);
}
