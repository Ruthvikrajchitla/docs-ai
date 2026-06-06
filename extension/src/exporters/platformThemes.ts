import type { ExportOptions, ParsedConversation, ExportTheme } from "../shared/types";

export function getPlatformDocumentStyles(
  conversation: ParsedConversation,
  options: ExportOptions
): string {
  if (conversation.meta.platform === "gemini") {
    return getGeminiDocumentStyles(options.theme);
  }
  if (conversation.meta.platform === "chatgpt") {
    return getChatGPTDocumentStyles(options.theme, options.darkMode);
  }
  if (conversation.meta.platform === "claude") {
    return getClaudeDocumentStyles(options.theme, options.darkMode);
  }
  if (conversation.meta.platform === "perplexity") {
    return getPerplexityDocumentStyles(options.theme, options.darkMode);
  }
  return "";
}

function getGeminiDocumentStyles(theme: ExportTheme): string {
  const useOriginal = theme === "original";
  if (!useOriginal) {
    return ""; // fall back to generic theme in htmlExporter
  }

  return `
  html, body {
    background: #f0f4f9 !important;
    color: #1f1f1f !important;
    font-family: "Google Sans", "Inter", "Segoe UI", Roboto, Arial, sans-serif;
    font-size: 15px;
    line-height: 1.6;
    font-kerning: normal;
    text-rendering: optimizeLegibility;
  }

  .doc-header {
    border-bottom-color: #dde3ea !important;
  }

  .doc-header h1 {
    font-size: 1.5rem;
    font-weight: 500;
    color: #1f1f1f;
  }

  .conversation {
    max-width: 820px;
  }

  .message {
    margin-bottom: 1.75rem;
    padding: 0;
    border-radius: 0;
    background: transparent !important;
    box-shadow: none !important;
  }

  .message__header {
    font-size: 0.7rem;
    font-weight: 500;
    color: #5f6368;
    text-transform: none;
    letter-spacing: 0;
    margin-bottom: 0.5rem;
  }

  .message__body,
  .message__body p,
  .message__body li,
  .message__body blockquote,
  .message__body span:not(pre span):not(code span) {
    font-kerning: normal;
    text-rendering: optimizeLegibility;
    overflow-wrap: break-word;
  }

  .message__body span:not(pre span):not(code span) {
    white-space: inherit;
  }

  .message--user .message__header {
    text-align: right;
  }

  .message--user .message__body {
    background: #e8eaed !important;
    border-radius: 20px 20px 4px 20px;
    padding: 12px 18px;
    max-width: 85%;
    width: fit-content;
    margin-left: auto;
    color: #1f1f1f;
    text-align: left;
  }

  .message--assistant .message__body {
    background: transparent !important;
    padding: 4px 0;
    color: #1f1f1f;
  }

  .message__body p {
    margin: 0.75em 0;
  }

  .message__body h1, .message__body h2, .message__body h3 {
    font-weight: 500;
    margin: 1.25em 0 0.5em;
    color: #1f1f1f;
  }

  .message__body ul, .message__body ol {
    margin: 0.5em 0;
    padding-left: 1.5em;
  }

  .message__body li {
    margin: 0.35em 0;
  }

  .message__body a {
    color: #0b57d0;
    text-decoration: none;
  }

  .message__body a:hover {
    text-decoration: underline;
  }

  /* Code block chrome — preserve per-span inline colors from capture */
  .message__body pre {
    margin: 1rem 0 !important;
    border-radius: 12px !important;
    overflow: hidden !important;
    background: #1e1f20 !important;
    letter-spacing: normal !important;
    word-spacing: normal !important;
  }

  .message__body pre code {
    display: block !important;
    padding: 16px 18px !important;
    font-family: "Roboto Mono", Consolas, "Courier New", monospace !important;
    font-size: 13px !important;
    line-height: 1.5 !important;
    overflow-x: auto !important;
    white-space: pre !important;
    tab-size: 2;
    letter-spacing: normal !important;
    word-spacing: normal !important;
  }

  .message__body :not(pre) > code {
    background: #e8eaed;
    color: #1f1f1f;
    padding: 2px 6px;
    border-radius: 4px;
    font-family: "Roboto Mono", Consolas, "Courier New", monospace;
    font-size: 0.9em;
    white-space: break-spaces;
  }

  .message__body table {
    border-collapse: collapse;
    width: 100%;
    margin: 1rem 0;
    font-size: 14px;
  }

  .message__body th,
  .message__body td {
    border: 1px solid #dde3ea;
    padding: 8px 12px;
  }

  .message__body th {
    background: #f0f4f9;
    font-weight: 500;
  }

  .message__body img {
    max-width: 100%;
    border-radius: 12px;
    margin: 0.5rem 0;
  }

  .message__body blockquote {
    border-left: 3px solid #c4c7c5;
    margin: 0.75em 0;
    padding-left: 1em;
    color: #444746;
  }
`;
}

