import { parseClaudeConversation } from "../parsers/claude";
import { initContentScript } from "./exportPipeline";

initContentScript("claude", parseClaudeConversation);
