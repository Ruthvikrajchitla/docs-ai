import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { saveAs } from "file-saver";
import type { ExportOptions, ParsedConversation } from "../shared/types";
import { checkAborted, sleepAbortable } from "../shared/abortUtils";
import { exportSession } from "../shared/exportSession";
import { exportToHtml } from "./htmlExporter";
import { sanitizeFilename } from "../shared/domUtils";
import {
  getPdfBackgroundColor,
  getPdfRenderWidth,
} from "./platformThemes";

const JPEG_QUALITY = 0.9;
const CHUNKED_MESSAGE_THRESHOLD = 6;

export async function exportToPdf(
  conversation: ParsedConversation,
  options: ExportOptions,
  signal?: AbortSignal
): Promise<string> {
  checkAborted(signal);

  const html = exportToHtml(conversation, options);
  const width = getPdfRenderWidth(conversation.meta.platform);
  const bgColor = getPdfBackgroundColor(conversation.meta.platform);

  const iframe = document.createElement("iframe");
  iframe.style.cssText = `position:fixed;left:-9999px;top:0;width:${width}px;height:100vh;border:none;`;
  document.body.appendChild(iframe);

  const removeIframe = () => {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  };
  exportSession.registerCleanup(removeIframe);
  signal?.addEventListener("abort", removeIframe, { once: true });

  const doc = iframe.contentDocument;
  if (!doc) throw new Error("Could not create export frame");

  doc.open();
  doc.write(html);
  doc.close();

  await waitForRender(doc, signal);

  checkAborted(signal);

  const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const scale = getAdaptiveScale(conversation.messages.length, doc.body.scrollHeight);
  let isFirstPage = true;

  const sections = collectPdfSections(doc);
  const useChunks =
    conversation.messages.length >= CHUNKED_MESSAGE_THRESHOLD ||
    doc.body.scrollHeight > 12000;

  try {
    if (useChunks && sections.length > 0) {
      for (const section of sections) {
        checkAborted(signal);
        isFirstPage = await renderSectionToPdf(
          pdf,
          section,
          { scale, bgColor, pageWidth, pageHeight, width },
          isFirstPage,
          signal
        );
      }
    } else {
      checkAborted(signal);
      isFirstPage = await renderSectionToPdf(
        pdf,
        doc.body,
        { scale, bgColor, pageWidth, pageHeight, width },
        isFirstPage,
        signal
      );
    }

    checkAborted(signal);
    const filename = `${sanitizeFilename(conversation.meta.title)}.pdf`;
    pdf.save(filename);
    return filename;
  } finally {
    removeIframe();
  }
}

function collectPdfSections(doc: Document): HTMLElement[] {
  const parts: HTMLElement[] = [];
  const header = doc.querySelector(".doc-header");
  if (header instanceof HTMLElement) parts.push(header);

  doc.querySelectorAll(".message").forEach((el) => {
    if (el instanceof HTMLElement) parts.push(el);
  });

  const refs = doc.querySelector(".references");
  if (refs instanceof HTMLElement) parts.push(refs);

  const footer = doc.querySelector(".doc-footer");
  if (footer instanceof HTMLElement) parts.push(footer);

  return parts;
}

interface RenderOpts {
  scale: number;
  bgColor: string;
  pageWidth: number;
  pageHeight: number;
  width: number;
}

async function renderSectionToPdf(
  pdf: jsPDF,
  element: HTMLElement,
  opts: RenderOpts,
  isFirstPage: boolean,
  signal?: AbortSignal
): Promise<boolean> {
  checkAborted(signal);

  const height = element.offsetHeight || element.scrollHeight;
  if (height < 2) return isFirstPage;

  const canvas = await html2canvas(element, {
    scale: opts.scale,
    backgroundColor: opts.bgColor,
    useCORS: true,
    allowTaint: true,
    logging: false,
    windowWidth: opts.width,
    onclone: (clonedDoc) => {
      stabilizeCodeBlocksInClone(clonedDoc);
    },
  });

  const imgWidth = opts.pageWidth;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;
  const imageFormat = "JPEG";
  const imgData = canvas.toDataURL("image/jpeg", JPEG_QUALITY);

  let heightLeft = imgHeight;
  let yOffset = 0;

  while (heightLeft > 0) {
    checkAborted(signal);
    if (!isFirstPage) pdf.addPage();
    isFirstPage = false;

    pdf.addImage(imgData, imageFormat, 0, -yOffset, imgWidth, imgHeight);
    heightLeft -= opts.pageHeight;
    yOffset += opts.pageHeight;
  }

  return isFirstPage;
}

