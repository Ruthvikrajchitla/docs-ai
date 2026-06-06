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
import { getCachedGeminiPayloads, getCachedGeminiToken } from "../shared/geminiCache";
import { getGeminiConversationTitle } from "../shared/geminiDom";

interface GeminiRoute {
  kind: "app" | "gem";
  chatId: string;
  gemId?: string;
  userIndex?: string | null;
  basePrefix: string;
  sourcePath: string;
}

function getRouteFromUrl(): GeminiRoute | null {
  const path = window.location.pathname.replace(/\/+$/, "");
  const segs = path.split("/").filter(Boolean);

  if (segs.length === 0) return null;

  let basePrefix = "";
  let userIndex: string | null = null;
  let i = 0;

  // Optional "/u/:index" prefix
  if (segs[0] === "u" && /^\d+$/.test(segs[1] || "")) {
    userIndex = segs[1];
    basePrefix = `/u/${userIndex}`;
    i = 2;
  }

  // /app/:chatId
  if (segs[i] === "app" && segs[i + 1]) {
    const chatId = segs[i + 1];
    return {
      kind: "app",
      chatId,
      userIndex,
      basePrefix,
      sourcePath: `${basePrefix}/app/${chatId}`,
    };
  }

  // /gem/:gemId/:chatId
  if (segs[i] === "gem" && segs[i + 1] && segs[i + 2]) {
    const gemId = segs[i + 1];
    const chatId = segs[i + 2];
    return {
      kind: "gem",
      gemId,
      chatId,
      userIndex,
      basePrefix,
      sourcePath: `${basePrefix}/gem/${gemId}/${chatId}`,
    };
  }

  return null;
}

function getLang(): string {
  return document.documentElement.lang || "en";
}

function getAtToken(): string | null {
  const cached = getCachedGeminiToken();
  if (cached) return cached;

  const input = document.querySelector<HTMLInputElement>('input[name="at"]');
  if (input?.value) return input.value;

  const html = document.documentElement.innerHTML;
  const m = html.match(/"SNlM0e":"([^"]+)"/);
  if (m) return m[1];
  try {
    const wizData = (window as any).WIZ_global_data;
    if (wizData?.SNlM0e) return wizData.SNlM0e as string;
  } catch {}
  return null;
}

function getBatchUrl(route: GeminiRoute): string {
  const prefix = route.basePrefix || "";
  return `${prefix}/_/BardChatUi/data/batchexecute`;
}

async function fetchConversationPayload(route: GeminiRoute): Promise<string> {
  const at = getAtToken();
  if (!at) throw new Error('Could not find anti-CSRF token "at" on the page.');

  const chatId = route.chatId;
  const convKey = chatId.startsWith("c_") ? chatId : `c_${chatId}`;

  // Keep a large page size so long histories export in one go.
  const innerArgs = JSON.stringify([convKey, 1000, null, 1, [1], [4], null, 1]);
  const fReq = [[["hNvQHb", innerArgs, null, "generic"]]];
  const params = new URLSearchParams({
    rpcids: "hNvQHb",
    "source-path": route.sourcePath,
    hl: getLang(),
    rt: "c",
  });
  const body = new URLSearchParams({ "f.req": JSON.stringify(fReq), at });

  const res = await fetch(`${getBatchUrl(route)}?${params.toString()}`, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded;charset=UTF-8",
      "x-same-domain": "1",
      "accept": "*/*",
    },
    body: body.toString() + "&",
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(
      `batchexecute failed: ${res.status} ${res.statusText}${
        t ? `\n${t.slice(0, 300)}` : ""
      }`
    );
  }
  return res.text();
}

