import {
	buildLocalStorageKey,
	readLocalStorage,
	writeLocalStorage,
} from "./local-storage";
import {
	DEFAULT_WORDS_PER_MINUTE,
	READING_SPEED_STORAGE_KEY,
	calculateReadingMinutes,
	calculateWordsPerMinute,
	formatDuration,
	normalizeWordsPerMinute,
	readingSpeedStore,
	readingTimerStore,
	setReadingSpeed,
	startReadingTimer,
	stopReadingTimer,
} from "./reading-timer";

function loadSavedSpeed() {
	const stored = readLocalStorage<number>(READING_SPEED_STORAGE_KEY);
	setReadingSpeed(
		normalizeWordsPerMinute(Number(stored ?? DEFAULT_WORDS_PER_MINUTE)),
	);
}

function saveSpeed(wordsPerMinute: number) {
	setReadingSpeed(wordsPerMinute);
	writeLocalStorage(READING_SPEED_STORAGE_KEY, wordsPerMinute, {
		savedAt: new Date().toISOString(),
	});
}

function finishTimer(): number | null {
	const current = readingTimerStore.getSnapshot();
	if (!current.isRunning || current.startedAt === null) {
		return null;
	}
	stopReadingTimer();
	return readingTimerStore.getSnapshot().elapsedMs;
}

/**
 * Enhances server-rendered markup (see ReadingTimeStatic). All instances on a
 * page share the module-level speed and timer stores, so they stay in sync
 * with each other, and a `storage` listener keeps them in sync across tabs.
 */
export class ReadingTimeElement extends HTMLElement {
	#abort: AbortController | null = null;
	#unsubscribe: Array<() => void> = [];
	#tick: number | null = null;
	#dialogs: HTMLDialogElement[] = [];

	connectedCallback() {
		this.#abort?.abort();
		const abort = new AbortController();
		this.#abort = abort;
		const { signal } = abort;

		const ref = <T extends HTMLElement>(name: string) =>
			this.querySelector<T>(`[data-rt="${name}"]`);
		const footer = this.dataset.variant === "footer";

		const open = ref<HTMLButtonElement>("open");
		const minutes = ref("minutes");
		const speedInput = ref<HTMLInputElement>("speed");
		const speedDialog = ref<HTMLDialogElement>("speed-dialog");
		const startButton = ref("start");
		const stopButton = ref("stop");
		const running = ref("running");
		const helper = ref("helper");
		const elapsed = ref("elapsed");
		const footerAction = ref("footer-action");
		const footerStop = ref("footer-stop");
		const stopDialog = ref<HTMLDialogElement>("stop-dialog");
		const stopSpeed = ref<HTMLInputElement>("stop-speed");
		const stopElapsed = ref("stop-elapsed");
		const save = ref("save");

		this.#dialogs = [speedDialog, stopDialog].filter(
			(dialog): dialog is HTMLDialogElement => dialog !== null,
		);
		// Dialogs live at the end of <body> so they don't inherit styles from
		// wherever the element sits.
		for (const dialog of this.#dialogs) {
			document.body.append(dialog);
			dialog.addEventListener(
				"click",
				(event) => {
					const target = event.target as HTMLElement;
					if (target.closest('[data-rt="dismiss"]')) {
						dialog.close();
					}
				},
				{ signal },
			);
		}

		const wordCount = () =>
			Number(
				this.closest<HTMLElement>("article[data-wordcount]")?.dataset
					.wordcount ??
					this.dataset.wordcount ??
					0,
			);

		const setValue = (input: HTMLInputElement | null, value: number) => {
			if (input && document.activeElement !== input) {
				input.value = String(value);
			}
		};

		const renderSpeed = () => {
			const wpm = readingSpeedStore.getSnapshot();
			if (minutes) {
				minutes.textContent = String(calculateReadingMinutes(wordCount(), wpm));
			}
			setValue(speedInput, wpm);
			setValue(stopSpeed, wpm);
		};

		const renderTimer = () => {
			const state = readingTimerStore.getSnapshot();
			const elapsedMs = state.isRunning
				? Date.now() - (state.startedAt ?? Date.now())
				: state.elapsedMs;
			const text = formatDuration(elapsedMs);
			if (elapsed) elapsed.textContent = text;
			if (stopElapsed) stopElapsed.textContent = text;
		};

		const renderTimerState = () => {
			const { isRunning } = readingTimerStore.getSnapshot();
			if (startButton) startButton.hidden = isRunning;
			if (stopButton) stopButton.hidden = !isRunning;
			if (running) running.hidden = !isRunning;
			if (helper) helper.hidden = isRunning;
			if (footerAction) footerAction.hidden = !isRunning;
			renderTimer();
			if (isRunning && this.#tick === null) {
				this.#tick = window.setInterval(renderTimer, 250);
			} else if (!isRunning && this.#tick !== null) {
				window.clearInterval(this.#tick);
				this.#tick = null;
			}
		};

		const openStopDialog = () => {
			const elapsedMs =
				finishTimer() ?? readingTimerStore.getSnapshot().elapsedMs;
			if (stopSpeed) {
				stopSpeed.value = String(
					calculateWordsPerMinute(wordCount(), elapsedMs),
				);
			}
			speedDialog?.close();
			stopDialog?.showModal();
		};

		loadSavedSpeed();
		renderSpeed();
		renderTimerState();
		this.#unsubscribe = [
			readingSpeedStore.subscribe(renderSpeed),
			readingTimerStore.subscribe(renderTimerState),
		];

		if (open) {
			open.disabled = false;
			open.addEventListener("click", () => speedDialog?.showModal(), {
				signal,
			});
		}
		speedInput?.addEventListener(
			"input",
			() => {
				const value = Number.parseInt(speedInput.value, 10);
				if (value >= 1) {
					saveSpeed(value);
				}
			},
			{ signal },
		);
		speedInput?.addEventListener(
			"change",
			() => {
				saveSpeed(
					normalizeWordsPerMinute(Number.parseInt(speedInput.value || "0", 10)),
				);
				speedInput.value = String(readingSpeedStore.getSnapshot());
			},
			{ signal },
		);
		startButton?.addEventListener(
			"click",
			() => {
				startReadingTimer();
				speedDialog?.close();
			},
			{ signal },
		);
		stopButton?.addEventListener(
			"click",
			() => {
				finishTimer();
				speedDialog?.close();
			},
			{ signal },
		);
		if (footer) {
			footerStop?.addEventListener("click", openStopDialog, { signal });
			save?.addEventListener(
				"click",
				() => {
					finishTimer();
					const next = normalizeWordsPerMinute(
						Number.parseInt(stopSpeed?.value ?? "", 10),
					);
					saveSpeed(next);
					if (stopSpeed) stopSpeed.value = String(next);
					stopDialog?.close();
				},
				{ signal },
			);
		}
	}

	disconnectedCallback() {
		this.#abort?.abort();
		this.#abort = null;
		for (const unsubscribe of this.#unsubscribe) unsubscribe();
		this.#unsubscribe = [];
		if (this.#tick !== null) {
			window.clearInterval(this.#tick);
			this.#tick = null;
		}
		for (const dialog of this.#dialogs) dialog.remove();
	}
}

const storageKey = buildLocalStorageKey(READING_SPEED_STORAGE_KEY);

window.addEventListener("storage", (event) => {
	if (event.key === null || event.key === storageKey) {
		loadSavedSpeed();
	}
});

if (!customElements.get("reading-time")) {
	customElements.define("reading-time", ReadingTimeElement);
}
