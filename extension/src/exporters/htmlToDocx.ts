import {
  Paragraph,
  TextRun,
  HeadingLevel,
  ExternalHyperlink,
  ShadingType,
  BorderStyle,
  ImageRun,
  type IParagraphOptions,
  type ParagraphChild,
} from "docx";
import { rgbToDocxHex } from "../shared/styleCapture";

const CODE_SHADING = "1E1F20";
const CODE_BORDER = "3C4043";
const CODE_TEXT = "E8EAED";
const INLINE_CODE_SHADING = "E8EAED";
const USER_SHADING = "E8EAED";

export async function htmlToDocxParagraphs(
  html: string,
  role?: string,
  includeImages = true
): Promise<Paragraph[]> {
  const root = document.createElement("div");
  root.innerHTML = html;
  const out: Paragraph[] = [];
  const userBubble = role === "user";

  for (const child of Array.from(root.childNodes)) {
    await walkBlock(child, out, userBubble, includeImages);
  }

  if (out.length === 0 && root.textContent?.trim()) {
    out.push(
      new Paragraph({
        children: [new TextRun({ text: root.textContent.trim() })],
        shading: userBubble ? userShading() : undefined,
      })
    );
  }

  return out;
}

async function walkBlock(
  node: Node,
  out: Paragraph[],
  userBubble: boolean,
  includeImages: boolean
): Promise<void> {
  if (node.nodeType === Node.TEXT_NODE) {
    const t = node.textContent?.trim();
    if (t) {
      out.push(
        new Paragraph({
          children: [new TextRun({ text: t })],
          shading: userBubble ? userShading() : undefined,
        })
      );
    }
    return;
  }

  if (!(node instanceof HTMLElement)) return;

  const tag = node.tagName.toLowerCase();

  if (tag === "pre") {
    out.push(...codeBlockToParagraphs(node));
    return;
  }

  if (tag === "img") {
    if (includeImages) {
      const image = await imageToParagraph(node as HTMLImageElement);
      if (image) out.push(image);
    }
    return;
  }

  if (/^h[1-6]$/.test(tag)) {
    const level = parseInt(tag[1], 10);
    const heading =
      level <= 1
        ? HeadingLevel.HEADING_1
        : level === 2
          ? HeadingLevel.HEADING_2
          : HeadingLevel.HEADING_3;
    out.push(
      new Paragraph({
        heading,
        children: inlineRuns(node, userBubble),
      })
    );
    return;
  }

  if (tag === "ul" || tag === "ol") {
    node.querySelectorAll(":scope > li").forEach((li, i) => {
      if (!(li instanceof HTMLElement)) return;
      const bullet = tag === "ol" ? `${i + 1}. ` : "• ";
      out.push(
        new Paragraph({
          children: [new TextRun({ text: bullet }), ...inlineRuns(li, userBubble)],
          indent: { left: 360 },
        })
      );
    });
    return;
  }

  if (tag !== "table" && tag !== "p" && tag !== "blockquote" && hasBlockChildren(node)) {
    for (const child of Array.from(node.childNodes)) {
      await walkBlock(child, out, userBubble, includeImages);
    }
    return;
  }

  if (tag === "p" || tag === "div" || tag === "blockquote") {
    const runs = inlineRuns(node, userBubble);
    if (runs.length > 0) {
      out.push(
        new Paragraph({
          children: runs,
          shading: userBubble ? userShading() : undefined,
          spacing: { after: 120 },
        })
      );
    }
    return;
  }

  if (tag === "table") {
    node.querySelectorAll("tr").forEach((tr) => {
      const cells = Array.from(tr.querySelectorAll("th, td")).map(
        (c) => c.textContent?.trim() ?? ""
      );
      if (cells.length > 0) {
        out.push(
          new Paragraph({
            children: [new TextRun({ text: cells.join(" | "), font: "Consolas" })],
            spacing: { after: 80 },
          })
        );
      }
    });
    return;
  }

  const runs = inlineRuns(node, userBubble);
  if (runs.length > 0) {
    out.push(new Paragraph({ children: runs }));
  }
}

function hasBlockChildren(el: HTMLElement): boolean {
  return !!el.querySelector("p, pre, ul, ol, h1, h2, h3, h4, table, blockquote, img");
}

