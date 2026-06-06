import { parseChatGPTConversation } from "../parsers/chatgpt";
import { initContentScript } from "./exportPipeline";

initContentScript("chatgpt", parseChatGPTConversation);
