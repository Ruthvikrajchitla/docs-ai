import { Link } from "react-router-dom";

const formats = ["PDF", "DOCX", "HTML"];
const platforms = ["ChatGPT", "Gemini", "Claude", "Perplexity"];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden px-4 pt-20 pb-24 sm:px-6">
         <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/40 via-slate-950 to-slate-950" />
        <div className="relative mx-auto max-w-4xl text-center">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-sm text-indigo-300">
            v1.0 · Manifest V3 · Local-first
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            Export any AI chat into{" "}
            <span className="gradient-text">professional documents</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400">
            One-click export from ChatGPT, Gemini, Claude, and Perplexity. Preserve code blocks, tables,
            images, citations, and dark mode — processed entirely on your device.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link
              to="/install"
              className="rounded-xl bg-indigo-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-500 transition-all"
            >
              Install Extension
            </Link>
            <Link
              to="/features"
              className="rounded-xl border border-slate-700 px-8 py-3.5 text-base font-semibold text-slate-200 hover:border-slate-500 transition-colors"
            >
              View Features
            </Link>
          </div>
          <div className="mt-12 flex flex-wrap justify-center gap-2">
            {formats.map((f) => (
              <span
                key={f}
                className="rounded-lg glass px-3 py-1.5 text-xs font-medium text-slate-300"
              >
                {f}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              title: "Pixel-perfect export",
              desc: "Message bubbles, typography, syntax highlighting, and themes preserved in PDF and HTML.",
            },
            {
              title: "Full conversation loader",
              desc: "Automatically scrolls and loads lazy messages, images, and collapsed sections before export.",
            },
            {
              title: "Zero cloud dependency",
              desc: "No accounts, no uploads. Your conversations never leave your browser.",
            },
          ].map((card) => (
            <article key={card.title} className="glass rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-slate-100">{card.title}</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">{card.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-800 bg-slate-900/40 py-16 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-2xl font-bold">How it works</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-4">
            {[
              "Install the browser extension",
              "Open ChatGPT or Gemini",
              "Click Export on the floating button",
              "Choose PDF, DOCX, Markdown, and more",
            ].map((step, i) => (
              <li key={step} className="text-center">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold">
                  {i + 1}
                </span>
                <p className="mt-3 text-sm text-slate-300">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 text-center">
        <h2 className="text-2xl font-bold">Supported Platforms</h2>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          {platforms.map((p) => (
            <span
              key={p}
              className="glass rounded-xl px-8 py-4 text-xl font-semibold text-indigo-300"
            >
              {p}
            </span>
          ))}
        </div>
        <p className="mt-6 text-indigo-400 font-semibold text-sm">
          ★ All platforms are fully supported locally with 100% privacy!
        </p>
      </section>
    </>
  );
}
