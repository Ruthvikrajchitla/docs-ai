const INSTALL_URL = "http://localhost:5173/install";

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    chrome.tabs.create({ url: INSTALL_URL });
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "GET_PLATFORM") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const url = tabs[0]?.url ?? "";
      let platform: string = "unknown";
      if (url.includes("chatgpt.com") || url.includes("chat.openai.com")) {
        platform = "chatgpt";
      } else if (url.includes("gemini.google.com")) {
        platform = "gemini";
      } else if (url.includes("claude.ai")) {
        platform = "claude";
      } else if (url.includes("perplexity.ai")) {
        platform = "perplexity";
      }
      sendResponse({ platform, url });
    });
    return true;
  }

  if (message.type === "TRIGGER_EXPORT") {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      const tab = tabs[0];
      if (!tab?.id) {
        sendResponse({ ok: false, error: "No active tab" });
        return;
      }
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => {
            document.getElementById("ace-fab")?.click();
            document.getElementById("ace-panel")?.classList.add("ace-open");
          },
        });
        sendResponse({ ok: true });
      } catch (e) {
        sendResponse({
          ok: false,
          error: e instanceof Error ? e.message : "Failed",
        });
      }
    });
    return true;
  }
});
