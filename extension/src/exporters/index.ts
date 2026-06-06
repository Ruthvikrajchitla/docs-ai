import type { ExportOptions, ExportFormat, ParsedConversation } from "../shared/types";
import { sanitizeFilename } from "../shared/domUtils";
import { checkAborted } from "../shared/abortUtils";
import { exportToHtml } from "./htmlExporter";
import { exportToMarkdown } from "./markdownExporter";
import { exportToLatex } from "./latexExporter";
import { exportToDocx } from "./docxExporter";
import { exportToPdfNative, exportToPdfActive, exportHtmlBlob, exportTextBlob } from "./pdfExporter";

export async function runExport(
  conversation: ParsedConversation,
  options: ExportOptions,
  signal?: AbortSignal
): Promise<string> {
  const base = sanitizeFilename(conversation.meta.title);

  switch (options.format) {
    case "json": {
      checkAborted(signal);
      const content = JSON.stringify(conversation, null, 2);
      const filename = `${base}.json`;
      exportTextBlob(content, filename, "application/json");
      return filename;
    }
    case "html": {
      checkAborted(signal);
      const html = exportToHtml(conversation, options);
      const filename = `${base}.html`;
      exportHtmlBlob(html, filename);
      return filename;
    }
    case "markdown": {
      checkAborted(signal);
      const md = exportToMarkdown(conversation, options);
      const filename = `${base}.md`;
      exportTextBlob(md, filename, "text/markdown");
      return filename;
    }
    case "latex": {
      checkAborted(signal);
      const tex = exportToLatex(conversation, options);
      const filename = `${base}.tex`;
      exportTextBlob(tex, filename, "application/x-tex");
      return filename;
    }
    case "docx":
      return exportToDocx(conversation, options, signal);
    case "pdf_native":
      return exportToPdfNative(conversation, options, signal);
    case "pdf_active":
      return exportToPdfActive(conversation, options, signal);
    default:
      throw new Error(`Unsupported format: ${options.format as string}`);
  }
}

export type { ExportFormat };
