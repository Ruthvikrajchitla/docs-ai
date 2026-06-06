const rpcPayloads: string[] = [];
let csrfToken: string | null = null;

export function getCachedGeminiPayloads(): string[] {
  return rpcPayloads;
}

export function addCachedGeminiPayload(payload: string): void {
  rpcPayloads.push(payload);
}

export function getCachedGeminiToken(): string | null {
  return csrfToken;
}

export function setCachedGeminiToken(token: string): void {
  csrfToken = token;
}