function stabilizeCodeBlocksInClone(doc: Document): void {
  doc.querySelectorAll<HTMLElement>("pre").forEach((pre) => {
    const code = pre.querySelector<HTMLElement>("code") ?? pre;
    pre.style.setProperty("overflow", "visible", "important");
    pre.style.setProperty("height", "auto", "important");
    pre.style.setProperty("max-height", "none", "important");
    pre.style.setProperty("line-height", "1.5", "important");

    code.style.setProperty("white-space", "pre-wrap", "important");
    code.style.setProperty("overflow-wrap", "break-word", "important");
    code.style.setProperty("font-family", 'Consolas, "Courier New", monospace', "important");
    code.style.setProperty("overflow", "visible", "important");
    code.style.setProperty("height", "auto", "important");
    code.style.setProperty("max-height", "none", "important");
    code.style.setProperty("line-height", "1.5", "important");

    const bg = doc.defaultView?.getComputedStyle(pre).backgroundColor ?? "";
    const codeColor = doc.defaultView?.getComputedStyle(code).color ?? "";
    if (!hasReadableContrast(bg, codeColor)) {
      code.style.setProperty("color", readableTextForBackground(bg), "important");
    }

    pre.querySelectorAll<HTMLElement>("*").forEach((el) => {
      el.style.setProperty("overflow", "visible", "important");
      el.style.setProperty("height", "auto", "important");
      el.style.setProperty("max-height", "none", "important");
      el.style.setProperty("position", "static", "important");
      el.style.setProperty("line-height", "inherit", "important");
    });

    let parent = pre.parentElement;
    while (parent && !parent.classList.contains("message__body")) {
      parent.style.setProperty("overflow", "visible", "important");
      parent.style.setProperty("height", "auto", "important");
      parent.style.setProperty("max-height", "none", "important");
      parent.style.setProperty("max-width", "none", "important");
      parent.style.setProperty("width", "auto", "important");
      parent = parent.parentElement;
    }

    code.querySelectorAll<HTMLElement>("span").forEach((span) => {
      const spanColor = doc.defaultView?.getComputedStyle(span).color ?? "";
      if (!hasReadableContrast(bg, spanColor)) {
        span.style.setProperty("color", readableTextForBackground(bg), "important");
      }
      span.style.setProperty("background", "transparent", "important");
    });
  });
}

function hasReadableContrast(background: string, foreground: string): boolean {
  const bgLuma = colorLuma(background);
  const fgLuma = colorLuma(foreground);
  if (bgLuma === undefined || fgLuma === undefined) return true;
  return Math.abs(bgLuma - fgLuma) >= 85;
}

function readableTextForBackground(background: string): string {
  const bgLuma = colorLuma(background);
  return bgLuma !== undefined && bgLuma > 150 ? "#111827" : "#f8fafc";
}

function colorLuma(color: string): number | undefined {
  const rgb = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!rgb) return undefined;

  const r = Number(rgb[1]);
  const g = Number(rgb[2]);
  const b = Number(rgb[3]);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getAdaptiveScale(messageCount: number, contentHeight: number): number {
  if (messageCount > 80 || contentHeight > 25000) return 1;
  if (messageCount > 40 || contentHeight > 14000) return 1.15;
  if (messageCount > 15 || contentHeight > 8000) return 1.35;
  return 1.75;
}

async function waitForRender(doc: Document, signal?: AbortSignal): Promise<void> {
  if (doc.fonts?.ready) {
    try {
      await Promise.race([
        doc.fonts.ready,
        sleepAbortable(2000, signal),
      ]);
    } catch (err) {
      if (signal?.aborted) throw err;
    }
  }

  await nextFrame(doc, signal);
  await nextFrame(doc, signal);
  await waitForImages(doc, signal);

  // Force layout after fonts and animation frames so html2canvas sees stable metrics.
  void doc.body.scrollHeight;
  await sleepAbortable(500, signal);
}

async function waitForImages(doc: Document, signal?: AbortSignal): Promise<void> {
  const images = Array.from(doc.images).filter((img) => !img.complete);
  if (images.length === 0) return;

  await Promise.race([
    Promise.all(
      images.map((img) =>
        img.decode?.().catch(() => undefined) ??
        new Promise<void>((resolve) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        })
      )
    ),
    sleepAbortable(2500, signal),
  ]);
}

async function nextFrame(doc: Document, signal?: AbortSignal): Promise<void> {
  checkAborted(signal);
  const win = doc.defaultView;
  if (!win) {
    await sleepAbortable(16, signal);
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const abort = () => reject(new DOMException("Export aborted", "AbortError"));
    signal?.addEventListener("abort", abort, { once: true });
    win.requestAnimationFrame(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    });
  });
}

export function exportHtmlBlob(html: string, filename: string): void {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  saveAs(blob, filename);
}

export function exportTextBlob(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  saveAs(blob, filename);
}

