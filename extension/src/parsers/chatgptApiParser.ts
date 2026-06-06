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
  const match = window.location.href.match(/\/c\/([a-f0-9\-]{36})/i);
  return match ? match[1] : null;
}

async function getAccessToken(): Promise<string> {
  const response = await fetch("/api/auth/session");
  if (!response.ok) {
    throw new Error("Failed to retrieve ChatGPT authorization session");
  }
  const data = await response.json();
  if (!data.accessToken) {
    throw new Error("No active accessToken found in ChatGPT session");
  }
  return data.accessToken;
}

async function fetchConversationData(conversationId: string, accessToken: string): Promise<any> {
  const response = await fetch(`/backend-api/conversation/${conversationId}`, {
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("Unauthorized to access conversation API. Please log in to ChatGPT.");
    }
    throw new Error(`Failed to fetch chat data from ChatGPT API: ${response.statusText}`);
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

export async function parseChatGPTConversationApi(): Promise<ParsedConversation> {
  const conversationId = getConversationIdFromUrl();
  if (!conversationId) {
    throw new Error("Could not find conversation UUID in the URL. Please open a chat thread.");
  }

  const token = await getAccessToken();
  const data = await fetchConversationData(conversationId, token);

  const title = data.title || "ChatGPT Conversation";
  const mapping = data.mapping;
  let currentNodeId = data.current_node;

  const activeNodes: any[] = [];
  while (currentNodeId) {
    const node = mapping[currentNodeId];
    if (!node) break;
    activeNodes.push(node);
    currentNodeId = node.parent;
  }

  // Reverse to put in chronological order
  activeNodes.reverse();

  const messages: ConversationMessage[] = [];
  let index = 0;

  for (const node of activeNodes) {
    if (!node.message) continue;
    const author = node.message.author;
    if (!author) continue;

    const role = author.role as MessageRole;
    if (role !== "user" && role !== "assistant") {
      continue;
    }

    const recipient = node.message.recipient;
    if (recipient && recipient !== "all") {
      continue;
    }

    // Extract text content from parts
    let rawText = "";
    const content = node.message.content;
    if (content) {
      if (content.parts) {
        rawText = content.parts
          .map((part: any) => {
            if (typeof part === "string") {
              return part;
            }
            if (part && typeof part === "object") {
              if (part.content_type === "tether_quote") {
                return part.title || "";
              }
              return part.text || "";
            }
            return "";
          })
          .join("\n");
      } else if (typeof content.text === "string") {
        rawText = content.text;
      }
    }

    if (!rawText.trim()) continue;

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

    // Use a temp DOM container to parse HTML elements like tables, citations, and images
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = contentHtml;

    // Extract tables
    const tables: ConversationTable[] = [];
    tempDiv.querySelectorAll("table").forEach((table) => {
      tables.push({ html: table.outerHTML });
    });

    // Extract citations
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

    messages.push({
      id: node.message.id || `msg-${index}-${role}`,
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
    meta: buildMeta("chatgpt", messages.length, title),
    messages,
  };
}
