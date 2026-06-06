import { countChatGPTMessages, findChatGPTScrollContainer } from "./chatgptDom";
import { isInsideModal } from "./modalUtils";

export interface ScrollDiagnostics {
  scrollAttempts: number;
  messageCount: number;
  scrollHeight: number;
  scrollTop: number;
  containerTag: string;
  stagnantChecks: number;
}

export interface ScrollLoaderOptions {
  scrollContainer?: HTMLElement;
  conversationRoot?: HTMLElement;
  stepPx?: number;
  delayMs?: number;
  timeoutMs?: number;
  requiredStagnantChecks?: number;
  signal?: AbortSignal;
  countMessages?: () => number;
  findContainer?: () => HTMLElement;
  onProgress?: (progress: number) => void;
  onDiagnostics?: (diag: ScrollDiagnostics) => void;
  onScrollStep?: () => Promise<void> | void;
  isUpwardScroll?: boolean;
}

export class ExportAbortedError extends Error {
  constructor(message = "Export cancelled") {
    super(message);
    this.name = "ExportAbortedError";
  }
}

function checkAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new ExportAbortedError();
}

/**
 * Scrolls the conversation until message count and scroll height stabilize.
 */
export async function loadFullConversation(
  options: ScrollLoaderOptions = {}
): Promise<void> {
  const {
    stepPx = 600,
    delayMs = 100,
    timeoutMs = 30_000,
    requiredStagnantChecks = 8,
    signal,
    countMessages = countChatGPTMessages,
    findContainer = findChatGPTScrollContainer,
    onProgress,
    onDiagnostics,
    isUpwardScroll = false,
  } = options;

  const scrollContainer = options.scrollContainer ?? findContainer();
  const conversationRoot = options.conversationRoot ?? scrollContainer;

  if (!scrollContainer) {
    onProgress?.(100);
    return;
  }

  const startTime = Date.now();
  const startTop = scrollContainer.scrollTop;
  let scrollAttempts = 0;
  let stagnantChecks = 0;
  let previousMessageCount = -1;
  let previousScrollHeight = -1;

  scrollContainer.scrollTop = 0;
  await sleep(delayMs, signal);
  checkAborted(signal);

  if (options.onScrollStep) {
    try {
      await options.onScrollStep();
    } catch (e) {
      console.error("[ACE] Error in initial onScrollStep:", e);
    }
  }

  if (isUpwardScroll) {
    while (stagnantChecks < requiredStagnantChecks) {
      checkAborted(signal);

      if (Date.now() - startTime > timeoutMs) {
        console.warn("[ACE] Scroll loader safety timeout reached");
        break;
      }

      scrollContainer.scrollTop = 0;
      await sleep(250, signal);
      await expandCollapsedSectionsSafe(conversationRoot, signal);
      await waitForImages(conversationRoot, signal);

      if (options.onScrollStep) {
        try {
          await options.onScrollStep();
        } catch (e) {
          console.error("[ACE] Error in onScrollStep callback:", e);
        }
      }

      const messageCount = countMessages();
      const scrollHeight = scrollContainer.scrollHeight;
      const scrollTop = scrollContainer.scrollTop;

      scrollAttempts++;

      onDiagnostics?.({
        scrollAttempts,
        messageCount,
        scrollHeight,
        scrollTop,
        containerTag: scrollContainer.tagName.toLowerCase(),
        stagnantChecks,
      });

      const progress = Math.min(95, scrollAttempts * 10);
      onProgress?.(progress);

      if (messageCount === previousMessageCount && scrollHeight === previousScrollHeight) {
        stagnantChecks++;
      } else {
        stagnantChecks = 0;
      }

      previousMessageCount = messageCount;
      previousScrollHeight = scrollHeight;

      await sleep(delayMs, signal);
    }
  } else {
    while (stagnantChecks < requiredStagnantChecks) {
      checkAborted(signal);

      if (Date.now() - startTime > timeoutMs) {
        console.warn("[ACE] Scroll loader safety timeout reached");
        break;
      }

      await scrollConversationStep(scrollContainer, conversationRoot, stepPx, signal);
      await sleep(150, signal);
      await expandCollapsedSectionsSafe(conversationRoot, signal);
      await waitForImages(conversationRoot, signal);

      if (options.onScrollStep) {
        try {
          await options.onScrollStep();
        } catch (e) {
          console.error("[ACE] Error in onScrollStep callback:", e);
        }
      }

      const messageCount = countMessages();
      const scrollHeight = scrollContainer.scrollHeight;
      const scrollTop = scrollContainer.scrollTop;

      scrollAttempts++;

      onDiagnostics?.({
        scrollAttempts,
        messageCount,
        scrollHeight,
        scrollTop,
        containerTag: scrollContainer.tagName.toLowerCase(),
        stagnantChecks,
      });

      const progress =
        scrollHeight > 0
          ? Math.min(95, Math.round((scrollTop / scrollHeight) * 100))
          : Math.min(95, scrollAttempts * 5);
      onProgress?.(progress);

      const isAtBottom = scrollTop >= scrollContainer.scrollHeight - scrollContainer.clientHeight - 15;

      if (
        messageCount === previousMessageCount &&
        scrollHeight === previousScrollHeight &&
        isAtBottom
      ) {
        stagnantChecks++;
      } else {
        stagnantChecks = 0;
      }

      previousMessageCount = messageCount;
      previousScrollHeight = scrollHeight;

      await sleep(delayMs, signal);
    }
  }

  if (!isUpwardScroll) {
    scrollContainer.scrollTop = scrollContainer.scrollHeight;
    await sleep(delayMs, signal);
    scrollContainer.scrollTop = 0;
    await sleep(delayMs, signal);
  }
  scrollContainer.scrollTop = startTop;

  onProgress?.(100);
  onDiagnostics?.({
    scrollAttempts,
    messageCount: countMessages(),
    scrollHeight: scrollContainer.scrollHeight,
    scrollTop: scrollContainer.scrollTop,
    containerTag: scrollContainer.tagName.toLowerCase(),
    stagnantChecks: requiredStagnantChecks,
  });
}

