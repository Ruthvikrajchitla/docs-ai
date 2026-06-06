import type { ExportOptions, ParsedConversation, Platform } from "../shared/types";
import {
  loadFullConversation,
  ExportAbortedError,
} from "../shared/scrollLoader";
import {
  countChatGPTMessages,
  findChatGPTScrollContainer,
  getChatGPTConversationRoot,
  prepareChatGPTPage,
} from "../shared/chatgptDom";
import { dismissBlockingModals } from "../shared/modalUtils";
import {
  countGeminiMessages,
  findGeminiScrollContainer,
  prepareGeminiPage,
} from "../shared/geminiDom";
import { exportSession } from "../shared/exportSession";
import { runExport } from "../exporters";
import {
  injectExportUI,
  setExportProgress,
  setExportComplete,
  setExportError,
  resetExportUI,
} from "./injectUI";
import { parseChatGPTConversationApi } from "../parsers/chatgptApiParser";
import { parseGeminiConversationApi } from "../parsers/geminiApiParser";
import { parseClaudeConversationApi } from "../parsers/claudeApiParser";
import { parsePerplexityConversation } from "../parsers/perplexityParser";

interface PlatformHooks {
  countMessages: () => number;
  findContainer: () => HTMLElement;
  parserName: string;
}

const PLATFORM_HOOKS: Record<"chatgpt" | "gemini" | "claude" | "perplexity", PlatformHooks> = {
  chatgpt: {
    countMessages: countChatGPTMessages,
    findContainer: findChatGPTScrollContainer,
    parserName: "chatgpt-v2",
  },
  gemini: {
    countMessages: countGeminiMessages,
    findContainer: findGeminiScrollContainer,
    parserName: "gemini-v2",
  },
  claude: {
    countMessages: () => document.querySelectorAll(".font-claude-message, [data-testid='message-container']").length,
    findContainer: () => (document.scrollingElement as HTMLElement) || document.body,
    parserName: "claude-v2",
  },
  perplexity: {
    countMessages: () => document.querySelectorAll(".prose, [data-testid='answer']").length,
    findContainer: () => (document.scrollingElement as HTMLElement) || document.body,
    parserName: "perplexity-v2",
  },
};

export function initContentScript(
  platform: "chatgpt" | "gemini" | "claude" | "perplexity",
  parse: () => ParsedConversation
): void {
  injectExportUI((options) => void handleExport(platform, parse, options));
}

