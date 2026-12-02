import type { ReactNode } from "react";
import { CloseIcon } from "@/components/Icons/CloseIcon.tsx";
import modal from "@/components/Molecules/Modal/Modal.module.css";
import {
	DEFAULT_WORDS_PER_MINUTE,
	calculateReadingMinutes,
} from "@/lib/reading-timer";
import styles from "./ReadingTime.module.css";

interface ReadingTimeStaticProps {
	wordCount: number;
	variant?: "meta" | "footer";
}

interface DialogProps {
	title: string;
	name: string;
	actions: ReactNode;
	children: ReactNode;
}

function Dialog({ title, name, actions, children }: DialogProps) {
	return (
		<dialog className={modal.dialog} aria-label={title} data-rt={name}>
			<div className={modal.titleBar}>
				<h2 className={modal.title}>{title}</h2>
				<button
					type="button"
					className="piko-button--tertiary"
					aria-label="Close"
					data-rt="dismiss"
				>
					<CloseIcon />
				</button>
			</div>
			<div className={modal.body}>{children}</div>
			<div className={modal.actionsBar}>{actions}</div>
		</dialog>
	);
}

/**
 * Server-rendered markup for the <reading-time> custom element
 * (src/lib/reading-time-element.ts), which upgrades it in the browser. Without
 * JS it shows the estimate at the default reading speed.
 */
export default function ReadingTimeStatic({
	wordCount,
	variant = "meta",
}: ReadingTimeStaticProps) {
	if (variant === "footer") {
		return (
			<reading-time data-variant="footer" data-wordcount={wordCount}>
				<div
					className={`${styles.footerAction} ${styles.toggle}`}
					data-rt="footer-action"
					hidden
				>
					<button type="button" className="piko-button" data-rt="footer-stop">
						Stop Reading Timer
					</button>
				</div>
				<Dialog
					title="Stop reading timer"
					name="stop-dialog"
					actions={
						<>
							<button type="button" data-rt="dismiss">
								Cancel
							</button>
							<button
								type="button"
								className="piko-button--primary"
								data-rt="save"
							>
								Save for next time
							</button>
						</>
					}
				>
					<div className={styles.dialogContent}>
						<p className={styles.timerStatus}>
							Elapsed time: <span data-rt="stop-elapsed">00:00:00</span>
						</p>
						<label className={styles.stackedField}>
							<span>Words per minute</span>
							<input type="number" min={1} step={1} data-rt="stop-speed" />
						</label>
					</div>
				</Dialog>
			</reading-time>
		);
	}

	return (
		<reading-time data-variant="meta" data-wordcount={wordCount}>
			<span className={styles.readingTime}>
				<span>{wordCount.toLocaleString()} words</span>
				<span> (</span>
				<button
					type="button"
					className={`piko-link ${styles.trigger}`}
					data-rt="open"
					disabled
				>
					<span data-rt="minutes">
						{calculateReadingMinutes(wordCount, DEFAULT_WORDS_PER_MINUTE)}
					</span>{" "}
					min read
				</button>
				<span>)</span>
			</span>
			<Dialog
				title="Reading speed"
				name="speed-dialog"
				actions={
					<>
						<button
							type="button"
							className={`piko-button--primary ${styles.toggle}`}
							data-rt="start"
						>
							Start Timer
						</button>
						<button
							type="button"
							className={`piko-button--primary ${styles.toggle}`}
							data-rt="stop"
							hidden
						>
							Stop Timer
						</button>
						<button type="button" data-rt="dismiss">
							Close
						</button>
					</>
				}
			>
				<div className={styles.dialogContent}>
					<label className={styles.speedField}>
						<span>Words read per minute</span>
						<input
							type="number"
							min={1}
							step={1}
							defaultValue={DEFAULT_WORDS_PER_MINUTE}
							data-rt="speed"
						/>
					</label>
					<p
						className={`${styles.timerStatus} ${styles.toggle}`}
						data-rt="running"
						hidden
					>
						Timer running: <span data-rt="elapsed">00:00:00</span>
					</p>
					<p
						className={`${styles.helperText} ${styles.toggle}`}
						data-rt="helper"
					>
						Don&apos;t know your reading speed?
						<br />
						Start a timer while reading this post. When finished, stop the timer
						to find your reading speed.
					</p>
				</div>
			</Dialog>
		</reading-time>
	);
}
