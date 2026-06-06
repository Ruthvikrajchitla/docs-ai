import type {

  ConversationCitation,

  ConversationCodeBlock,

  ConversationImage,

  ConversationMessage,

  ConversationTable,

  MessageRole,

  Platform,

} from "../shared/types";

import { absoluteUrl, detectDarkMode, extractText } from "../shared/domUtils";

import { isInsideModal } from "../shared/modalUtils";

import { captureStyledHtml } from "../shared/styleCapture";



function getStableId(container: HTMLElement, role: string, fallbackIndex: number): string {
  const messageId =
    container.getAttribute("data-message-id") ??
    container.querySelector("[data-message-id]")?.getAttribute("data-message-id") ??
    container.closest("[data-message-id]")?.getAttribute("data-message-id");
  
  if (messageId) {
    return messageId;
  }

  const turn = container.closest("[data-testid^='conversation-turn']");
  const turnId = turn?.getAttribute("data-testid");
  if (turnId) {
    return `${turnId}-${role}`;
  }

  const turnMessageId = turn?.getAttribute("data-message-id");
  if (turnMessageId) {
    return turnMessageId;
  }

  const text = (container.textContent ?? "").trim().replace(/\s+/g, " ");
  if (text.length > 0) {
    const cleanText = text.slice(0, 60);
    return `${role}-${cleanText}-${text.length}`;
  }

  return `msg-${fallbackIndex}-${role}`;
}

export function parseMessageContent(

  container: HTMLElement,

  role: MessageRole,

  index: number

): ConversationMessage {

  const scratch = container.cloneNode(true) as HTMLElement;

  stripInteractiveUI(scratch);



  const codeBlocks = extractCodeBlocks(scratch);

  const tables = extractTables(scratch);

  const images = extractImages(scratch);

  const citations = extractCitations(scratch);



  const styledWrapper = document.createElement("div");

  styledWrapper.innerHTML = captureStyledHtml(container);

  stripInteractiveUI(styledWrapper);

  const stableId = getStableId(container, role, index);

  return {

    id: stableId,

    role,

    contentHtml: styledWrapper.innerHTML,

    contentText: extractText(scratch),

    codeBlocks,

    tables,

    images,

    citations,

  };

}



function stripInteractiveUI(root: HTMLElement): void {

  root.querySelectorAll('[role="dialog"], [aria-modal="true"]').forEach((el) => el.remove());



  root

    .querySelectorAll("button, [role='button'], .copy-btn, nav, textarea")

    .forEach((el) => {

      if (isInsideModal(el)) {

        el.remove();

        return;

      }

      const label = (el.getAttribute("aria-label") ?? "").toLowerCase();

      if (label.includes("copy") || label.includes("share") || label.includes("clipboard")) {

        el.remove();

        return;

      }

      if (!el.closest("pre") && !el.closest("code")) {

        el.remove();

      }

    });

}



function extractCodeBlocks(root: HTMLElement): ConversationCodeBlock[] {

  const blocks: ConversationCodeBlock[] = [];

  root.querySelectorAll("pre").forEach((pre) => {

    const code = pre.querySelector("code");

    const text = code?.textContent ?? pre.textContent ?? "";

    let language = "";

    if (code) {

      const cls = Array.from(code.classList).find((c) => c.startsWith("language-"));

      language = cls?.replace("language-", "") ?? "";

    }

    const langEl = pre.closest("[data-language]") ?? pre.parentElement;

    if (!language && langEl?.getAttribute("data-language")) {

      language = langEl.getAttribute("data-language") ?? "";

    }

    blocks.push({

      language: language || "text",

      code: text.trim(),

      html: pre.outerHTML,

    });

  });

  return blocks;

}



function extractTables(root: HTMLElement): ConversationTable[] {

  const tables: ConversationTable[] = [];

  root.querySelectorAll("table").forEach((table) => {

    tables.push({ html: table.outerHTML });

  });

  return tables;

}



function extractImages(root: HTMLElement): ConversationImage[] {

  const images: ConversationImage[] = [];

  root.querySelectorAll("img").forEach((img) => {

    const src = img.src || img.getAttribute("data-src") || "";

    if (!src || src.startsWith("data:image/svg")) return;

    images.push({

      src: absoluteUrl(src),

      alt: img.alt || undefined,

      width: img.naturalWidth || img.width || undefined,

      height: img.naturalHeight || img.height || undefined,

    });

  });

  return images;

}



function extractCitations(root: HTMLElement): ConversationCitation[] {

  const citations: ConversationCitation[] = [];

  root.querySelectorAll("a[href]").forEach((a, i) => {

    const href = a.getAttribute("href") ?? "";

    const text = extractText(a);

    if (href.startsWith("http") || href.startsWith("#")) {

      citations.push({

        text: text || href,

        url: href.startsWith("#") ? undefined : absoluteUrl(href),

        index: i + 1,

      });

    }

  });

  return citations;

}



export function buildMeta(

  platform: Platform,

  messageCount: number,

  title?: string

) {

  return {

    platform,

    title: title || document.title || "AI Conversation",

    url: window.location.href,

    exportedAt: new Date().toISOString(),

    messageCount,

    theme: detectDarkMode() ? ("dark" as const) : ("light" as const),

  };

}