async function imageToParagraph(img: HTMLImageElement): Promise<Paragraph | undefined> {
  const source =
    img.currentSrc ||
    img.src ||
    img.getAttribute("data-src") ||
    img.getAttribute("src") ||
    "";
  if (!source || source.startsWith("data:image/svg")) return undefined;

  const loaded = await loadImageData(source);
  if (!loaded) return undefined;

  const naturalWidth = img.naturalWidth || img.width || 640;
  const naturalHeight = img.naturalHeight || img.height || 360;
  const maxWidth = 520;
  const ratio = Math.min(1, maxWidth / Math.max(1, naturalWidth));

  return new Paragraph({
    children: [
      new ImageRun({
        data: loaded.data,
        type: loaded.type,
        transformation: {
          width: Math.round(naturalWidth * ratio),
          height: Math.round(naturalHeight * ratio),
        },
        altText: {
          title: img.alt || "Exported image",
          description: img.alt || "Image from exported conversation",
          name: img.alt || "conversation-image",
        },
      }),
    ],
    spacing: { before: 120, after: 120 },
  });
}

type DocxImageType = "jpg" | "png" | "gif" | "bmp";

interface LoadedImage {
  data: ArrayBuffer;
  type: DocxImageType;
}

async function loadImageData(source: string): Promise<LoadedImage | undefined> {
  try {
    if (source.startsWith("data:")) {
      return dataUrlToImage(source);
    }

    const response = await fetch(source);
    if (!response.ok) return undefined;
    const contentType = response.headers.get("content-type") ?? "";
    const type = imageTypeFromMime(contentType) ?? imageTypeFromUrl(source);
    if (!type) return undefined;

    return {
      data: await response.arrayBuffer(),
      type,
    };
  } catch {
    return undefined;
  }
}

function dataUrlToImage(source: string): LoadedImage | undefined {
  const match = source.match(/^data:(image\/[^;,]+);base64,(.+)$/i);
  if (!match) return undefined;

  const type = imageTypeFromMime(match[1]);
  if (!type) return undefined;

  const binary = atob(match[2]);
  const data = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    data[i] = binary.charCodeAt(i);
  }

  return { data: data.buffer, type };
}

function imageTypeFromMime(mime: string): DocxImageType | undefined {
  const lower = mime.toLowerCase();
  if (lower.includes("png")) return "png";
  if (lower.includes("jpeg") || lower.includes("jpg")) return "jpg";
  if (lower.includes("gif")) return "gif";
  if (lower.includes("bmp")) return "bmp";
  return undefined;
}

function imageTypeFromUrl(url: string): DocxImageType | undefined {
  const clean = url.split("?")[0].split("#")[0].toLowerCase();
  if (clean.endsWith(".png")) return "png";
  if (clean.endsWith(".jpg") || clean.endsWith(".jpeg")) return "jpg";
  if (clean.endsWith(".gif")) return "gif";
  if (clean.endsWith(".bmp")) return "bmp";
  return undefined;
}

function codeBlockToParagraphs(pre: HTMLElement): Paragraph[] {
  const codeEl = pre.querySelector("code") ?? pre;
  const paragraphs: Paragraph[] = [];
  const codeStyle = getCodeBlockStyle(pre, codeEl);

  if (codeEl.querySelector("span[style], span[class]")) {
    const lines = splitCodeIntoLines(codeEl, codeStyle);
    for (const lineRuns of lines) {
      paragraphs.push(
        new Paragraph({
          children:
            lineRuns.length > 0
              ? lineRuns
              : [codeTextRun(" ", codeStyle.textColor, codeStyle.size)],
          ...codeParagraphOptions(codeStyle),
        })
      );
    }
  } else if (looksLikeJson(codeEl.textContent ?? "")) {
    const lines = jsonCodeRuns(codeEl.textContent ?? "", codeStyle);
    for (const lineRuns of lines) {
      paragraphs.push(
        new Paragraph({
          children:
            lineRuns.length > 0
              ? lineRuns
              : [codeTextRun(" ", codeStyle.textColor, codeStyle.size)],
          ...codeParagraphOptions(codeStyle),
        })
      );
    }
  } else {
    for (const line of (codeEl.textContent ?? "").split("\n")) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: line || " ",
              font: "Consolas",
              size: codeStyle.size,
              color: codeStyle.textColor,
            }),
          ],
          ...codeParagraphOptions(codeStyle),
        })
      );
    }
  }

  paragraphs.push(new Paragraph({ text: "", spacing: { after: 120 } }));
  return paragraphs;
}

