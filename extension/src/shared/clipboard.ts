/**
 * Optional clipboard helper — export never depends on this succeeding.
 */
export async function tryCopyToClipboard(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.warn("[ACE] Clipboard unavailable:", err);
    return false;
  }
}