export async function exportToPdfNative(
  conversation: ParsedConversation,
  options: ExportOptions,
  signal?: AbortSignal
): Promise<string> {
  checkAborted(signal);

  const html = exportToHtml(conversation, options);
  const width = getPdfRenderWidth(conversation.meta.platform);

  const iframe = document.createElement("iframe");
  iframe.style.cssText = `position:fixed;left:-9999px;top:0;width:${width}px;height:100vh;border:none;`;
  document.body.appendChild(iframe);

  const removeIframe = () => {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  };
  exportSession.registerCleanup(removeIframe);
  signal?.addEventListener("abort", removeIframe, { once: true });

  const doc = iframe.contentDocument;
  if (!doc) throw new Error("Could not create export frame");

  doc.open();
  doc.write(html);
  doc.close();

  await waitForRender(doc, signal);
  checkAborted(signal);

  const style = doc.createElement("style");
  style.textContent = `
    @media print {
      @page {
        margin: 15mm 15mm 15mm 15mm !important;
      }
      * {
        -webkit-user-select: text !important;
        user-select: text !important;
      }
      html, body {
        background: transparent !important;
        color: #000000 !important;
        margin: 0 !important;
        padding: 0 !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .message {
        page-break-inside: auto !important;
        break-inside: auto !important;
      }
      pre {
        page-break-inside: auto !important;
        break-inside: auto !important;
        white-space: pre-wrap !important;
        word-wrap: break-word !important;
      }
    }
  `;
  doc.head.appendChild(style);

  try {
    const win = iframe.contentWindow;
    if (!win) throw new Error("Could not get iframe window");

    win.focus();

    // Register async cleanup so the iframe isn't destroyed immediately.
    // Destruction during print spooling causes Chrome to fail generating vector text / pages.
    const cleanup = () => {
      setTimeout(removeIframe, 3000);
    };
    win.addEventListener("afterprint", cleanup, { once: true });
    // Safety fallback cleanup in case afterprint doesn't fire
    setTimeout(cleanup, 120000);

    win.print();

    const filename = `${sanitizeFilename(conversation.meta.title)}.pdf`;
    return filename;
  } catch (err) {
    removeIframe();
    throw err;
  }
}

export async function exportToPdfActive(
  conversation: ParsedConversation,
  options: ExportOptions,
  signal?: AbortSignal
): Promise<string> {
  checkAborted(signal);

  // Parse HTML string generated by HTML exporter to extract styles and body
  const html = exportToHtml(conversation, options);
  const parser = new DOMParser();
  const parsedDoc = parser.parseFromString(html, "text/html");
  const styles = Array.from(parsedDoc.querySelectorAll("style, link")).map(el => el.outerHTML).join("\n");
  const bodyContent = parsedDoc.body.innerHTML;

  // Create temporary container for non-virtualized full chat printing
  const container = document.createElement("div");
  container.id = "ace-print-active-root";
  container.innerHTML = `
    ${styles}
    <div class="ace-print-wrapper">
      ${bodyContent}
    </div>
  `;
  document.body.appendChild(container);

  const style = document.createElement("style");
  style.id = "ace-active-print-style";
  style.textContent = `
    @media print {
      body > *:not(#ace-print-active-root) {
        display: none !important;
      }
      
      #ace-print-active-root {
        display: block !important;
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        width: 100% !important;
        height: auto !important;
        overflow: visible !important;
        background: transparent !important;
      }

      #ace-print-active-root, #ace-print-active-root * {
        overflow: visible !important;
        max-height: none !important;
      }

      .ace-print-wrapper {
        padding: 20mm !important;
        width: 100% !important;
        max-width: 800px !important;
        margin-inline: auto !important;
      }

      * {
        -webkit-user-select: text !important;
        user-select: text !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      
      .message {
        page-break-inside: auto !important;
        break-inside: auto !important;
        margin-bottom: 2rem !important;
      }
      
      .message__body {
        line-height: 1.625 !important;
        font-size: 11pt !important;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
      }
      
      .message__body p {
        margin-top: 0 !important;
        margin-bottom: 0.95rem !important;
        line-height: 1.625 !important;
      }
      
      .message__body li {
        margin-bottom: 0.4rem !important;
        line-height: 1.625 !important;
      }

      .message__body ul, .message__body ol {
        margin-top: 0.4rem !important;
        margin-bottom: 0.95rem !important;
        padding-left: 1.5rem !important;
      }

      .message__body h1, .message__body h2, .message__body h3, .message__body h4 {
        margin-top: 1.5rem !important;
        margin-bottom: 0.75rem !important;
        line-height: 1.35 !important;
        font-weight: 600 !important;
      }
      
      pre, code {
        page-break-inside: auto !important;
        break-inside: auto !important;
        white-space: pre-wrap !important;
        word-wrap: break-word !important;
      }
      
      pre {
        margin: 1.25rem 0 !important;
        line-height: 1.5 !important;
      }
    }
  `;

  document.head.appendChild(style);

  try {
    const cleanup = () => {
      const elStyle = document.getElementById("ace-active-print-style");
      if (elStyle) elStyle.remove();
      const elContainer = document.getElementById("ace-print-active-root");
      if (elContainer) elContainer.remove();
    };
    
    window.addEventListener("afterprint", cleanup, { once: true });
    // Safety timeout in case afterprint doesn't fire
    setTimeout(cleanup, 60000);

    window.print();

    const filename = `${sanitizeFilename(conversation.meta.title)}.pdf`;
    return filename;
  } catch (err) {
    const elStyle = document.getElementById("ace-active-print-style");
    if (elStyle) elStyle.remove();
    const elContainer = document.getElementById("ace-print-active-root");
    if (elContainer) elContainer.remove();
    throw err;
  }
}
