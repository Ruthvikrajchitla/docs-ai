import type { ParsedConversation, MessageRole } from "../shared/types";
import { buildMeta, parseMessageContent } from "./base";
import {
  getGeminiConversationTitle,
  getGeminiMessageElements,
  findGeminiMessageContent,
} from "../shared/geminiDom";

export function parseGeminiConversation(): ParsedConversation {
  const nodes = getGeminiMessageElements();
  const messages: ReturnType<typeof parseMessageContent>[] = [];

  nodes.forEach((node, index) => {
    const role = inferGeminiRole(node, index);
    const content = findGeminiMessageContent(node);
    if (content) {
      messages.push(parseMessageContent(content, role, index));
    }
  });
  console.log(
  "Gemini nodes found:",
  nodes.length
);

nodes.forEach((n, i) => {
  console.log(
    i,
    n.tagName,
    n.className
  );
});


  return {
    meta: buildMeta("gemini", messages.length, getGeminiConversationTitle()),
    messages,
  };

}

function inferGeminiRole(
  node: HTMLElement,
  index: number
): MessageRole {

  const tag = node.tagName.toLowerCase();

  const classes =
    node.className?.toString().toLowerCase() ?? "";

  const testId =
    node.getAttribute("data-test-id")?.toLowerCase() ?? "";

  const aria =
    node.getAttribute("aria-label")?.toLowerCase() ?? "";

  const combined =
    `${tag} ${classes} ${testId} ${aria}`;

  if (
    combined.includes("user") ||
    combined.includes("query")
  ) {
    return "user";
  }

  if (
    combined.includes("assistant") ||
    combined.includes("response") ||
    combined.includes("model")
  ) {
    return "assistant";
  }

  return index % 2 === 0
    ? "user"
    : "assistant";
}
