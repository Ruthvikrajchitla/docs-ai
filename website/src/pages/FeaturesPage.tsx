const mvpFeatures = [
  "One-click export button injected into ChatGPT, Gemini, Claude & Perplexity",
  "PDF and DOCX export with code blocks, tables, and images",
  "HTML format export",
  "Smart infinite scroll loader before export",
  "Syntax-highlighted code block preservation",
  "Citation and reference section generation",
  "Dark mode and light mode theme support",
  "Six export themes: Original, Academic, Corporate, Minimal, Dark, Modern",
];

const v2Features = [
  "Markdown, LaTeX, and JSON formats",
  "Multi-chat merge",
  "AI summarization and report modes",
  "Search, filter, and bookmarks",
  "Annotation layer",
  "Cloud sync (optional)",
];

const modes = [
  { name: "Exact Replica", desc: "100% visual match — replica PDF" },
  { name: "Professional Report", desc: "Title, summary, sections, references" },
  { name: "Academic Paper", desc: "Abstract, methodology, discussion, conclusion" },
  { name: "Meeting Notes", desc: "Agenda, decisions, action items" },
  { name: "Study Notes", desc: "Headings, key points, flashcards" },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold">Features</h1>
      <p className="mt-3 text-slate-400">
        Built from the AI Conversation Exporter PRD v1.0 — MVP scope shipped, growth
        roadmap documented.
      </p>

      <section className="mt-12">
        <h2 className="text-xl font-semibold text-indigo-300">MVP (included)</h2>
        <ul className="mt-6 space-y-3">
          {mvpFeatures.map((f) => (
            <li key={f} className="flex gap-3 text-slate-300 text-sm">
              <span className="text-emerald-400 shrink-0">✓</span>
              {f}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold text-violet-300">Export modes (roadmap)</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {modes.map((m) => (
            <article key={m.name} className="glass rounded-xl p-4">
              <h3 className="font-semibold">{m.name}</h3>
              <p className="mt-1 text-sm text-slate-400">{m.desc}</p>
              <span className="mt-2 inline-block text-xs text-amber-400/90">Coming in v2</span>
            </article>
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-500">
          MVP ships <strong className="text-slate-300">Exact Replica</strong> mode via
          HTML/PDF pipeline. Structured report modes use AI in Version 2.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold text-slate-400">Version 2</h2>
        <ul className="mt-6 space-y-2">
          {v2Features.map((f) => (
            <li key={f} className="text-sm text-slate-500 flex gap-2">
              <span>○</span> {f}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 glass rounded-2xl p-6">
        <h2 className="text-lg font-semibold">Performance targets</h2>
        <ul className="mt-4 text-sm text-slate-400 space-y-2">
          <li>1000-message conversation: under 20 seconds</li>
          <li>500-page PDF: under 60 seconds</li>
          <li>Memory: below 1.5 GB</li>
          <li>Export success rate target: 99%</li>
        </ul>
      </section>
    </div>
  );
}
