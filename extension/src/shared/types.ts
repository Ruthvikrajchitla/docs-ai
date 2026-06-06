export type Platform = "chatgpt" | "gemini" | "claude" | "perplexity" | "unknown";

export type MessageRole = "user" | "assistant" | "system";

export type ExportFormat = "pdf" | "pdf_native" | "pdf_active" | "pdf_vector" | "docx" | "markdown" | "html" | "latex" | "json";

export type ExportTheme =
  | "original"
  | "academic"
  | "corporate"
  | "minimal"
  | "dark"
  | "modern";

export type ExportMode =
  | "exact"
  | "report"
  | "academic"
  | "meeting"
  | "study";

export interface ConversationImage {
  src: string;
  alt?: string;
  width?: number;
  height?: number;
}

export interface ConversationCodeBlock {
  language: string;
  code: string;
  html?: string;
}

export interface ConversationTable {
  html: string;
  markdown?: string;
}

export interface ConversationCitation {
  text: string;
  url?: string;
  index?: number;
}

export interface ConversationMessage {
  id: string;
  role: MessageRole;
  contentHtml: string;
  contentText: string;
  timestamp?: string;
  codeBlocks: ConversationCodeBlock[];
  tables: ConversationTable[];
  images: ConversationImage[];
  citations: ConversationCitation[];
}

export interface ConversationMeta {
  platform: Platform;
  title: string;
  url: string;
  exportedAt: string;
  messageCount: number;
  theme: "light" | "dark" | "unknown";
}

export interface ParsedConversation {
  meta: ConversationMeta;
  messages: ConversationMessage[];
  rawHtml?: string;
}

export interface ExportOptions {
  format: ExportFormat;
  theme: ExportTheme;
  mode: ExportMode;
  includeImages: boolean;
  includeCitations: boolean;
  includePrompts: boolean;
  darkMode: boolean;
}

export type ExportProgress =
  | { phase: "idle" }
  | { phase: "scrolling"; progress: number }
  | { phase: "parsing"; progress: number }
  | { phase: "generating"; progress: number; format: ExportFormat }
  | { phase: "done"; filename: string }
  | { phase: "error"; message: string };
