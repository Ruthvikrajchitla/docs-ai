import { ExportAbortedError } from "./scrollLoader";

export function checkAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new ExportAbortedError();
}

export async function sleepAbortable(
  ms: number,
  signal?: AbortSignal
): Promise<void> {
  checkAborted(signal);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new ExportAbortedError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