async function fetchConversationTitle(route: GeminiRoute): Promise<string | null> {
  const at = getAtToken();
  if (!at) return null;

  const fullChatId = route.chatId.startsWith("c_") ? route.chatId : `c_${route.chatId}`;

  const tryArgsList = [
    JSON.stringify([13, null, [0, null, 1]]),
    JSON.stringify([200, null, [0, null, 1]]),
    null,
  ];

  for (const innerArgs of tryArgsList) {
    try {
      const fReq = [[["MaZiqc", innerArgs, null, "generic"]]];
      const params = new URLSearchParams({
        rpcids: "MaZiqc",
        "source-path": route.sourcePath,
        hl: getLang(),
        rt: "c",
      });
      const body = new URLSearchParams({ "f.req": JSON.stringify(fReq), at });

      const res = await fetch(`${getBatchUrl(route)}?${params.toString()}`, {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded;charset=UTF-8",
          "x-same-domain": "1",
          "accept": "*/*",
        },
        body: body.toString() + "&",
      });

      if (!res.ok) continue;

      const text = await res.text();
      const payloads = parseBatchExecute(text, "MaZiqc");

      for (const payload of payloads) {
        const title = findTitleInPayload(payload, fullChatId);
        if (title) return title;
      }
    } catch {
      // Try next
    }
  }
  return null;
}

function findTitleInPayload(root: any, fullChatId: string): string | null {
  let found: string | null = null;
  (function walk(node: any) {
    if (found) return;
    if (Array.isArray(node)) {
      if (
        node.length >= 2 &&
        typeof node[0] === "string" &&
        node[0] === fullChatId &&
        typeof node[1] === "string" &&
        node[1].trim()
      ) {
        found = node[1].trim();
        return;
      }
      for (const child of node) walk(child);
    }
  })(root);
  return found;
}

function parseBatchExecute(text: string, targetRpcId = "hNvQHb"): any[] {
  if (text.startsWith(")]}'\n")) {
    const nl = text.indexOf("\n");
    text = nl >= 0 ? text.slice(nl + 1) : "";
  }
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  const payloads: any[] = [];

  for (let i = 0; i < lines.length; ) {
    const lenStr = lines[i++];
    const len = parseInt(lenStr, 10);
    if (!isFinite(len)) break;
    const jsonLine = lines[i++] || "";
    let segment: any;
    try {
      segment = JSON.parse(jsonLine);
    } catch {
      continue;
    }
    if (Array.isArray(segment)) {
      for (const entry of segment) {
        if (Array.isArray(entry) && entry[0] === "wrb.fr" && entry[1] === targetRpcId) {
          const s = entry[2];
          if (typeof s === "string") {
            try {
              const inner = JSON.parse(s);
              payloads.push(inner);
            } catch {
              // ignore
            }
          }
        }
      }
    }
  }
  return payloads;
}

interface ConversationBlock {
  userText: string;
  assistantText: string;
  thoughtsText: string | null;
  tsPair: [number, number] | null;
}

function isUserMessageNode(node: any): boolean {
  return (
    Array.isArray(node) &&
    node.length >= 2 &&
    Array.isArray(node[0]) &&
    node[0].length >= 1 &&
    node[0].every((p: any) => typeof p === "string") &&
    (node[1] === 2 || node[1] === 1)
  );
}

function getUserTextFromNode(userNode: any): string {
  try {
    return userNode[0].join("\n");
  } catch {
    return "";
  }
}

function isAssistantNode(node: any): boolean {
  return (
    Array.isArray(node) &&
    node.length >= 2 &&
    typeof node[0] === "string" &&
    node[0].startsWith("rc_") &&
    Array.isArray(node[1]) &&
    typeof node[1][0] === "string"
  );
}

function isAssistantContainer(node: any): boolean {
  return (
    Array.isArray(node) &&
    node.length >= 1 &&
    Array.isArray(node[0]) &&
    node[0].length >= 1 &&
    isAssistantNode(node[0][0])
  );
}

function getAssistantNodeFromContainer(container: any): any {
  try {
    return container[0][0];
  } catch {
    return null;
  }
}

