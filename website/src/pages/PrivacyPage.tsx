export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 prose prose-invert">
      <h1 className="text-3xl font-bold text-slate-100">Privacy & Security</h1>

      <div className="mt-8 space-y-6 text-slate-400 text-sm leading-relaxed">
        <section className="glass rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-emerald-300">Local-only processing</h2>
          <p className="mt-2">
            AI Conversation Exporter processes every export on your device. Conversation
            text, images, and attachments are never transmitted to our servers — because
            there are no servers in the MVP.
          </p>
        </section>

        <section className="glass rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-emerald-300">No storage</h2>
          <p className="mt-2">
            The extension does not persist chat content beyond optional user preferences
            (default format and theme) in <code className="text-slate-300">chrome.storage.local</code>.
          </p>
        </section>

        <section className="glass rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-emerald-300">Permissions</h2>
          <ul className="mt-2 list-disc list-inside space-y-1">
            <li>
              <strong className="text-slate-300">activeTab / scripting</strong> — read the
              current chat page only when you export
            </li>
            <li>
              <strong className="text-slate-300">downloads</strong> — save exported files
            </li>
            <li>
              <strong className="text-slate-300">storage</strong> — save extension preferences
            </li>
          </ul>
        </section>

        <section className="glass rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-emerald-300">Offline mode</h2>
          <p className="mt-2">
            After installation, exports work without an internet connection except when
            loading external images referenced by URL in a chat.
          </p>
        </section>
      </div>
    </div>
  );
}
