import { dismissBlockingModals, isExcludedFromConversation } from "./modalUtils";

export function prepareGeminiPage(): void {
  dismissBlockingModals();
}

export function getGeminiConversationTitle(): string {
  const active =
    document.querySelector<HTMLElement>(
      ".conversation-title, [data-conversation-title], nav [aria-current], .selected-conversation"
    )?.textContent?.trim() ??
    document.querySelector<HTMLElement>("h1")?.textContent?.trim();

  if (active && active.length > 0 && !/^gemini$/i.test(active)) {
    return active;
  }

  return (
    document.title.replace(/\s*[-–|]\s*Gemini.*$/i, "").trim() || "Gemini Conversation"
  );
}

export function getGeminiMessageElements(): HTMLElement[] {
  prepareGeminiPage();

  const selectors = [
    "user-query",
    "model-response",
    "[data-test-id='user-query']",
    "[data-test-id='model-response']",
    "[data-message-id]",
  ];

  const results: HTMLElement[] = [];

  for (const selector of selectors) {
    const found = Array.from(
      document.querySelectorAll<HTMLElement>(
        selector
      )
    ).filter(
      (el) =>
        !isExcludedFromConversation(el)
    );

    results.push(...found);
  }

  return sortByDocumentOrder(
    dedupeElements(results)
  );
}
export function findGeminiMessageContent(node: HTMLElement): HTMLElement | null {
  const inner =
    node.querySelector<HTMLElement>(".markdown") ??
    node.querySelector<HTMLElement>(".model-response-text") ??
    node.querySelector<HTMLElement>(".query-text") ??
    node.querySelector<HTMLElement>(".response-content") ??
    node.querySelector<HTMLElement>("message-content") ??
    node;

  if (
  inner &&
  !isExcludedFromConversation(inner)
) {
  return inner;
}

const firstTextContainer =
  node.querySelector<HTMLElement>(
    "div, article, section"
  );

return firstTextContainer ?? null;
}

export function countGeminiMessages(): number {
  return getGeminiMessageElements().length;
}

export function findGeminiScrollContainer(): HTMLElement {
  const messages = getGeminiMessageElements();
  const candidates = new Map<HTMLElement, number>();

  for (const msg of messages) {
    let el: HTMLElement | null = msg.parentElement;
    let depth = 0;
    while (el && depth < 20) {
      const style = window.getComputedStyle(el);
      const scrollable =
        (style.overflowY === "auto" || style.overflowY === "scroll") &&
        el.scrollHeight > el.clientHeight + 8;
      if (scrollable) {
        candidates.set(el, (candidates.get(el) ?? 0) + 1);
      }
      el = el.parentElement;
      depth++;
    }
  }

  let best: HTMLElement | null = null;
  let bestScore = -1;
  for (const [el, count] of candidates) {
    const score = count * 1000 + el.scrollHeight;
    if (score > bestScore) {
      bestScore = score;
      best = el;
    }
  }

  if (best) return best;

  const main = document.querySelector<HTMLElement>("main");
  if (main && main.scrollHeight > main.clientHeight + 8) return main;

  return document.documentElement;
}

function dedupeElements(nodes: HTMLElement[]): HTMLElement[] {
  const seen = new Set<HTMLElement>();
  const out: HTMLElement[] = [];
  for (const n of nodes) {
    if (seen.has(n)) continue;
    seen.add(n);
    out.push(n);
  }
  return out;
}

function sortByDocumentOrder(elements: HTMLElement[]): HTMLElement[] {
  return elements.sort((a, b) => {
    const pos = a.compareDocumentPosition(b);
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  });
}