async function scrollConversationStep(
  container: HTMLElement,
  root: HTMLElement,
  stepPx: number,
  signal?: AbortSignal
): Promise<void> {
  checkAborted(signal);

  const maxScroll = container.scrollHeight - container.clientHeight;
  if (maxScroll <= 0) {
    const lastMsg = root.querySelector<HTMLElement>(
      "[data-message-author-role]:last-of-type, article:last-of-type"
    );
    lastMsg?.scrollIntoView({ block: "end", behavior: "instant" });
    return;
  }

  const nextTop = Math.min(container.scrollTop + stepPx, maxScroll);
  container.scrollTop = nextTop;

  if (nextTop >= maxScroll - 4) {
    const messages = root.querySelectorAll<HTMLElement>("[data-message-author-role]");
    const last = messages[messages.length - 1];
    if (last && !isInsideModal(last)) {
      last.scrollIntoView({ block: "end", behavior: "auto" });
    }
  }
}

const UNSAFE_BUTTON =
  /copy|share|link|clipboard|social|twitter|linkedin|reddit|close|dismiss|delete|regenerate|thumb|feedback|image|img|photo|attachment|download|zoom|view|lightbox/i;

async function expandCollapsedSectionsSafe(
  root: HTMLElement,
  signal?: AbortSignal
): Promise<void> {
  checkAborted(signal);

  const buttons = root.querySelectorAll<HTMLElement>(
    "button[aria-expanded='false'], details:not([open]) > summary"
  );

  for (const btn of buttons) {
    if (isInsideModal(btn)) continue;
    if (btn.closest("#ace-export-root")) continue;

    const label =
      btn.getAttribute("aria-label") ??
      btn.getAttribute("title") ??
      btn.textContent ??
      "";
    if (UNSAFE_BUTTON.test(label)) continue;

    if (btn.closest("pre, code")) continue;

    if (btn.closest("[class*='image'], [class*='attachment'], [class*='media']")) continue;

    // Do not click buttons that contain images or represent image attachments to avoid opening full screen lightbox
    const hasImg = btn.querySelector("img") || btn.closest("button, [role='button']")?.querySelector("img");
    if (hasImg) continue;

    try {
      btn.click();
      await sleep(30, signal);
    } catch {
      /* ignore */
    }
  }
}

async function waitForImages(root: HTMLElement, signal?: AbortSignal): Promise<void> {
  checkAborted(signal);
  const images = Array.from(root.querySelectorAll("img")).filter(
    (img) => !isInsideModal(img)
  );
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) resolve();
          else {
            img.addEventListener("load", () => resolve(), { once: true });
            img.addEventListener("error", () => resolve(), { once: true });
            setTimeout(resolve, 400);
          }
        })
    )
  );
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ExportAbortedError());
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new ExportAbortedError());
      },
      { once: true }
    );
  });
}