function getAssistantTextFromNode(assistantNode: any): string {
  try {
    return assistantNode[1][0] || "";
  } catch {
    return "";
  }
}

function extractReasoningFromAssistantNode(assistantNode: any): string | null {
  if (!Array.isArray(assistantNode)) return null;
  for (let k = assistantNode.length - 1; k >= 0; k--) {
    const child = assistantNode[k];
    if (Array.isArray(child)) {
      if (
        child.length >= 2 &&
        Array.isArray(child[1]) &&
        child[1].length >= 1 &&
        Array.isArray(child[1][0]) &&
        child[1][0].length >= 1 &&
        child[1][0].every((x: any) => typeof x === "string")
      ) {
        const txt = child[1][0].join("\n\n").trim();
        if (txt) return txt;
      }
      if (
        Array.isArray(child[0]) &&
        child[0].length >= 1 &&
        child[0].every((x: any) => typeof x === "string")
      ) {
        const txt = child[0].join("\n\n").trim();
        if (txt) return txt;
      }
    }
  }
  return null;
}

function isTimestampPair(arr: any): boolean {
  return (
    Array.isArray(arr) &&
    arr.length === 2 &&
    typeof arr[0] === "number" &&
    typeof arr[1] === "number" &&
    arr[0] > 1_600_000_000
  );
}

function cmpTimestampAsc(a: ConversationBlock, b: ConversationBlock): number {
  if (!a.tsPair && !b.tsPair) return 0;
  if (!a.tsPair) return -1;
  if (!b.tsPair) return 1;
  if (a.tsPair[0] !== b.tsPair[0]) return a.tsPair[0] - b.tsPair[0];
  return a.tsPair[1] - b.tsPair[1];
}

function detectBlock(node: any): ConversationBlock | null {
  if (!Array.isArray(node)) return null;
  let userNode = null;
  let assistantContainer = null;
  let tsCandidate: [number, number] | null = null;

  for (const child of node) {
    if (isUserMessageNode(child) && !userNode) userNode = child;
    if (isAssistantContainer(child) && !assistantContainer) assistantContainer = child;
    if (isTimestampPair(child)) {
      if (
        !tsCandidate ||
        child[0] > tsCandidate[0] ||
        (child[0] === tsCandidate[0] && child[1] > tsCandidate[1])
      ) {
        tsCandidate = child as [number, number];
      }
    }
  }
  if (userNode && assistantContainer) {
    const assistantNode = getAssistantNodeFromContainer(assistantContainer);
    if (!assistantNode) return null;
    const userText = getUserTextFromNode(userNode);
    const assistantText = getAssistantTextFromNode(assistantNode);
    const thoughtsText = extractReasoningFromAssistantNode(assistantNode);
    return {
      userText,
      assistantText,
      thoughtsText: thoughtsText || null,
      tsPair: tsCandidate || null,
    };
  }
  return null;
}

function extractBlocksFromPayloadRoot(root: any): ConversationBlock[] {
  const blocks: ConversationBlock[] = [];
  const seenComposite = new Set<string>();

  function scan(node: any) {
    if (!Array.isArray(node)) return;
    const block = detectBlock(node);
    if (block) {
      const key = JSON.stringify([
        block.userText,
        block.assistantText,
        block.thoughtsText || "",
        block.tsPair?.[0] || 0,
        block.tsPair?.[1] || 0,
      ]);
      if (!seenComposite.has(key)) {
        seenComposite.add(key);
        blocks.push(block);
      }
    }
    for (const child of node) scan(child);
  }
  scan(root);
  return blocks;
}

