const MODAL_SELECTORS = '[role="dialog"], [aria-modal="true"]';

export function isInsideModal(element: Element | null): boolean {
  if (!element) return false;
  return !!element.closest(MODAL_SELECTORS);
}

export function isExcludedFromConversation(element: Element): boolean {
  if (isInsideModal(element)) return true;
  const tag = element.tagName.toLowerCase();
  if (tag === "nav" || tag === "aside" || tag === "header" || tag === "footer") {
    return true;
  }
  if (element.closest("#ace-export-root")) return true;
  if (element.closest("form, textarea, input[type='text']")) return true;
  return false;
}

/**
 * Closes ChatGPT share dialogs and other blocking modals before export.
 */
export function dismissBlockingModals(): number {
  let closed = 0;
  const dialogs = document.querySelectorAll<HTMLElement>(MODAL_SELECTORS);

  for (const dialog of dialogs) {
    const closeBtn = dialog.querySelector<HTMLElement>(
      'button[aria-label*="Close" i], button[aria-label*="close" i], button[data-testid*="close" i], button[aria-label*="Dismiss" i]'
    );
    if (closeBtn) {
      closeBtn.click();
      closed++;
      continue;
    }
    const xBtn = Array.from(dialog.querySelectorAll("button")).find((b) => {
      const label = (b.getAttribute("aria-label") ?? b.textContent ?? "").trim();
      return label === "" && b.querySelector("svg");
    });
    if (xBtn) {
      xBtn.click();
      closed++;
    }
  }

  if (closed === 0 && dialogs.length > 0) {
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true })
    );
  }

  return closed;
}

export function excludeElements(root: ParentNode): void {
  root.querySelectorAll(MODAL_SELECTORS).forEach((el) => el.remove());
}
