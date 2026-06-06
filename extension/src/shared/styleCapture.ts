import { cloneElementWithComputedStyles } from "./domUtils";

const STYLE_PROPS = [
  "color",
  "background-color",
  "background",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "font-variant",
  "font-kerning",
  "font-feature-settings",
  "font-stretch",
  "line-height",
  "text-decoration",
  "text-transform",
  "text-indent",
  "text-rendering",
  "padding",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin",
  "margin-top",
  "margin-bottom",
  "border",
  "border-radius",
  "display",
  "white-space",
  "white-space-collapse",
  "word-break",
  "overflow-wrap",
  "overflow",
  "overflow-x",
  "list-style-type",
  "text-align",
  "vertical-align",
  "box-shadow",
  "tab-size",
  "min-width",
  "max-width",
  "width",
  "position",
] as const;

const NORMAL_IS_MEANINGFUL = new Set<string>([
  "font-kerning",
  "font-stretch",
  "line-height",
  "overflow-wrap",
  "text-rendering",
  "text-transform",
  "white-space",
  "word-break",
]);

export function captureStyledHtml(source: HTMLElement): string {
  const clone = cloneElementWithComputedStyles(source);
  inlineDescendantStyles(source, clone);
  preserveVisualInlineGaps(source, clone);
  normalizeCapturedInlineFlow(clone);
  return clone.innerHTML;
}

function inlineDescendantStyles(
  sourceRoot: HTMLElement,
  cloneRoot: HTMLElement
): void {
  const sourceWalker = document.createTreeWalker(
    sourceRoot,
    NodeFilter.SHOW_ELEMENT
  );

  const cloneWalker = document.createTreeWalker(
    cloneRoot,
    NodeFilter.SHOW_ELEMENT
  );

  let sourceNode = sourceWalker.currentNode as HTMLElement;
  let cloneNode = cloneWalker.currentNode as HTMLElement;

  while (sourceNode && cloneNode) {
    applyComputedStyleInline(sourceNode, cloneNode);

    const nextSource = sourceWalker.nextNode();
    const nextClone = cloneWalker.nextNode();

    if (!nextSource || !nextClone) break;

    if (
      !(nextSource instanceof HTMLElement) ||
      !(nextClone instanceof HTMLElement)
    ) {
      break;
    }

    sourceNode = nextSource;
    cloneNode = nextClone;
  }
}

function sanitizeColor(value: string): string {
  if (!value) return value;

  const lower = value.toLowerCase();

  if (
    lower.startsWith("lab(") ||
    lower.startsWith("oklab(") ||
    lower.startsWith("lch(")
  ) {
    console.warn("Unsupported color detected:", value);
    return "inherit";
  }

  return value;
}

function applyComputedStyleInline(
  source: HTMLElement,
  target: HTMLElement
): void {
  const computed = window.getComputedStyle(source);
  const isCode = !!source.closest("pre, code");

  const parts: string[] = [];

  for (const prop of STYLE_PROPS) {
    if (!isCode) {
      const p = prop as string;
      const tag = source.tagName.toLowerCase();
      const isInlineElement =
        tag === "span" ||
        tag === "a" ||
        tag === "code" ||
        tag === "i" ||
        tag === "em" ||
        tag === "strong" ||
        tag === "b" ||
        tag === "sub" ||
        tag === "sup";

      const shouldSkip = isInlineElement
        ? (p === "position" || p === "top" || p === "right" || p === "bottom" || p === "left" || p === "line-height" || p === "color" || p === "background-color" || p === "background")
        : (
            p.startsWith("margin") ||
            p.startsWith("padding") ||
            p.startsWith("overflow") ||
            p === "position" ||
            p === "top" ||
            p === "right" ||
            p === "bottom" ||
            p === "left" ||
            p === "width" ||
            p === "min-width" ||
            p === "max-width" ||
            p === "height" ||
            p === "min-height" ||
            p === "max-height" ||
            p === "display" ||
            p === "line-height" ||
            p === "color" ||
            p === "background-color" ||
            p === "background"
          );

      if (shouldSkip) {
        continue;
      }
    }

    let value = computed.getPropertyValue(prop);

    if (!value) continue;

    value = value.trim();

    if (
      value === "initial" ||
      (value === "normal" && !NORMAL_IS_MEANINGFUL.has(prop))
    ) {
      continue;
    }

    if (
      prop === "background-color" &&
      (
        value === "transparent" ||
        value === "rgba(0, 0, 0, 0)"
      )
    ) {
      continue;
    }

    if (
      prop.includes("color") ||
      prop === "background"
    ) {
      value = sanitizeColor(value);
    }

    parts.push(`${prop}:${value}`);
  }

  if (parts.length > 0) {
    target.style.cssText =
      `${target.style.cssText};${parts.join(";")}`;
  }
}

function normalizeCapturedInlineFlow(root: HTMLElement): void {
  root.querySelectorAll<HTMLElement>("span").forEach((span) => {
    if (span.closest("pre, code")) return;

    const display = span.style.getPropertyValue("display");
    if (display !== "inline-block" && display !== "inline-flex") return;

    const hasLayoutDecoration =
      hasVisibleBackground(span) ||
      hasVisibleBorder(span) ||
      hasNonZeroPadding(span) ||
      hasNonNoneStyle(span, "transform") ||
      hasPositionOffsets(span);

    if (!hasLayoutDecoration) {
      span.style.setProperty("display", "inline");
      span.style.removeProperty("width");
      span.style.removeProperty("min-width");
      span.style.removeProperty("max-width");
      span.style.removeProperty("height");
      span.style.removeProperty("min-height");
      span.style.removeProperty("max-height");
    }
  });
}

