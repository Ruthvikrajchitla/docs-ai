import { marked } from "marked";
import type {
  ParsedConversation,
  ConversationMessage,
  ConversationCodeBlock,
  ConversationTable,
  ConversationImage,
  ConversationCitation,
  MessageRole,
} from "../shared/types";
import { buildMeta } from "./base";

function getConversationIdFromUrl(): string | null {
  const match = window.location.href.match(/\/chat\/([a-f0-9\-]{36})/i);
  return match ? match[1] : null;
}

async function getOrganizationUuid(): Promise<string> {
  const response = await fetch("/api/organizations");
  if (!response.ok) {
    throw new Error(`Failed to retrieve Claude organizations: ${response.statusText}`);
  }
  const orgs = await response.json();
  if (!Array.isArray(orgs) || orgs.length === 0) {
    throw new Error("No organizations found for your Claude account");
  }
  return orgs[0].uuid;
}

async function fetchClaudeConversationData(orgUuid: string, conversationId: string): Promise<any> {
  const response = await fetch(`/api/organizations/${orgUuid}/chat_conversations/${conversationId}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch conversation details from Claude: ${response.statusText}`);
  }
  return await response.json();
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function parseClaudeConversationApi(): Promise<ParsedConversation> {
  const conversationId = getConversationIdFromUrl();
  if (!conversationId) {
    throw new Error("Could not find Claude conversation UUID in URL. Please open a chat thread.");
  }

  const orgUuid = await getOrganizationUuid();
  const data = await fetchClaudeConversationData(orgUuid, conversationId);

  const title = data.name || "Claude Conversation";
  const rawMessages = data.chat_messages || [];

  const messages: ConversationMessage[] = [];
  let index = 0;

  for (const msg of rawMessages) {
    const sender = msg.sender;
    if (sender !== "user" && sender !== "assistant") continue;

    const role = sender as MessageRole;
    const rawText = msg.text || "";

    // Convert Markdown to HTML using marked
    const contentHtml = await marked.parse(rawText);

    // Extract code blocks from raw markdown text
    const codeBlocks: ConversationCodeBlock[] = [];
    const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
    let match;
    while ((match = codeBlockRegex.exec(rawText)) !== null) {
      const language = match[1] || "text";
      const code = match[2] || "";
      codeBlocks.push({
        language,
        code: code.trim(),
        html: `<pre class="language-${language}"><code>${escapeHtml(code)}</code></pre>`,
      });
    }

    // Parse HTML elements like tables, citations, and images
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = contentHtml;

    // Extract tables
    const tables: ConversationTable[] = [];
    tempDiv.querySelectorAll("table").forEach((table) => {
      tables.push({ html: table.outerHTML });
    });

    // Extract citations (links)
    const citations: ConversationCitation[] = [];
    tempDiv.querySelectorAll("a").forEach((a, i) => {
      const href = a.getAttribute("href") ?? "";
      const text = a.textContent ?? "";
      if (href.startsWith("http") || href.startsWith("#")) {
        citations.push({
          text: text || href,
          url: href.startsWith("#") ? undefined : href,
          index: i + 1,
        });
      }
    });

    // Extract images
    const images: ConversationImage[] = [];
    tempDiv.querySelectorAll("img").forEach((img) => {
      if (img.src && !img.src.startsWith("data:image/svg")) {
        images.push({
          src: img.src,
          alt: img.alt || undefined,
        });
      }
    });

    // Extract attachments if present in the message JSON
    if (Array.isArray(msg.attachments)) {
      for (const attach of msg.attachments) {
        if (attach.file_name && attach.mime_type?.startsWith("image/")) {
          // Construct URL for file attachments in the Claude web app
          const src = `/api/organizations/${orgUuid}/chat_conversations/${conversationId}/attachments/${attach.uuid}`;
          images.push({
            src,
            alt: attach.file_name || "Attachment",
          });
        }
      }
    }

    messages.push({
      id: msg.uuid || `claude-${index}-${role}`,
      role,
      contentHtml,
      contentText: rawText,
      codeBlocks,
      tables,
      images,
      citations,
    });

    index++;
  }

  return {
    meta: buildMeta("claude", messages.length, title),
    messages,
  };
}