function getChatGPTDocumentStyles(theme: ExportTheme, darkMode: boolean): string {
  if (theme !== "original") return "";
  if (darkMode) {
    return `
    html, body {
      background: #212121 !important;
      color: #ececec !important;
      font-family: "Inter", system-ui, -apple-system, sans-serif;
    }
    .message--user .message__header {
      text-align: right;
    }
    .message--user .message__body {
      background: #2f2f2f !important;
      border-radius: 20px 20px 4px 20px;
      padding: 12px 18px;
      max-width: 75%;
      width: fit-content;
      margin-left: auto;
      text-align: left;
    }
    .message--assistant .message__body {
      background: transparent !important;
    }
    ${CHATGPT_CODE_STYLES}
    `;
  }
  return `
  html, body {
    background: #ffffff !important;
    color: #0d0d0d !important;
    font-family: "Inter", system-ui, -apple-system, sans-serif;
  }
  .message--user .message__header {
    text-align: right;
  }
  .message--user .message__body {
    background: #f4f4f4 !important;
    border-radius: 20px 20px 4px 20px;
    padding: 12px 18px;
    max-width: 75%;
    width: fit-content;
    margin-left: auto;
    text-align: left;
  }
  .message--assistant .message__body {
    background: transparent !important;
  }
  ${CHATGPT_CODE_STYLES}
  `;
}

const CHATGPT_CODE_STYLES = `
  .message__body pre {
    margin: 1rem 0 !important;
    border-radius: 8px !important;
    overflow: hidden !important;
    background: #0d1117 !important;
    color: #e6edf3 !important;
    border: 1px solid #30363d;
    box-shadow: none !important;
  }

  .message__body pre code {
    display: block !important;
    padding: 14px 16px !important;
    background: transparent !important;
    color: #e6edf3;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Courier New", monospace !important;
    font-size: 13px !important;
    line-height: 1.55 !important;
    white-space: pre !important;
    overflow-x: auto !important;
    tab-size: 2;
  }

  .message__body pre code span {
    background: transparent !important;
  }

  .message__body :not(pre) > code {
    background: rgba(127, 127, 127, 0.16) !important;
    border-radius: 4px;
    color: inherit;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Courier New", monospace;
    font-size: 0.9em;
    padding: 2px 5px;
    white-space: break-spaces;
  }
`;

export function getPdfRenderWidth(platform: ParsedConversation["meta"]["platform"]): number {
  if (platform === "gemini") return 920;
  if (platform === "chatgpt") return 800;
  if (platform === "claude") return 820;
  if (platform === "perplexity") return 850;
  return 850;
}

export function getPdfBackgroundColor(
  platform: ParsedConversation["meta"]["platform"]
): string {
  if (platform === "gemini") return "#f0f4f9";
  if (platform === "chatgpt") return "#ffffff";
  if (platform === "claude") return "#f9f8f6";
  if (platform === "perplexity") return "#ffffff";
  return "#ffffff";
}

function getClaudeDocumentStyles(theme: ExportTheme, darkMode: boolean): string {
  if (theme !== "original") return "";
  if (darkMode) {
    return `
    html, body {
      background: #191919 !important;
      color: #e3e3e3 !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .message--user .message__header {
      text-align: right;
    }
    .message--user .message__body {
      background: #222222 !important;
      border-radius: 16px 16px 4px 16px;
      padding: 12px 18px;
      max-width: 80%;
      width: fit-content;
      margin-left: auto;
      text-align: left;
    }
    .message--assistant .message__body {
      background: transparent !important;
      font-family: Georgia, Cambria, "Times New Roman", Times, serif !important;
      font-size: 11.5pt;
      line-height: 1.7;
    }
    pre {
      background: #0d0d0d !important;
      border: 1px solid #2a2a2a !important;
    }
    `;
  }
  return `
  html, body {
    background: #f9f8f6 !important;
    color: #191919 !important;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  .message--user .message__header {
    text-align: right;
  }
  .message--user .message__body {
    background: #f3f2ee !important;
    border-radius: 16px 16px 4px 16px;
    padding: 12px 18px;
    max-width: 80%;
    width: fit-content;
    margin-left: auto;
    text-align: left;
    color: #191919;
  }
  .message--assistant .message__body {
    background: transparent !important;
    font-family: Georgia, Cambria, "Times New Roman", Times, serif !important;
    font-size: 11.5pt;
    line-height: 1.7;
  }
  pre {
    background: #f4f4f0 !important;
    border: 1px solid #e1e0da !important;
  }
  `;
}

function getPerplexityDocumentStyles(theme: ExportTheme, darkMode: boolean): string {
  if (theme !== "original") return "";
  if (darkMode) {
    return `
    html, body {
      background: #191a1a !important;
      color: #e3e5e5 !important;
      font-family: "Inter", system-ui, sans-serif;
    }
    .message--user .message__body {
      background: #202222 !important;
      border-radius: 12px;
      padding: 12px 18px;
      margin-bottom: 1rem;
    }
    .message--assistant .message__body {
      background: transparent !important;
    }
    pre {
      background: #0f1010 !important;
      border: 1px solid #2d3030 !important;
    }
    a {
      color: #22c55e !important;
    }
    `;
  }
  return `
  html, body {
    background: #ffffff !important;
    color: #191a1a !important;
    font-family: "Inter", system-ui, sans-serif;
  }
  .message--user .message__body {
    background: #f3f5f5 !important;
    border-radius: 12px;
    padding: 12px 18px;
    margin-bottom: 1rem;
  }
  .message--assistant .message__body {
    background: transparent !important;
  }
  pre {
    background: #f8f9f9 !important;
    border: 1px solid #e3e5e5 !important;
  }
  a {
    color: #15803d !important;
  }
  `;
}
