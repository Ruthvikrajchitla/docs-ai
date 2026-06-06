import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  ExternalHyperlink,
} from "docx";
import { saveAs } from "file-saver";
import type { ExportOptions, ParsedConversation } from "../shared/types";
import { sanitizeFilename } from "../shared/domUtils";
import { checkAborted } from "../shared/abortUtils";
import { htmlToDocxParagraphs } from "./htmlToDocx";

export async function exportToDocx(
  conversation: ParsedConversation,
  options: ExportOptions,
  signal?: AbortSignal
): Promise<string> {
  checkAborted(signal);
  const children: Paragraph[] = [
    new Paragraph({
      text: conversation.meta.title,
      heading: HeadingLevel.TITLE,
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Exported from ${conversation.meta.platform} · ${conversation.meta.messageCount} messages`,
          italics: true,
          size: 20,
        }),
      ],
    }),
    new Paragraph({ text: "" }),
  ];

  for (const msg of conversation.messages) {
    checkAborted(signal);

    const label =
      msg.role === "user" ? "You" : msg.role === "assistant" ? "Assistant" : "System";
    children.push(new Paragraph({ text: label, heading: HeadingLevel.HEADING_2 }));

    if (msg.contentHtml?.trim()) {
      children.push(
        ...(await htmlToDocxParagraphs(
          msg.contentHtml,
          msg.role,
          options.includeImages
        ))
      );
    } else if (msg.contentText?.trim()) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: msg.contentText })],
        })
      );
    }

    if (options.includeCitations) {
      for (const c of msg.citations) {
        if (c.url) {
          children.push(
            new Paragraph({
              children: [
                new ExternalHyperlink({
                  children: [new TextRun({ text: c.text, style: "Hyperlink" })],
                  link: c.url,
                }),
              ],
            })
          );
        }
      }
    }

    children.push(new Paragraph({ text: "" }));
  }

  if (options.includeCitations) {
    const allRefs = new Map<string, { text: string; url?: string }>();
    for (const msg of conversation.messages) {
      for (const c of msg.citations) {
        allRefs.set(c.url ?? c.text, c);
      }
    }
    if (allRefs.size > 0) {
      children.push(new Paragraph({ text: "References", heading: HeadingLevel.HEADING_1 }));
      let i = 1;
      for (const c of allRefs.values()) {
        children.push(
          new Paragraph({ text: `${i}. ${c.text}${c.url ? ` (${c.url})` : ""}` })
        );
        i++;
      }
    }
  }

  checkAborted(signal);

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  checkAborted(signal);
  const filename = `${sanitizeFilename(conversation.meta.title)}.docx`;
  saveAs(blob, filename);
  return filename;
}
