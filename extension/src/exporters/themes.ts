import type { ExportTheme } from "../shared/types";

export function getThemeStyles(theme: ExportTheme, darkMode: boolean): string {
  const themes: Record<ExportTheme, string> = {
    original: darkMode
      ? `body { background: #212121; color: #ececec; font-family: 'Inter', sans-serif; }
         .message--user { background: #2f2f2f; }
         .message--assistant { background: #1a1a1a; }
         pre { background: #0d0d0d; color: #e6e6e6; }`
      : `body { background: #fff; color: #0d0d0d; font-family: 'Inter', sans-serif; }
         .message--user { background: #f4f4f4; }
         .message--assistant { background: #fafafa; }
         pre { background: #f6f8fa; color: #24292f; }`,
    academic: `body { font-family: 'Lora', 'Times New Roman', Times, serif; background: #fff; color: #111; padding: 3rem; line-height: 1.7; }
      .message { border-bottom: 1px solid #e2e8f0; padding: 1.5rem 0; margin-bottom: 1.5rem; border-radius: 0; }
      .message__header { font-family: 'Outfit', sans-serif; font-size: 0.85rem; font-weight: 700; color: #111; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.75rem; }
      .message--user .message__header { color: #64748b; }`,
    corporate: `body { font-family: 'Inter', Arial, sans-serif; background: #f8fafc; color: #0f172a; padding: 2.5rem; }
      .message { border-left: 4px solid #4f46e5; background: #fff; padding: 1.25rem 1.5rem; border-radius: 0 12px 12px 0; margin-bottom: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
      .message__header { color: #4f46e5; font-size: 0.8rem; font-weight: 700; margin-bottom: 0.5rem; }`,
    minimal: `body { font-family: 'Inter', sans-serif; background: #fff; color: #1e293b; padding: 2rem; }
      .message { padding: 1rem 0; margin-bottom: 1.25rem; border-bottom: 1px solid #f1f5f9; border-radius: 0; }
      .message__header { font-size: 0.75rem; font-weight: 600; color: #64748b; text-transform: uppercase; margin-bottom: 0.5rem; }`,
    dark: `body { font-family: 'Inter', sans-serif; background: #0f172a; color: #f1f5f9; padding: 2rem; }
      .message { background: #1e293b; padding: 1.25rem; border-radius: 12px; border: 1px solid #334155; margin-bottom: 1.5rem; }
      .message--user { border-top: 3px solid #6366f1; }
      .message--assistant { border-top: 3px solid #f43f5e; }
      .message__header { font-size: 0.75rem; font-weight: 600; text-transform: uppercase; color: #94a3b8; margin-bottom: 0.5rem; }
      pre { background: #020617; color: #f8fafc; }`,
    modern: `body { background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%); color: #0f172a; font-family: 'Outfit', 'Inter', sans-serif; padding: 3rem 2rem; }
      .message { background: #fff; border-radius: 16px; padding: 1.5rem; box-shadow: 0 4px 20px rgba(15,23,42,0.05); border: 1px solid rgba(226,232,240,0.8); margin-bottom: 1.75rem; }
      .message--user { border-left: 5px solid #6366f1; }
      .message--assistant { border-left: 5px solid #a855f7; }
      .message__header { font-size: 0.85rem; font-weight: 600; letter-spacing: 0.02em; color: #475569; margin-bottom: 0.5rem; }`,
  };
  return themes[theme] ?? themes.original;
}
