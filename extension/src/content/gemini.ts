import { parseGeminiConversation } from "../parsers/gemini";
import { initContentScript } from "./exportPipeline";
import { addCachedGeminiPayload, setCachedGeminiToken } from "../shared/geminiCache";

// Listen for message events from the MAIN world sniffer
window.addEventListener("message", (event) => {
  if (event.source !== window) return;
  if (event.data?.type === "GEMINI_RPC_DATA") {
    const payload = event.data.payload;
    if (typeof payload === "string" && payload.trim()) {
      addCachedGeminiPayload(payload);
    }
  }
  if (event.data?.type === "GEMINI_TOKEN") {
    const token = event.data.token;
    if (typeof token === "string" && token.trim()) {
      setCachedGeminiToken(token);
    }
  }
});

// Wait for DOM to load before initializing the UI
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    initContentScript("gemini", parseGeminiConversation);
  });
} else {
  initContentScript("gemini", parseGeminiConversation);
}
