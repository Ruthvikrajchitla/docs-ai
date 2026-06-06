 import { dismissBlockingModals, isExcludedFromConversation, isInsideModal } from "./modalUtils";



const MESSAGE_SELECTOR = "[data-message-author-role]";

const ROLE_VALUES = new Set(["user", "assistant", "system"]);



export function prepareChatGPTPage(): void {

  dismissBlockingModals();

}



export function getChatGPTConversationRoot(): HTMLElement {

  prepareChatGPTPage();



  const messages = getChatGPTMessageElements();

  if (messages.length === 0) {

    const main = document.querySelector<HTMLElement>("main");

    if (main && !isInsideModal(main)) return main;

    return document.body;

  }



  let best: HTMLElement | null = null;

  let bestCount = 0;



  const ancestorCounts = new Map<HTMLElement, number>();

  for (const msg of messages) {

    let el: HTMLElement | null = msg.parentElement;

    let depth = 0;

    while (el && depth < 25) {

      if (el === document.body || el === document.documentElement) break;

      if (!isInsideModal(el)) {

        ancestorCounts.set(el, (ancestorCounts.get(el) ?? 0) + 1);

      }

      el = el.parentElement;

      depth++;

    }

  }



  for (const [el, count] of ancestorCounts) {

    if (count > bestCount) {

      bestCount = count;

      best = el;

    }

  }



  if (best) return best;



  const main = document.querySelector<HTMLElement>("main");

  return main ?? document.body;

}



export function getChatGPTMessageElements(): HTMLElement[] {

  const found = new Map<string, HTMLElement>();



  document.querySelectorAll<HTMLElement>(MESSAGE_SELECTOR).forEach((el) => {

    if (isExcludedFromConversation(el)) return;

    const role = el.getAttribute("data-message-author-role");

    if (!role || !ROLE_VALUES.has(role)) return;



    const turn =

      el.closest<HTMLElement>("[data-testid^='conversation-turn']") ??

      el.closest<HTMLElement>("article") ??

      el;



    if (isExcludedFromConversation(turn)) return;



    const key =

      turn.getAttribute("data-testid") ??

      turn.getAttribute("data-message-id") ??

      `${role}-${found.size}`;

    if (!found.has(key)) found.set(key, turn);

  });



  if (found.size > 0) {

    return sortByDocumentOrder(Array.from(found.values()));

  }



  const fallback = document.querySelectorAll<HTMLElement>(

    "article[data-testid^='conversation-turn'], [data-testid^='conversation-turn-']"

  );

  const articles: HTMLElement[] = [];

  fallback.forEach((el) => {

    if (!isExcludedFromConversation(el)) articles.push(el);

  });

  if (articles.length > 0) return sortByDocumentOrder(articles);



  return [];

}



export function countChatGPTMessages(): number {

  return getChatGPTMessageElements().length;

}



export function findChatGPTScrollContainer(

  conversationRoot: HTMLElement = getChatGPTConversationRoot()

): HTMLElement {

  const messages = getChatGPTMessageElements();

  const candidates = new Map<HTMLElement, { score: number; scrollable: boolean }>();



  const consider = (el: HTMLElement) => {

    if (isInsideModal(el) || isExcludedFromConversation(el)) return;

    const style = window.getComputedStyle(el);

    const overflowY = style.overflowY;

    const canScroll =

      (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&

      el.scrollHeight > el.clientHeight + 8;

    const isDocument = el === document.documentElement || el === document.body;



    let contained = 0;

    for (const m of messages) {

      if (el.contains(m)) contained++;

    }



    const score = contained * 1000 + (canScroll ? 500 : 0) + Math.min(el.scrollHeight, 99999);

    const existing = candidates.get(el);

    if (!existing || score > existing.score) {

      candidates.set(el, { score, scrollable: canScroll || isDocument });

    }

  };



  for (const msg of messages) {

    let el: HTMLElement | null = msg.parentElement;

    let depth = 0;

    while (el && depth < 20) {

      consider(el);

      el = el.parentElement;

      depth++;

    }

  }



  consider(conversationRoot);



  const main = document.querySelector<HTMLElement>("main");

  if (main) consider(main);



  let best: HTMLElement | null = null;

  let bestScore = -1;

  for (const [el, meta] of candidates) {

    if (meta.score > bestScore && (meta.scrollable || messages.length === 0)) {

      bestScore = meta.score;

      best = el;

    }

  }



  if (best) return best;



  if (main && main.scrollHeight > main.clientHeight + 8) return main;



  return document.documentElement;

}



function sortByDocumentOrder(elements: HTMLElement[]): HTMLElement[] {

  return elements.sort((a, b) => {

    const pos = a.compareDocumentPosition(b);

    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;

    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;

    return 0;

  });

}