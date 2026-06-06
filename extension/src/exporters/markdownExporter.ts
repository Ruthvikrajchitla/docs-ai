import type { ExportOptions, ParsedConversation } from "../shared/types";

export function exportToMarkdown(
  conversation: ParsedConversation,
  options: ExportOptions
): string {
  const lines: string[] = [
    `# ${conversation.meta.title}`,
    "",
    `> Exported from **${conversation.meta.platform}** · ${conversation.meta.messageCount} messages · ${new Date(conversation.meta.exportedAt).toLocaleString()}`,
    "",
    "---",
    "",
  ];

  for (const msg of conversation.messages) {
    const label =
      msg.role === "user" ? "You" : msg.role === "assistant" ? "Assistant" : "System";
    lines.push(`## ${label}`, "");

    if (msg.codeBlocks.length > 0) {
      for (const block of msg.codeBlocks) {
        lines.push(`\`\`\`${block.language}`, block.code, "```", "");
      }
    }

    const text = htmlToMarkdownLite(msg.contentHtml);
    if (text) lines.push(text, "");

    if (options.includeImages && msg.images.length > 0) {
      for (const img of msg.images) {
        lines.push(`![${img.alt ?? "image"}](${img.src})`, "");
      }
    }

    for (const table of msg.tables) {
      if (table.markdown) lines.push(table.markdown, "");
    }

    lines.push("---", "");
  }

  if (options.includeCitations) {
    const refs = new Map<string, { text: string; url?: string }>();
    for (const msg of conversation.messages) {
      for (const c of msg.citations) {
        refs.set(c.url ?? c.text, c);
      }
    }
    if (refs.size > 0) {
      lines.push("## References", "");
      let i = 1;
      for (const c of refs.values()) {
        lines.push(`${i}. ${c.url ? `[${c.text}](${c.url})` : c.text}`);
        i++;
      }
    }
  }

  return lines.join("\n");
}

function htmlToMarkdownLite(html: string): string {
  const div = document.createElement("div");
  div.innerHTML = html;

  div.querySelectorAll("pre").forEach((pre) => pre.remove());
  div.querySelectorAll("img").forEach((img) => img.remove());

  let text = "";
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.textContent ?? "";
    } else if (node instanceof HTMLElement) {
      const tag = node.tagName.toLowerCase();
      if (tag === "h1") text += `\n# ${node.textContent}\n`;
      else if (tag === "h2") text += `\n## ${node.textContent}\n`;
      else if (tag === "h3") text += `\n### ${node.textContent}\n`;
      else if (tag === "p" || tag === "div") {
        node.childNodes.forEach(walk);
        text += "\n\n";
      } else if (tag === "li") {
        text += `- ${node.textContent}\n`;
      } else if (tag === "a") {
        const href = node.getAttribute("href");
        text += href ? `[${node.textContent}](${href})` : (node.textContent ?? "");
      } else if (tag === "strong" || tag === "b") {
        text += `**${node.textContent}**`;
      } else if (tag === "em" || tag === "i") {
        text += `*${node.textContent}*`;
      } else if (tag === "br") {
        text += "\n";
      } else {
        node.childNodes.forEach(walk);
      }
    }
  };
  div.childNodes.forEach(walk);
  return text.replace(/\n{3,}/g, "\n\n").trim();
}
