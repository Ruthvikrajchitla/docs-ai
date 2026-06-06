import { useState } from "react";

const browsers = [
  { name: "Google Chrome", note: "chrome://extensions" },
  { name: "Microsoft Edge", note: "edge://extensions" },
  { name: "Brave", note: "brave://extensions" },
  { name: "Arc", note: "arc://extensions" },
  { name: "Opera", note: "opera://extensions" },
];

export default function InstallPage() {
  const [copied, setCopied] = useState(false);
  const extPath = "extension/dist (after npm run build:ext)";

  const copyPath = () => {
    void navigator.clipboard.writeText(extPath);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold">Install the Extension</h1>
      <p className="mt-3 text-slate-400">
        Get the fully-featured, 100% private conversation exporter extension. Works with ChatGPT, Gemini, Claude, and Perplexity.
      </p>

      <div className="mt-8 flex flex-col items-start gap-4 glass rounded-2xl p-6 border border-indigo-500/20 bg-indigo-500/5">
        <h2 className="text-lg font-semibold text-indigo-300">Ready to download?</h2>
        <p className="text-sm text-slate-300">
          Download the pre-packaged zip archive containing the built extension files. Safe, local, and completely free.
        </p>
        <a
          href="/ace-extension.zip"
          download="ace-extension.zip"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-500 transition-all cursor-pointer"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" className="mr-1">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download Extension Bundle (.zip)
        </a>
      </div>

      <div className="mt-10 space-y-8">
        <section className="glass rounded-2xl p-6 border border-indigo-500/10">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600/30 text-indigo-300 font-bold text-sm">1</span>
            <h2 className="text-lg font-semibold text-indigo-300">
              Extract the Bundle (.zip)
            </h2>
          </div>
          <p className="mt-3 text-sm text-slate-300 leading-relaxed">
            Locate the downloaded <code className="text-indigo-300">ace-extension.zip</code> file in your downloads folder. 
            Right-click and select <strong>Extract All</strong> (Windows) or double-click (Mac) to extract the files. 
            This creates a folder containing the extension assets (e.g., <code className="text-indigo-300">dist</code>). Keep this folder in a safe place, as deleting it will disable the extension.
          </p>
        </section>

        <section className="glass rounded-2xl p-6 border border-indigo-500/10">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600/30 text-indigo-300 font-bold text-sm">2</span>
            <h2 className="text-lg font-semibold text-indigo-300">
              Load Unpacked in your Browser
            </h2>
          </div>
          <ol className="mt-4 list-decimal list-inside space-y-3 text-slate-300 text-sm leading-relaxed">
            <li>
              Open your browser's extension page:
              <div className="mt-2 ml-6 grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg bg-slate-900/50 p-2.5 border border-slate-800">
                  <span className="font-medium block text-slate-200">Chrome</span>
                  <code className="text-xs text-indigo-300">chrome://extensions</code>
                </div>
                <div className="rounded-lg bg-slate-900/50 p-2.5 border border-slate-800">
                  <span className="font-medium block text-slate-200">Edge</span>
                  <code className="text-xs text-indigo-300">edge://extensions</code>
                </div>
                <div className="rounded-lg bg-slate-900/50 p-2.5 border border-slate-800">
                  <span className="font-medium block text-slate-200">Brave</span>
                  <code className="text-xs text-indigo-300">brave://extensions</code>
                </div>
                <div className="rounded-lg bg-slate-900/50 p-2.5 border border-slate-800">
                  <span className="font-medium block text-slate-200">Opera</span>
                  <code className="text-xs text-indigo-300">opera://extensions</code>
                </div>
              </div>
            </li>
            <li className="mt-3">
              Enable **Developer mode** using the toggle switch located in the <strong>top-right corner</strong> of the extensions page.
            </li>
            <li>
              Click the **Load unpacked** button located in the <strong>top-left corner</strong> of the page.
            </li>
            <li>
              In the file browser dialog, select the extracted folder containing the extension assets (the folder containing <code className="text-indigo-300">manifest.json</code>).
            </li>
            <li className="mt-2 text-amber-300/90 font-medium list-none bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 leading-relaxed">
              <strong>⚠️ Critical Tip:</strong> Chrome's dialog is a <em>Folder Picker</em>, not a file viewer. It will hide all files (like code files and <code className="text-amber-200">manifest.json</code>) inside the selection screen. <strong>Do not double-click to search for files.</strong> Simply click on the unzipped folder to highlight it, and click <strong>"Select Folder"</strong> (or "Select") at the bottom of the window.
            </li>
          </ol>
        </section>

        <section className="glass rounded-2xl p-6 border border-indigo-500/10">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600/30 text-indigo-300 font-bold text-sm">3</span>
            <h2 className="text-lg font-semibold text-indigo-300">
              Pin the Extension for Quick Access (Recommended)
            </h2>
          </div>
          <p className="mt-3 text-sm text-slate-300 leading-relaxed">
            To easily configure export options and defaults:
          </p>
          <ol className="mt-2 list-decimal list-inside space-y-2 text-slate-300 text-sm">
            <li>Click the extensions puzzle piece icon (🧩) in your browser toolbar (top-right of your window).</li>
            <li>Locate <strong>AI Conversation Exporter (ACE)</strong> in the list.</li>
            <li>Click the pin icon (📌) next to it so it stays visible on your toolbar.</li>
          </ol>
        </section>

        <section className="glass rounded-2xl p-6 border border-indigo-500/10">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600/30 text-indigo-300 font-bold text-sm">4</span>
            <h2 className="text-lg font-semibold text-indigo-300">Open an AI Tool & Export</h2>
          </div>
          <p className="mt-3 text-sm text-slate-300 leading-relaxed">
            The extension injects a floating UI directly on supported AI platforms.
          </p>
          <ol className="mt-3 list-decimal list-inside space-y-2 text-slate-300 text-sm">
            <li>Navigate to any supported platform:
              <div className="mt-2 ml-6 flex flex-wrap gap-2 text-indigo-400">
                <a href="https://chatgpt.com" target="_blank" rel="noreferrer" className="rounded-lg bg-indigo-500/10 border border-indigo-500/25 px-3 py-1.5 hover:bg-indigo-500/20 transition-all hover:underline">ChatGPT</a>
                <a href="https://gemini.google.com" target="_blank" rel="noreferrer" className="rounded-lg bg-indigo-500/10 border border-indigo-500/25 px-3 py-1.5 hover:bg-indigo-500/20 transition-all hover:underline">Gemini</a>
                <a href="https://claude.ai" target="_blank" rel="noreferrer" className="rounded-lg bg-indigo-500/10 border border-indigo-500/25 px-3 py-1.5 hover:bg-indigo-500/20 transition-all hover:underline">Claude</a>
                <a href="https://perplexity.ai" target="_blank" rel="noreferrer" className="rounded-lg bg-indigo-500/10 border border-indigo-500/25 px-3 py-1.5 hover:bg-indigo-500/20 transition-all hover:underline">Perplexity</a>
              </div>
            </li>
            <li className="mt-3">Open any chat conversation.</li>
            <li>Look for the floating purple <strong>Export</strong> button in the bottom-right corner of the page and click it.</li>
            <li>Select your document formats, styling themes, and export preferences. Your document will download instantly!</li>
          </ol>
        </section>

        <section className="glass rounded-2xl p-6 border border-slate-800">
          <h2 className="text-lg font-semibold text-slate-200">Frequently Asked Questions</h2>
          <div className="mt-4 space-y-4 text-sm text-slate-400">
            <div>
              <h4 className="font-semibold text-slate-300">Why does my browser warn me about "Developer mode" extensions?</h4>
              <p className="mt-1">Since the extension is loaded directly from a zip file rather than the official Web Store, Chrome reminds you that developer mode is active. This is normal and safe, as the code runs entirely locally on your device with no remote tracker access.</p>
            </div>
            <div className="pt-3 border-t border-slate-900">
              <h4 className="font-semibold text-slate-300">Can I delete the unzipped extension folder?</h4>
              <p className="mt-1">No. The browser loads the extension files directly from that folder. If you move or delete it, the extension will stop working. We recommend placing the unzipped folder in your Documents or a dedicated Extensions directory.</p>
            </div>
            <div className="pt-3 border-t border-slate-900">
              <h4 className="font-semibold text-slate-300">Does this send my conversation logs to any server?</h4>
              <p className="mt-1">Never. All parsing, HTML-to-PDF conversion, and DOCX generation happen 100% locally inside your browser context. No data is transmitted to our servers or third parties.</p>
            </div>
          </div>
        </section>

        <details className="glass rounded-2xl p-6 text-sm text-slate-400">
          <summary className="font-semibold text-slate-300 cursor-pointer select-none">
            Developer Setup (Build from Source)
          </summary>
          <div className="mt-4 space-y-4">
            <p>If you prefer to build the extension from the source code, run these commands in your terminal:</p>
            <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-emerald-400">
{`cd docs-ai
npm install
npm run build:ext`}
            </pre>
            <p>
              Once built, load the folder <code className="text-slate-300">extension/dist</code> into your browser via Developer Mode.
            </p>
            <button
              type="button"
              onClick={copyPath}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs hover:border-indigo-500 transition-colors"
            >
              {copied ? "Copied!" : "Copy folder path hint"}
            </button>
          </div>
        </details>
      </div>
    </div>
  );
}
