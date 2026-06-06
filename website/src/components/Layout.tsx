import { Link, Outlet, useLocation } from "react-router-dom";

const nav = [
  { to: "/", label: "Home" },
  { to: "/features", label: "Features" },
  { to: "/install", label: "Install" },
  { to: "/privacy", label: "Privacy" },
];

export default function Layout() {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white">
              ACE
            </span>
            <span className="font-semibold text-slate-100 hidden sm:block">
              AI Conversation Exporter
            </span>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            {nav.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  pathname === to
                    ? "bg-indigo-500/20 text-indigo-300"
                    : "text-slate-400 hover:text-slate-100"
                }`}
              >
                {label}
              </Link>
            ))}
            <Link
              to="/install"
              className="ml-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
            >
              Get Extension
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-800 py-10 mt-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row justify-between gap-4 text-sm text-slate-500">
          <p>© {new Date().getFullYear()} AI Conversation Exporter · Ruthvik Raju</p>
          <p>100% local processing · No server required</p>
        </div>
      </footer>
    </div>
  );
}
