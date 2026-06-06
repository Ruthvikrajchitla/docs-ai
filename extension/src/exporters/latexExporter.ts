import type { ParsedConversation } from "../shared/types";
import { exportToMarkdown } from "./markdownExporter";
import type { ExportOptions } from "../shared/types";

export function exportToLatex(
  conversation: ParsedConversation,
  options: ExportOptions
): string {
  const md = exportToMarkdown(conversation, options);
  const escapedTitle = escapeLatex(conversation.meta.title);

  const body = md
    .split("\n")
    .map((line) => {
      if (line.startsWith("# ")) return `\\section{${escapeLatex(line.slice(2))}}`;
      if (line.startsWith("## ")) return `\\subsection{${escapeLatex(line.slice(3))}}`;
      if (line.startsWith("```")) return "";
      if (line.startsWith("> ")) return `\\begin{quote}${escapeLatex(line.slice(2))}\\end{quote}`;
      if (!line.trim()) return "";
      return escapeLatex(line);
    })
    .filter(Boolean)
    .join("\n\n");

  return `\\documentclass[11pt,a4paper]{article}
\\usepackage[utf8]{inputenc}
\\usepackage{hyperref}
\\usepackage{listings}
\\usepackage{graphicx}
\\usepackage{geometry}
\\geometry{margin=1in}

\\title{${escapedTitle}}
\\author{AI Conversation Exporter}
\\date{${new Date(conversation.meta.exportedAt).toLocaleDateString()}}

\\begin{document}
\\maketitle

${body}

\\end{document}`;
}

function escapeLatex(s: string): string {
  return s
    .replace(/\\/g, "\\textbackslash{}")
    .replace(/[&%$#_{}]/g, (m) => `\\${m}`)
    .replace(/\^/g, "\\^{}")
    .replace(/~/g, "\\~{}");
}