function splitCodeIntoLines(
  codeEl: HTMLElement,
  codeStyle: CodeBlockStyle
): ParagraphChild[][] {
  const lines: ParagraphChild[][] = [[]];

  const walk = (node: Node, inheritedColor: string) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? "";
      const parts = text.split("\n");
      parts.forEach((part, i) => {
        if (i > 0) {
          lines.push([]);
        }
        if (part) {
          lines[lines.length - 1].push(
            codeTextRun(part, inheritedColor, codeStyle.size)
          );
        }
      });
      return;
    }

    if (node instanceof HTMLElement) {
      const tag = node.tagName.toLowerCase();
      const isLineBreak = tag === "br";
      const display = node.style?.display || "";
      const isBlock =
        tag === "div" ||
        tag === "p" ||
        display === "block" ||
        display.includes("flex") ||
        node.classList.contains("hljs-ln-line") ||
        node.classList.contains("line") ||
        node.classList.contains("code-line");

      if (isLineBreak) {
        lines.push([]);
        return;
      }

      if (isBlock) {
        if (lines[lines.length - 1].length > 0) {
          lines.push([]);
        }
      }

      const runColor = getRunColor(node);
      const color = runColor
        ? ensureReadableCodeText(codeStyle.background, runColor)
        : inheritedColor;

      node.childNodes.forEach((child) => walk(child, color));

      if (isBlock) {
        if (lines[lines.length - 1].length > 0) {
          lines.push([]);
        }
      }
    }
  };

  codeEl.childNodes.forEach((child) => walk(child, codeStyle.textColor));
  
  return lines.filter((l, idx) => {
    if (l.length > 0) return true;
    if (idx === 0 || idx === lines.length - 1) return false;
    return true;
  });
}


function looksLikeJson(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (
    !(
      (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
      (trimmed.startsWith("[") && trimmed.endsWith("]"))
    )
  ) {
    return false;
  }

  try {
    JSON.parse(trimmed);
    return true;
  } catch {
    return /"[^"]+"\s*:/.test(trimmed);
  }
}

function jsonCodeRuns(
  text: string,
  codeStyle: CodeBlockStyle
): ParagraphChild[][] {
  const tokenPattern =
    /("(?:\\.|[^"\\])*"\s*:)|("(?:\\.|[^"\\])*")|\b(true|false|null)\b|-?\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b|[{}\[\],:]/gi;

  return text.split("\n").map((line) => {
    const runs: ParagraphChild[] = [];
    let cursor = 0;
    for (const match of line.matchAll(tokenPattern)) {
      const index = match.index ?? 0;
      if (index > cursor) {
        runs.push(codeTextRun(line.slice(cursor, index), codeStyle.textColor, codeStyle.size));
      }

      const token = match[0];
      runs.push(codeTextRun(token, jsonTokenColor(token, codeStyle.textColor), codeStyle.size));
      cursor = index + token.length;
    }

    if (cursor < line.length) {
      runs.push(codeTextRun(line.slice(cursor), codeStyle.textColor, codeStyle.size));
    }

    return runs;
  });
}

