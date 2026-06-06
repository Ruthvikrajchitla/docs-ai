import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { usePopupStore } from "./store";
import type { ExportFormat, Platform } from "../shared/types";
import "./popup.css";

const FORMATS: ExportFormat[] = [
  "pdf",
  "docx",
  "html",
];

const PLATFORM_LABELS: Record<Platform, string> = {
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  claude: "Claude",
  perplexity: "Perplexity",
  unknown: "Unsupported page",
};

function Popup() {
  const {
    platform,
    format,
    theme,
    loading,
    status,
    setPlatform,
    setFormat,
    setTheme,
    setLoading,
    setStatus,
  } = usePopupStore();

  useEffect(() => {
    chrome.runtime.sendMessage({ type: "GET_PLATFORM" }, (res) => {
      if (res?.platform) {
        setPlatform(res.platform as Platform, res.url ?? "");
      }
    });
  }, [setPlatform]);

  const supported =
    platform === "chatgpt" ||
    platform === "gemini" ||
    platform === "claude" ||
    platform === "perplexity";

  const handleExport = () => {
    if (!supported) {
      setStatus("Open ChatGPT, Gemini, Claude, or Perplexity to export.");
      return;
    }
    setLoading(true);
    setStatus("Opening export panel on page…");
    chrome.runtime.sendMessage({ type: "TRIGGER_EXPORT" }, (res) => {
      setLoading(false);
      if (res?.ok) {
        setStatus("Use the Export button on the page to pick a format.");
      } else {
        setStatus(res?.error ?? "Could not reach the page.");
      }
    });
  };

  return (
    <div className="popup">
      <div className="popup__brand">
        <div className="popup__logo">ACE</div>
        <div>
          <div className="popup__title">Conversation Exporter</div>
          <div className="popup__subtitle">Local · Private · Pixel-perfect</div>
        </div>
      </div>

      <span className={`badge ${supported ? "badge--ok" : "badge--warn"}`}>
        {supported ? "●" : "○"} {PLATFORM_LABELS[platform]}
      </span>

      <div className="field">
        <label>Default theme</label>
        <select value={theme} onChange={(e) => setTheme(e.target.value as typeof theme)}>
          <option value="original">Original</option>
          <option value="academic">Academic</option>
          <option value="corporate">Corporate</option>
          <option value="minimal">Minimal</option>
          <option value="dark">Dark</option>
          <option value="modern">Modern</option>
        </select>
      </div>

      <div className="field">
        <label>Preferred format</label>
        <div className="formats">
          {FORMATS.map((f) => (
            <button
              key={f}
              type="button"
              className={`format-btn ${format === f ? "active" : ""}`}
              onClick={() => setFormat(f)}
            >
              {f.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="btn-primary"
        disabled={!supported || loading}
        onClick={handleExport}
      >
        {loading ? "Working…" : "Export on this page"}
      </button>

      <p className="status">{status}</p>

      <a
        className="btn-link"
        href="http://localhost:5173/install"
        target="_blank"
        rel="noreferrer"
      >
        Installation guide →
      </a>

      <p className="privacy">
        All processing happens on your device. No chat data is sent to any server.
      </p>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Popup />);
