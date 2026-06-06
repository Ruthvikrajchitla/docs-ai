import type { ParsedConversation } from "../shared/types";
import { buildMeta, parseMessageContent } from "./base";

export function parseClaudeConversation(): ParsedConversation {
  // Simple DOM parser for Claude in case API fetching fails
  const messages: ReturnType<typeof parseMessageContent>[] = [];
  
  // Claude's messages usually have text-pretty class or are inside message blocks
  const messageBlocks = Array.from(document.querySelectorAll(".font-claude-message, [data-testid='message-container']"));
  
  messageBlocks.forEach((block, index) => {
    // Infer role: user prompts usually align right or are inside specific container
    const isUser = block.querySelector(".user-prompt") || block.classList.contains("user-message");
    const role = isUser ? "user" as const : "assistant" as const;
    const content = block.querySelector(".prose, .markdown") as HTMLElement || block as HTMLElement;
    
    messages.push(parseMessageContent(content, role, index));
  });

  const title = document.querySelector("h1")?.textContent?.trim() || document.title || "Claude Conversation";

  return {
    meta: buildMeta("claude", messages.length, title),
    messages,
  };
}
