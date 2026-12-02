import { actions } from "astro:actions";
import type { AssetFormActionState } from "@/lib/asset-form-actions";

let queue: Promise<unknown> = Promise.resolve();

// Next runs Server Actions one at a time, and AssetLibraryModal relies on
// that to list assets only after an upload or delete has finished.
function enqueue<T>(task: () => Promise<T>): Promise<T> {
	const result = queue.then(task, task);
	queue = result.catch(() => undefined);
	return result;
}

export function createAssetAction(
	_prevState: AssetFormActionState,
	formData: FormData,
): Promise<AssetFormActionState> {
	return enqueue(async () => {
		const { data, error } = await actions.createAsset(formData);
		return error ? { message: error.message } : data;
	});
}

export function updateAssetMetaAction(
	id: string,
	values: { title: string; alt: string },
): Promise<AssetFormActionState> {
	return enqueue(async () => {
		const { data, error } = await actions.updateAsset({ id, ...values });
		return error ? { message: error.message } : data;
	});
}

export function deleteAssetAction(id: string): Promise<void> {
	return enqueue(async () => {
		const { error } = await actions.deleteAsset({ id });
		if (error) throw error;
	});
}

export function listAssetsAction() {
	return enqueue(async () => {
		const { data, error } = await actions.listAssets();
		if (error) throw error;
		return data;
	});
}
