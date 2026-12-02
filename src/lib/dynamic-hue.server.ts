const HUE_STRIDE = 137;
const EPOCH = Temporal.PlainDate.from("1970-01-01");

export function getDailyHue(): number {
	const days = EPOCH.until(Temporal.Now.plainDateISO(), {
		largestUnit: "days",
	}).days;
	return (days * HUE_STRIDE) % 360;
}

export function getSecondsUntilNextHue(): number {
	const now = Temporal.Now.zonedDateTimeISO();
	const startOfTomorrow = now
		.toPlainDate()
		.add({ days: 1 })
		.toZonedDateTime(now.timeZoneId);

	return Math.ceil(startOfTomorrow.since(now).total({ unit: "seconds" }));
}