function jsonTokenColor(token: string, fallback: string): string {
  if (/^"/.test(token) && token.trim().endsWith(":")) return "7DD3FC";
  if (/^"/.test(token)) return "A7F3D0";
  if (/^(true|false|null)$/i.test(token)) return "FCA5A5";
  if (/^-?\d/.test(token)) return "FDE68A";
  if (/^[{}\[\],:]$/.test(token)) return "CBD5E1";
  return fallback;
}

interface CodeBlockStyle {
  background: string;
  border: string;
  textColor: string;
  size: number;
  line: number;
}

function getCodeBlockStyle(pre: HTMLElement, codeEl: HTMLElement): CodeBlockStyle {
  const preStyle = parseStyleDeclaration(pre.getAttribute("style") ?? "");
  const codeStyle = parseStyleDeclaration(codeEl.getAttribute("style") ?? "");
  const background =
    styleColor(preStyle, "background-color") ??
    styleColor(preStyle, "background") ??
    styleColor(codeStyle, "background-color") ??
    CODE_SHADING;
  const capturedTextColor =
    styleColor(codeStyle, "color") ??
    styleColor(preStyle, "color") ??
    CODE_TEXT;
  const textColor = ensureReadableCodeText(background, capturedTextColor);

  return {
    background,
    border: styleColor(preStyle, "border-color") ?? CODE_BORDER,
    textColor,
    size: cssPxToHalfPoints(codeStyle["font-size"] ?? preStyle["font-size"], 20),
    line: cssLineHeightToTwips(codeStyle["line-height"] ?? preStyle["line-height"], 240),
  };
}

function ensureReadableCodeText(background: string, textColor: string): string {
  const bgLuma = relativeLuma(background);
  const textLuma = relativeLuma(textColor);
  if (bgLuma === undefined || textLuma === undefined) return textColor;

  if (bgLuma < 90 && textLuma < 120) return CODE_TEXT;
  if (bgLuma > 190 && textLuma > 200) return "1F1F1F";
  return textColor;
}

function relativeLuma(hex: string): number | undefined {
  const normalized = hex.replace("#", "").trim();
  if (!/^[0-9a-f]{3}$/i.test(normalized) && !/^[0-9a-f]{6}$/i.test(normalized)) {
    return undefined;
  }

  let r = 0, g = 0, b = 0;
  if (normalized.length === 3) {
    r = parseInt(normalized[0] + normalized[0], 16);
    g = parseInt(normalized[1] + normalized[1], 16);
    b = parseInt(normalized[2] + normalized[2], 16);
  } else {
    r = parseInt(normalized.slice(0, 2), 16);
    g = parseInt(normalized.slice(2, 4), 16);
    b = parseInt(normalized.slice(4, 6), 16);
  }
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ensureReadableInlineColor(
  textColor: string | undefined,
  shadingColor: string | undefined,
  userBubble: boolean
): string | undefined {
  if (!textColor) return undefined;

  const hex = textColor.replace("#", "").trim();
  const luma = relativeLuma(hex);
  if (luma !== undefined && luma > 200) {
    const bg = shadingColor || (userBubble ? USER_SHADING : "FFFFFF");
    const bgLuma = relativeLuma(bg);
    if (bgLuma !== undefined && bgLuma > 150) {
      return "1F1F1F";
    }
  }
  return textColor;
}

function codeParagraphOptions(
  style: CodeBlockStyle
): Pick<IParagraphOptions, "shading" | "spacing" | "indent" | "border"> {
  return {
    shading: codeShading(style.background),
    spacing: { after: 0, line: style.line },
    indent: { left: 180, right: 180 },
    border: {
      left: { style: BorderStyle.SINGLE, size: 6, color: style.border, space: 4 },
      right: { style: BorderStyle.SINGLE, size: 6, color: style.border, space: 4 },
    },
  };
}

function codeTextRun(text: string, color: string, size: number): TextRun {
  return new TextRun({
    text,
    font: "Consolas",
    size,
    color,
  });
}

function getRunColor(el: HTMLElement | null): string | undefined {
  if (!el) return undefined;
  const style = el.getAttribute("style") ?? "";
  const m = style.match(/color:\s*([^;]+)/i);
  if (m) return rgbToDocxHex(m[1].trim());
  return undefined;
}

function inlineRuns(node: HTMLElement, userBubble = false): ParagraphChild[] {
  const runs: ParagraphChild[] = [];

  const walk = (n: Node, inherited: InheritedStyle) => {
    if (n.nodeType === Node.TEXT_NODE) {
      const text = n.textContent ?? "";
      if (!text) return;
      
      const runColor = ensureReadableInlineColor(inherited.color, inherited.shading, userBubble);
      
      runs.push(
        new TextRun({
          text,
          bold: inherited.bold,
          italics: inherited.italic,
          underline: inherited.underline ? {} : undefined,
          font: inherited.mono ? "Consolas" : undefined,
          color: runColor,
          size: inherited.size,
          shading: inherited.shading ? codeShading(inherited.shading) : undefined,
        })
      );
      return;
    }

    if (!(n instanceof HTMLElement)) return;

    const tag = n.tagName.toLowerCase();
    if (tag === "pre") return;

    const style = parseInlineStyle(n);
    const next: InheritedStyle = {
      bold: inherited.bold || tag === "strong" || tag === "b" || style.fontWeight >= 600,
      italic: inherited.italic || tag === "em" || tag === "i" || style.italic,
      underline: inherited.underline || tag === "u" || style.underline,
      mono: inherited.mono || tag === "code",
      color: style.color ?? inherited.color,
      size: inherited.size,
      shading:
        tag === "code" && !n.closest("pre")
          ? style.backgroundColor ?? INLINE_CODE_SHADING
          : inherited.shading,
    };

    if (tag === "a") {
      const href = n.getAttribute("href");
      const label = n.textContent ?? href ?? "";
      if (href?.startsWith("http")) {
        runs.push(
          new ExternalHyperlink({
            children: [new TextRun({ text: label, style: "Hyperlink", color: "0B57D0" })],
            link: href,
          })
        );
      } else if (label) {
        runs.push(new TextRun({ text: label, color: "0B57D0" }));
      }
      return;
    }

    if (tag === "br") {
      runs.push(new TextRun({ text: "", break: 1 }));
      return;
    }

    n.childNodes.forEach((child) => walk(child, next));
  };

  walk(node, {
    bold: false,
    italic: false,
    underline: false,
    mono: false,
    color: undefined,
    size: 22,
    shading: undefined,
  });

  return runs;
}

interface InheritedStyle {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  mono: boolean;
  color?: string;
  size: number;
  shading?: string;
}

function parseInlineStyle(el: HTMLElement): {
  color?: string;
  backgroundColor?: string;
  fontWeight: number;
  italic: boolean;
  underline: boolean;
} {
  const styles = parseStyleDeclaration(el.getAttribute("style") ?? "");
  let color: string | undefined;
  let backgroundColor: string | undefined;
  let fontWeight = 400;
  let italic = false;
  let underline = false;

  if (styles.color) color = rgbToDocxHex(styles.color);
  backgroundColor =
    styleColor(styles, "background-color") ??
    styleColor(styles, "background");

  if (styles["font-weight"]) {
    fontWeight =
      styles["font-weight"] === "bold"
        ? 700
        : parseInt(styles["font-weight"], 10) || 400;
  }

  if (styles["font-style"] === "italic") italic = true;
  if (styles["text-decoration"]?.includes("underline")) underline = true;

  return { color, backgroundColor, fontWeight, italic, underline };
}

function parseStyleDeclaration(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  raw.split(";").forEach((part) => {
    const index = part.indexOf(":");
    if (index === -1) return;
    const key = part.slice(0, index).trim().toLowerCase();
    const value = part.slice(index + 1).trim();
    if (key && value) out[key] = value;
  });
  return out;
}

function styleColor(
  styles: Record<string, string>,
  prop: string
): string | undefined {
  const value = styles[prop];
  if (!value) return undefined;

  const lower = value.toLowerCase();
  if (
    lower.includes("transparent") ||
    lower === "inherit" ||
    lower === "initial" ||
    /rgba?\([^)]*,\s*0(?:\.0+)?\s*\)/i.test(lower)
  ) {
    return undefined;
  }

  return rgbToDocxHex(value);
}

function cssPxToHalfPoints(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const px = value.match(/([\d.]+)px/i);
  if (px) return Math.max(14, Math.round(Number(px[1]) * 1.5));

  const pt = value.match(/([\d.]+)pt/i);
  if (pt) return Math.max(14, Math.round(Number(pt[1]) * 2));

  return fallback;
}

function cssLineHeightToTwips(
  value: string | undefined,
  fallback: number
): number {
  if (!value || value === "normal") return fallback;

  const px = value.match(/([\d.]+)px/i);
  if (px) return Math.max(180, Math.round(Number(px[1]) * 15));

  const unitless = Number(value);
  if (Number.isFinite(unitless) && unitless > 0) {
    return Math.max(180, Math.round(unitless * 240));
  }

  return fallback;
}

function userShading(): IParagraphOptions["shading"] {
  return {
    type: ShadingType.CLEAR,
    fill: USER_SHADING,
    color: USER_SHADING,
  };
}

function codeShading(fill = CODE_SHADING): IParagraphOptions["shading"] {
  return {
    type: ShadingType.CLEAR,
    fill,
    color: fill,
  };
}
