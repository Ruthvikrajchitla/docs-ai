import type { ParsedConversation, ConversationMessage } from "../shared/types";
import { buildMeta, parseMessageContent } from "./base";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function parsePerplexityConversation(): ParsedConversation {
  const messages: ConversationMessage[] = [];
  
  // Resolve title
  let title = document.querySelector("h1")?.textContent?.trim() || document.title || "Perplexity Conversation";
  if (title.includes(" - Perplexity")) {
    title = title.split(" - Perplexity")[0].trim();
  }

  // Find all assistant response prose containers
  const answerElements = Array.from(
    document.querySelectorAll(".prose, [data-testid='answer'], [data-testid='assistant']")
  );

  answerElements.forEach((answerEl, index) => {
    if (!(answerEl instanceof HTMLElement)) return;

    // 1. Extract user query preceding this answer
    let userText = "";
    let prev: Element | null = answerEl;
    let steps = 0;

    while (prev && steps < 100) {
      steps++;
      if (prev === document.body || prev === document.documentElement) break;

      // Check if it matches typical prompt elements or contains a child prompt element
      const queryTextEl = 
        prev.querySelector(".whitespace-pre-line, [data-lexical-text='true'], span.select-text") ||
        (prev.matches(".whitespace-pre-line, [data-lexical-text='true'], span.select-text") ? prev : null);

      if (queryTextEl && queryTextEl.textContent?.trim()) {
        userText = queryTextEl.textContent.trim();
        break;
      }

      // Fallback: If we hit h1 or h2 and it contains text, it could be the query
      if ((prev.tagName.toLowerCase() === "h1" || prev.tagName.toLowerCase() === "h2") && prev.textContent?.trim()) {
        userText = prev.textContent.trim();
        break;
      }

      // Walk backwards or move up to parent's previous sibling
      prev = prev.previousElementSibling || prev.parentElement;
    }

    if (userText) {
      // Create User Message
      const userHtml = `<div>${escapeHtml(userText)}</div>`;
      messages.push({
        id: `perplexity-${index}-user`,
        role: "user",
        contentText: userText,
        contentHtml: userHtml,
        codeBlocks: [],
        tables: [],
        images: [],
        citations: [],
      });
    }

    // 2. Parse Assistant Message from answerEl
    const assistantMsg = parseMessageContent(answerEl, "assistant", index);
    
    // Add additional Perplexity specific citation enrichment if needed
    messages.push(assistantMsg);
  });

  return {
    meta: buildMeta("perplexity", messages.length, title),
    messages,
  };
}
