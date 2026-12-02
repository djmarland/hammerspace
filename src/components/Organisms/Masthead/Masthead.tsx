import { cx } from "@/components/cx";
import Logo from "@/components/Atoms/Logo/Logo";
import LogoutButton from "@/components/Organisms/LogoutButton/LogoutButton";
import styles from "./Masthead.module.css";
import AssetLibraryModal from "@/components/Admin/AssetLibrary/AssetLibraryModal.tsx";

export default function Masthead({
	isAuthenticated,
}: {
	isAuthenticated: boolean;
}) {
	return (
		<header className={styles.masthead}>
			<div className={cx("piko-page-container", styles.masthead__container)}>
				<div>
					<a href="/">
						<Logo />
					</a>
				</div>
				{isAuthenticated && (
					<nav>
						<ul className={styles.masthead__nav}>
							<li>
								<a href="/admin/posts/new">New Post</a>
							</li>
							<li>
								<a href="/admin/posts">Posts</a>
							</li>
							<li>
								<AssetLibraryModal
									triggerLabel="Assets"
									triggerClassName="piko-link"
								/>
							</li>
							<li>
								<LogoutButton />
							</li>
						</ul>
					</nav>
				)}
			</div>
		</header>
	);
}
