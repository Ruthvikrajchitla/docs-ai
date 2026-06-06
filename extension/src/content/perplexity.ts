import { parsePerplexityConversation } from "../parsers/perplexityParser";
import { initContentScript } from "./exportPipeline";

initContentScript("perplexity", parsePerplexityConversation);