async function handleExport(
  platform: "chatgpt" | "gemini" | "claude" | "perplexity",
  parse: () => ParsedConversation,
  options: ExportOptions
): Promise<void> {
  const hooks = PLATFORM_HOOKS[platform];
  const signal = exportSession.start(platform, options.format);

  try {
    let conversation: ParsedConversation;
    let usedParser = "";

    if (platform === "chatgpt") {
      usedParser = "chatgpt-api";
      exportSession.patch({
        stage: "fetching",
        parser: "chatgpt-api",
        scrollContainer: "api",
      });
      setExportProgress("Fetching conversation from API…", 20);
      conversation = await parseChatGPTConversationApi();
    } else if (platform === "claude") {
      try {
        usedParser = "claude-api";
        exportSession.patch({
          stage: "fetching",
          parser: "claude-api",
          scrollContainer: "api",
        });
        setExportProgress("Fetching conversation from API…", 20);
        conversation = await parseClaudeConversationApi();
      } catch (apiErr) {
        console.warn("[ACE] Claude API parser failed, falling back to DOM scraper:", apiErr);
        usedParser = hooks.parserName;
        exportSession.patch({
          stage: "parsing",
          parser: hooks.parserName,
          scrollContainer: "dom",
        });
        setExportProgress("Parsing messages…", 50);
        conversation = parse();
      }
    } else if (platform === "perplexity") {
      usedParser = "perplexity-dom";
      exportSession.patch({
        stage: "parsing",
        parser: "perplexity-dom",
        scrollContainer: "dom",
      });
      setExportProgress("Parsing messages…", 50);
      conversation = parse();
    } else {
      // gemini
      usedParser = "gemini-api";
      try {
        exportSession.patch({
          stage: "fetching",
          parser: "gemini-api",
          scrollContainer: "api",
        });
        setExportProgress("Fetching conversation from API…", 20);
        conversation = await parseGeminiConversationApi();
      } catch (apiErr) {
        console.warn("[ACE] Gemini API parser failed, falling back to scroll loader:", apiErr);
        usedParser = hooks.parserName;
        const modalsDismissed = dismissBlockingModals();
        prepareGeminiPage();

        exportSession.patch({
          stage: "scrolling",
          parser: hooks.parserName,
          modalsDismissed,
          scrollContainer: "",
        });

        setExportProgress("Scrolling to load messages…", 10);

        let accumulatedMessages: ParsedConversation["messages"] = [];

        const mergeMessages = () => {
          try {
            const current = parse().messages;
            accumulatedMessages = mergeMessageSequences(accumulatedMessages, current);
          } catch (e) {
            console.error("[ACE] Error parsing during scroll:", e);
          }
        };

        // Parse the initial set of messages
        mergeMessages();

        await loadFullConversation({
          signal,
          scrollContainer: hooks.findContainer(),
          conversationRoot: undefined,
          countMessages: hooks.countMessages,
          findContainer: hooks.findContainer,
          isUpwardScroll: true,
          onScrollStep: mergeMessages,
          onProgress: (p) => {
            if (signal.aborted) return;
            setExportProgress("Scrolling to load messages…", 10 + p * 0.35);
          },
          onDiagnostics: (d) => {
            exportSession.patch({
              messagesDetected: d.messageCount,
              scrollAttempts: d.scrollAttempts,
              scrollHeight: d.scrollHeight,
              scrollContainer: d.containerTag,
              stagnantChecks: d.stagnantChecks,
            });
          },
        });

        if (signal.aborted) throw new ExportAbortedError();

        // Final merge to catch any elements rendered on the last frame
        mergeMessages();

        exportSession.patch({ stage: "parsing" });
        setExportProgress("Parsing messages…", 50);

        conversation = parse();
        if (accumulatedMessages.length > 0) {
          conversation.messages = accumulatedMessages;
          conversation.meta.messageCount = accumulatedMessages.length;
        }
      }
    }

    if (!options.includePrompts) {
      conversation = {
        ...conversation,
        messages: conversation.messages.filter((m) => m.role !== "user"),
      };
      conversation.meta.messageCount = conversation.messages.length;
    }

    exportSession.patch({
      messagesDetected: conversation.messages.length,
      parser: usedParser,
    });

    if (conversation.messages.length === 0) {
      throw new Error(
        "No messages to export. If prompts were excluded, make sure the conversation contains assistant responses."
      );
    }

    if (signal.aborted) throw new ExportAbortedError();

    exportSession.patch({ stage: `generating ${options.format}` });
    setExportProgress(`Generating ${options.format.toUpperCase()}…`, 75);

    const filename = await runExport(conversation, options, signal);

    if (signal.aborted) throw new ExportAbortedError();

    exportSession.finish("done", { messagesDetected: conversation.messages.length });
    setExportComplete(filename);
    resetExportUI(4000);
  } catch (err) {
    if (err instanceof ExportAbortedError) {
      exportSession.finish("cancelled");
      setExportProgress("Export cancelled", 0);
      resetExportUI(2000);
      return;
    }
    const msg = err instanceof Error ? err.message : "Export failed";
    exportSession.finish("error");
    setExportError(msg);
    resetExportUI(5000);
  }
}

function mergeMessageSequences(
  accumulated: ParsedConversation["messages"],
  current: ParsedConversation["messages"]
): ParsedConversation["messages"] {
  if (accumulated.length === 0) {
    return [...current];
  }

  const seenIds = new Set(accumulated.map((m) => m.id));
  const newMessages = current.filter((m) => !seenIds.has(m.id));
  return [...accumulated, ...newMessages];
}
