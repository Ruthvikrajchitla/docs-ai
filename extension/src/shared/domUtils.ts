export function cloneElementWithComputedStyles(
  el: HTMLElement
): HTMLElement {
  const clone = el.cloneNode(true) as HTMLElement;
  copyComputedStyles(el, clone);
  return clone;
}

function copyComputedStyles(
  source: Element,
  target: Element
): void {
  if (
    !(source instanceof HTMLElement) ||
    !(target instanceof HTMLElement)
  ) {
    return;
  }

  const computed = window.getComputedStyle(source);

  let cssText = "";

  for (let i = 0; i < computed.length; i++) {
    const prop = computed[i];

    let value =
      computed.getPropertyValue(prop);

    /*
     * Fix html2canvas crash:
     * unsupported color functions:
     * lab()
     * lch()
     * oklab()
     * oklch()
     */

    if (
      value.includes("lab(") ||
      value.includes("lch(") ||
      value.includes("oklab(") ||
      value.includes("oklch(")
    ) {
      continue;
    }

    cssText += `${prop}:${value};`;
  }

  target.style.cssText = cssText;

  const sourceChildren =
    source.children;

  const targetChildren =
    target.children;

  for (
    let i = 0;
    i < sourceChildren.length;
    i++
  ) {
    if (targetChildren[i]) {
      copyComputedStyles(
        sourceChildren[i],
        targetChildren[i]
      );
    }
  }
}

export function sanitizeFilename(
  name: string
): string {
  return (
    name
      .replace(/[<>:"/\\|?*]/g, "")
      .replace(/\s+/g, "_")
      .slice(0, 120) ||
    "conversation"
  );
}

export function detectDarkMode(): boolean {
  const html =
    document.documentElement;

  if (html.classList.contains("dark")) {
    return true;
  }

  const bg =
    window.getComputedStyle(
      document.body
    ).backgroundColor;

  const match = bg.match(
    /rgba?\((\d+),\s*(\d+),\s*(\d+)/
  );

  if (match) {
    const [, r, g, b] =
      match.map(Number);

    return (
      (r + g + b) / 3 < 100
    );
  }

  return window.matchMedia(
    "(prefers-color-scheme: dark)"
  ).matches;
}

export function extractText(
  el: Element
): string {
  return (
    el.textContent ?? ""
  )
    .replace(/\s+/g, " ")
    .trim();
}

export function absoluteUrl(
  src: string
): string {
  try {
    return new URL(
      src,
      window.location.href
    ).href;
  } catch {
    return src;
  }
}