function extractAllBlocks(payloads: any[]): ConversationBlock[] {
  let blocks: ConversationBlock[] = [];
  for (const p of payloads) {
    const b = extractBlocksFromPayloadRoot(p);
    blocks = blocks.concat(b);
  }
  const withIndex = blocks.map((b, i) => ({ ...b, _i: i }));
  withIndex.sort((a, b) => {
    const c = cmpTimestampAsc(a, b);
    return c !== 0 ? c : a._i - b._i;
  });
  return withIndex.map(({ _i, ...rest }) => rest);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function payloadContainsChatId(root: any, chatId: string): boolean {
  const convKey = (chatId.startsWith("c_") ? chatId : `c_${chatId}`).toLowerCase();
  const rawId = (chatId.startsWith("c_") ? chatId.slice(2) : chatId).toLowerCase();
  let found = false;
  (function walk(node: any) {
    if (found) return;
    if (Array.isArray(node)) {
      for (const child of node) {
        if (typeof child === "string" && (child.toLowerCase().includes(convKey) || child.toLowerCase().includes(rawId))) {
          found = true;
          return;
        }
        walk(child);
      }
    }
  })(root);
  return found;
}

export async function parseGeminiConversationApi(): Promise<ParsedConversation> {
  const route = getRouteFromUrl();
  if (!route || !route.chatId) {
    throw new Error("Could not find conversation context in the URL. Please open a chat thread.");
  }

  // 1. Gather all payloads from the sniffer cache and filter by current chatId
  const cachedPayloads = getCachedGeminiPayloads();
  let payloads = cachedPayloads.map(p => parseBatchExecute(p)).flat();
  payloads = payloads.filter(p => payloadContainsChatId(p, route.chatId));

  // 2. Try to extract blocks from the cached payloads
  let blocks = extractAllBlocks(payloads);

  // 3. If cache is empty or has no blocks, try to fetch actively from the page context
  if (blocks.length === 0) {
    try {
      const raw = await fetchConversationPayload(route);
      let activePayloads = parseBatchExecute(raw);
      blocks = extractAllBlocks(activePayloads);
    } catch (err) {
      console.warn("[ACE] On-demand Gemini API fetch failed:", err);
    }
  }

  if (blocks.length === 0) {
    throw new Error("No conversation data found in cache or backend response. Falling back to scroll loader.");
  }

  // 4. Resolve title
  let title = await fetchConversationTitle(route).catch(() => null);
  if (!title) {
    title = getGeminiConversationTitle();
  }

  // 5. Construct conversation message array
  const messages: ConversationMessage[] = [];
  let index = 0;

  for (const blk of blocks) {
    // A. Add User Message
    const userText = blk.userText.trim();
    if (userText) {
      const userHtml = await marked.parse(userText);
      const userMsg = await postProcessMessage(
        `user-msg-${index}`,
        "user",
        userText,
        userHtml
      );
      messages.push(userMsg);
    }

    // B. Add Assistant Message (with Thoughts details if present)
    const assistantText = blk.assistantText.trim();
    if (assistantText || blk.thoughtsText) {
      let rawMarkdown = "";
      if (blk.thoughtsText) {
        rawMarkdown += `<details class="gemini-thoughts"><summary>Reasoning Process</summary>\n\n${blk.thoughtsText.trim()}\n\n</details>\n\n`;
      }
      rawMarkdown += assistantText;

      const assistantHtml = await marked.parse(rawMarkdown);
      const assistantMsg = await postProcessMessage(
        `assistant-msg-${index}`,
        "assistant",
        rawMarkdown,
        assistantHtml
      );
      messages.push(assistantMsg);
    }

    index++;
  }

  return {
    meta: buildMeta("gemini", messages.length, title),
    messages,
  };
}

async function postProcessMessage(
  id: string,
  role: MessageRole,
  contentText: string,
  contentHtml: string
): Promise<ConversationMessage> {
  // Extract code blocks from raw markdown text
  const codeBlocks: ConversationCodeBlock[] = [];
  const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
  let match;
  while ((match = codeBlockRegex.exec(contentText)) !== null) {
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

  return {
    id,
    role,
    contentText,
    contentHtml,
    codeBlocks,
    tables,
    citations,
    images,
  };
}
