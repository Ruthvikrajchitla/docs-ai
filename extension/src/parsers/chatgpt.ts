import type { ParsedConversation, MessageRole } from "../shared/types";
import { buildMeta, parseMessageContent } from "./base";
import {
  getChatGPTConversationRoot,
  getChatGPTMessageElements,
  prepareChatGPTPage,
} from "../shared/chatgptDom";
import { isInsideModal } from "../shared/modalUtils";

export function parseChatGPTConversation(): ParsedConversation {
  prepareChatGPTPage();

  const root = getChatGPTConversationRoot();
  const nodes = findChatGPTMessages(root);
  const messages: ReturnType<typeof parseMessageContent>[] = [];

  nodes.forEach((node, index) => {
    const role = inferRole(node, index);
    const content = findMessageContent(node);
    if (content && !isInsideModal(content)) {
      messages.push(parseMessageContent(content, role, index));
    }
  });

  const title = getConversationTitle();

  return {
    meta: buildMeta("chatgpt", messages.length, title),
    messages,
  };
}

function findChatGPTMessages(root: HTMLElement): HTMLElement[] {
  const fromDom = getChatGPTMessageElements().filter((el) => root.contains(el) || root === document.body);
  if (fromDom.length > 0) return fromDom;

  const inRoot = root.querySelectorAll<HTMLElement>("[data-message-author-role]");
  const scoped: HTMLElement[] = [];
  inRoot.forEach((el) => {
    if (!isInsideModal(el)) {
      scoped.push(el.closest<HTMLElement>("[data-testid^='conversation-turn']") ?? el);
    }
  });

  return dedupeElements(scoped);
}

function inferRole(node: HTMLElement, index: number): MessageRole {
  const attr =
    node.getAttribute("data-message-author-role") ??
    node.querySelector("[data-message-author-role]")?.getAttribute("data-message-author-role");

  if (attr === "user" || attr === "assistant" || attr === "system") {
    return attr;
  }

  const testId = node.getAttribute("data-testid") ?? "";
  if (/user/i.test(testId)) return "user";
  if (/assistant/i.test(testId)) return "assistant";

  return index % 2 === 0 ? "user" : "assistant";
}

function findMessageContent(node: HTMLElement): HTMLElement | null {
  const roleEl = node.matches("[data-message-author-role]")
    ? node
    : node.querySelector<HTMLElement>("[data-message-author-role]");

  const searchRoot = roleEl ?? node;

  const content =
    searchRoot.querySelector<HTMLElement>(".markdown.prose") ??
    searchRoot.querySelector<HTMLElement>(".markdown") ??
    searchRoot.querySelector<HTMLElement>(".prose") ??
    searchRoot.querySelector<HTMLElement>("[class*='markdown']") ??
    searchRoot.querySelector<HTMLElement>(".whitespace-pre-wrap") ??
    searchRoot.querySelector<HTMLElement>("[data-message-id]");

  if (content && !isInsideModal(content)) return content;

  if (roleEl && !isInsideModal(roleEl)) return roleEl;
  return !isInsideModal(node) ? node : null;
}

function getConversationTitle(): string {
  const fromNav =
    document.querySelector<HTMLElement>("nav a[class*='active'], [data-active]")?.textContent ??
    document.querySelector<HTMLElement>("h1")?.textContent;

  if (fromNav?.trim() && !/chatgpt/i.test(fromNav)) {
    return fromNav.trim();
  }

  return (
    document.title.replace(/\s*[|\-–]\s*ChatGPT.*$/i, "").trim() || "ChatGPT Conversation"
  );
}

function dedupeElements(nodes: HTMLElement[]): HTMLElement[] {
  const seen = new Set<HTMLElement>();
  const out: HTMLElement[] = [];
  for (const n of nodes) {
    if (seen.has(n)) continue;
    seen.add(n);
    out.push(n);
  }
  return out.sort((a, b) => {
    const pos = a.compareDocumentPosition(b);
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  });
}
