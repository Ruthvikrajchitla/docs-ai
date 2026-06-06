import type { ExportFormat, ExportOptions, ExportTheme } from "../shared/types";
import { exportSession, type ExportDiagnostics } from "../shared/exportSession";

const ROOT_ID = "ace-export-root";

let exportInFlight = false;
let resetTimer: ReturnType<typeof setTimeout> | null = null;

export function injectExportUI(onExport: (options: ExportOptions) => void): void {
  if (document.getElementById(ROOT_ID)) return;

  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = chrome.runtime.getURL("src/content/injected.css");
  document.head.appendChild(link);

  const root = document.createElement("div");
  root.id = ROOT_ID;
  if (document.documentElement.classList.contains("dark")) {
    root.classList.add("ace-dark");
  }

  root.innerHTML = `
    <div class="ace-panel" id="ace-panel">
      <h3>Export Conversation</h3>
      <label>Format</label>
      <div class="ace-format-grid" id="ace-formats"></div>
      <label>Theme</label>
      <select id="ace-theme">
        <option value="original">Original</option>
        <option value="academic">Academic</option>
        <option value="corporate">Corporate</option>
        <option value="minimal">Minimal</option>
        <option value="dark">Dark</option>
        <option value="modern">Modern</option>
      </select>
      <label>Prompts</label>
      <select id="ace-prompts">
        <option value="yes">With User Prompts</option>
        <option value="no">Exclude User Prompts</option>
      </select>
      <div class="ace-export-active" id="ace-export-active" hidden>
        <span class="ace-exporting-label" id="ace-exporting-label">Exporting…</span>
        <button type="button" class="ace-cancel-btn" id="ace-cancel">Cancel</button>
      </div>
      <div class="ace-progress" id="ace-progress-text"></div>
      <div class="ace-progress-bar"><div class="ace-progress-fill" id="ace-progress-fill"></div></div>
      <details class="ace-debug" id="ace-debug">
        <summary>Diagnostics</summary>
        <pre class="ace-debug-body" id="ace-debug-body"></pre>
      </details>
    </div>
    <button class="ace-fab" id="ace-fab" type="button">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
      <span id="ace-fab-label">Export</span>
    </button>
  `;

  document.body.appendChild(root);

  const formats: { id: ExportFormat; label: string }[] = [
    { id: "pdf_native", label: "Native Print PDF" },
    { id: "pdf_active", label: "Active Page Print PDF" },
    { id: "docx", label: "DOCX" },
    { id: "html", label: "HTML" },
  ];

  const grid = root.querySelector("#ace-formats")!;
  formats.forEach(({ id, label }) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ace-format-btn";
    btn.textContent = label;
    btn.dataset.format = id;
    btn.addEventListener("click", () => {
      if (exportInFlight) return;
      const theme = (root.querySelector("#ace-theme") as HTMLSelectElement)
        .value as ExportTheme;
      const includePrompts = (root.querySelector("#ace-prompts") as HTMLSelectElement)
        .value === "yes";
      const darkMode =
        theme === "dark" || document.documentElement.classList.contains("dark");
      beginExport();
      onExport({
        format: id,
        theme,
        mode: "exact",
        includeImages: true,
        includeCitations: true,
        includePrompts,
        darkMode,
      });
    });
    grid.appendChild(btn);
  });

  root.querySelector("#ace-cancel")?.addEventListener("click", () => {
    if (!exportInFlight) return;
    exportSession.abort();
  });

  exportSession.subscribe(renderDiagnostics);

  const fab = root.querySelector("#ace-fab")!;
  const panel = root.querySelector("#ace-panel")!;
  fab.addEventListener("click", () => {
    if (exportInFlight) return;
    panel.classList.toggle("ace-open");
  });
}

function beginExport(): void {
  if (resetTimer) {
    clearTimeout(resetTimer);
    resetTimer = null;
  }
  exportInFlight = true;
  setExportingActive(true);
  setFormatButtonsDisabled(true);
  setExportProgress("", 5);
}

function endExport(): void {
  exportInFlight = false;
  setExportingActive(false);
  setFormatButtonsDisabled(false);
  const fabLabel = document.getElementById("ace-fab-label");
  if (fabLabel) fabLabel.textContent = "Export";
}

function setExportingActive(active: boolean): void {
  const block = document.getElementById("ace-export-active");
  const fab = document.getElementById("ace-fab") as HTMLButtonElement | null;
  const fabLabel = document.getElementById("ace-fab-label");
  if (block) block.hidden = !active;
  if (fab) fab.disabled = active;
  if (fabLabel && active) fabLabel.textContent = "Exporting…";
}

function setFormatButtonsDisabled(disabled: boolean): void {
  document.querySelectorAll("#ace-formats .ace-format-btn").forEach((btn) => {
    (btn as HTMLButtonElement).disabled = disabled;
  });
  const theme = document.getElementById("ace-theme") as HTMLSelectElement | null;
  if (theme) theme.disabled = disabled;
  const prompts = document.getElementById("ace-prompts") as HTMLSelectElement | null;
  if (prompts) prompts.disabled = disabled;
}

function renderDiagnostics(d: ExportDiagnostics): void {
  const pre = document.getElementById("ace-debug-body");
  if (!pre) return;

  const lines = [
    `Platform: ${capitalize(d.platform)}`,
    `Parser: ${d.parser || "—"}`,
    `Messages: ${d.messagesDetected}`,
    `Scroll attempts: ${d.scrollAttempts}`,
    `Scroll height: ${d.scrollHeight.toLocaleString()}`,
    `Scroll container: ${d.scrollContainer || "—"}`,
    `Stagnant checks: ${d.stagnantChecks}/3`,
    `Modals dismissed: ${d.modalsDismissed}`,
    `Stage: ${d.stage}`,
    `Format: ${d.format ? d.format.toUpperCase() : "—"}`,
    `Duration: ${(d.durationMs / 1000).toFixed(1)}s`,
  ];
  pre.textContent = lines.join("\n");
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function setExportProgress(text: string, percent: number): void {
  const textEl = document.getElementById("ace-progress-text");
  const fill = document.getElementById("ace-progress-fill");
  const exportingLabel = document.getElementById("ace-exporting-label");
  if (textEl) textEl.textContent = text;
  if (fill) fill.style.width = `${percent}%`;
  if (exportingLabel && exportInFlight && !text.toLowerCase().includes("cancel")) {
    exportingLabel.textContent = text || "Exporting…";
  }
}

export function setExportComplete(filename: string): void {
  endExport();
  setExportProgress(`Saved: ${filename}`, 100);
}

export function setExportError(message: string): void {
  endExport();
  setExportProgress(`Error: ${message}`, 0);
}

export function resetExportUI(delayMs: number): void {
  endExport();
  if (resetTimer) clearTimeout(resetTimer);
  resetTimer = setTimeout(() => {
    resetTimer = null;
    setExportProgress("", 0);
    exportSession.reset();
  }, delayMs);
}