function preserveVisualInlineGaps(
  sourceRoot: HTMLElement,
  cloneRoot: HTMLElement
): void {
  if (sourceRoot.closest("pre, code")) return;

  const sourceChildren = Array.from(sourceRoot.children);
  const cloneChildren = Array.from(cloneRoot.children);

  sourceChildren.forEach((sourceChild, index) => {
    const cloneChild = cloneChildren[index];
    if (
      sourceChild instanceof HTMLElement &&
      cloneChild instanceof HTMLElement
    ) {
      preserveVisualInlineGaps(sourceChild, cloneChild);
    }
  });

  for (let i = sourceRoot.childNodes.length - 1; i > 0; i--) {
    const previousSource = sourceRoot.childNodes[i - 1];
    const currentSource = sourceRoot.childNodes[i];
    const currentClone = cloneRoot.childNodes[i];

    if (!currentClone) continue;

    if (shouldInsertVisualSpace(previousSource, currentSource)) {
      cloneRoot.insertBefore(document.createTextNode(" "), currentClone);
    }
  }
}

function shouldInsertVisualSpace(previous: Node, current: Node): boolean {
  if (isIgnorableBoundary(previous, current)) return false;

  const previousText = previous.textContent ?? "";
  const currentText = current.textContent ?? "";
  if (!previousText.trim() || !currentText.trim()) return false;
  if (/\s$/.test(previousText) || /^\s/.test(currentText)) return false;
  if (/[\s([{"'`]$/.test(previousText)) return false;
  if (/^[\s.,;:!?%)]}>"'`]/.test(currentText)) return false;

  const previousRect = getBoundaryRect(previous, "last");
  const currentRect = getBoundaryRect(current, "first");
  if (!previousRect || !currentRect) return false;

  const previousMidY = previousRect.top + previousRect.height / 2;
  const currentMidY = currentRect.top + currentRect.height / 2;
  const sameLineTolerance = Math.max(
    4,
    Math.min(previousRect.height, currentRect.height) * 0.6
  );
  if (Math.abs(previousMidY - currentMidY) > sameLineTolerance) return false;

  const gap = currentRect.left - previousRect.right;
  return gap >= 2 && gap <= 48;
}

function isIgnorableBoundary(previous: Node, current: Node): boolean {
  const previousParent = previous.parentElement;
  const currentParent = current.parentElement;
  if (previousParent?.closest("pre, code") || currentParent?.closest("pre, code")) {
    return true;
  }

  return isBlockBoundary(previous) || isBlockBoundary(current);
}

function isBlockBoundary(node: Node): boolean {
  if (!(node instanceof HTMLElement)) return false;
  const display = window.getComputedStyle(node).display;
  return display.includes("block") || display.includes("table") || display === "list-item";
}

function getBoundaryRect(
  node: Node,
  edge: "first" | "last"
): DOMRect | undefined {
  const rects = getNodeClientRects(node);
  if (rects.length === 0) return undefined;
  return edge === "first" ? rects[0] : rects[rects.length - 1];
}

function getNodeClientRects(node: Node): DOMRect[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    if (!text.trim()) return [];
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = Array.from(range.getClientRects());
    range.detach();
    return rects;
  }

  if (node instanceof Element) {
    return Array.from(node.getClientRects());
  }

  return [];
}

function hasNonAutoStyle(el: HTMLElement, prop: string): boolean {
  const value = el.style.getPropertyValue(prop).trim();
  return !!value && value !== "auto" && value !== "none" && value !== "normal";
}

function hasNonNoneStyle(el: HTMLElement, prop: string): boolean {
  const value = el.style.getPropertyValue(prop).trim();
  return !!value && value !== "none";
}

function hasVisibleBackground(el: HTMLElement): boolean {
  const value = (
    el.style.getPropertyValue("background-color") ||
    el.style.getPropertyValue("background")
  ).toLowerCase();

  return !!value &&
    !value.includes("transparent") &&
    !/rgba?\([^)]*,\s*0(?:\.0+)?\s*\)/i.test(value);
}

function hasVisibleBorder(el: HTMLElement): boolean {
  const style = el.style.getPropertyValue("border-style").trim();
  const width = el.style.getPropertyValue("border-width").trim();
  return !!style && style !== "none" && !!width && width !== "0px";
}

function hasNonZeroPadding(el: HTMLElement): boolean {
  const padding = el.style.getPropertyValue("padding").trim();
  if (padding && !/^0(?:px)?(?:\s+0(?:px)?)*$/.test(padding)) return true;

  return [
    "padding-top",
    "padding-right",
    "padding-bottom",
    "padding-left",
  ].some((prop) => {
    const value = el.style.getPropertyValue(prop).trim();
    return !!value && value !== "0px" && value !== "0";
  });
}

function hasPositionOffsets(el: HTMLElement): boolean {
  const position = el.style.getPropertyValue("position").trim();
  if (!position || position === "static") return false;

  return ["top", "right", "bottom", "left"].some((prop) =>
    hasNonAutoStyle(el, prop)
  );
}

export function rgbToDocxHex(
  color: string
): string | undefined {
  if (!color) return undefined;

  const lower = color.toLowerCase();

  if (
    lower.startsWith("lab(") ||
    lower.startsWith("oklab(") ||
    lower.startsWith("lch(")
  ) {
    return "000000";
  }

  const rgb =
    color.match(
      /rgba?\((\d+),\s*(\d+),\s*(\d+)/
    );

  if (rgb) {
    const r = Number(rgb[1]);
    const g = Number(rgb[2]);
    const b = Number(rgb[3]);

    return [r, g, b]
      .map((n) =>
        n.toString(16).padStart(2, "0")
      )
      .join("")
      .toUpperCase();
  }

  if (color.startsWith("#")) {
    return color
      .replace("#", "")
      .toUpperCase();
  }

  return "000000";
}
