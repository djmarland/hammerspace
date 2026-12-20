import { HtmlValidate } from "html-validate";
import { optimizedImageFilenames, renderMarkdown } from "@/lib/markdown";

export type HtmlValidationMessage = {
	ruleId: string;
	message: string;
	excerpt: string;
};

const validator = new HtmlValidate({
	extends: ["html-validate:standard"],
});

function enclosingTag(html: string, from: number, to: number) {
	const open = html.lastIndexOf("<", from);
	const close = html.indexOf(">", Math.max(to - 1, from));
	const insideTag =
		open !== -1 &&
		close !== -1 &&
		!html.slice(open, from).includes(">") &&
		!html.slice(to, close).includes("<");
	return insideTag ? [open, close + 1] : [from, Math.max(to, from + 1)];
}

async function validate(
	html: string,
	[start, end]: [number, number] = [0, html.length],
): Promise<HtmlValidationMessage[]> {
	const report = await validator.validateString(html);
	const messages = report.results.flatMap((result) => result.messages);
	const inRange = messages.filter(
		({ offset }) => offset >= start && offset < end,
	);
	return (inRange.length ? inRange : messages).map(
		({ ruleId, message, offset, size }) => {
			const [from, to] = enclosingTag(html, offset, offset + size);
			return {
				ruleId,
				message,
				excerpt: html.slice(
					Math.min(Math.max(from, start), end),
					Math.min(Math.max(to, start), end),
				),
			};
		},
	);
}

export function validateDocument(html: string) {
	return validate(html);
}

const POST_DOCUMENT_START =
	'<!doctype html><html lang="en"><head><title>x</title></head><body><main><article>';
const POST_DOCUMENT_END = "</article></main></body></html>";

export function validatePostContent(markdown: string) {
	const imageDimensions = Object.fromEntries(
		optimizedImageFilenames(markdown).map((filename) => [
			filename,
			{ width: 1200, height: 800 },
		]),
	);
	const rendered = renderMarkdown(markdown, {
		optimizeImages: true,
		imageDimensions,
	});
	const start = POST_DOCUMENT_START.length;
	return validate(`${POST_DOCUMENT_START}${rendered}${POST_DOCUMENT_END}`, [
		start,
		start + rendered.length,
	]);
}
