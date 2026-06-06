import type { ExportFormat, Platform } from "./types";

export interface ExportDiagnostics {
  platform: Platform;
  parser: string;
  messagesDetected: number;
  scrollAttempts: number;
  scrollHeight: number;
  stage: string;
  format: ExportFormat | "";
  durationMs: number;
  scrollContainer: string;
  stagnantChecks: number;
  modalsDismissed: number;
}

const defaultDiagnostics = (): ExportDiagnostics => ({
  platform: "unknown",
  parser: "",
  messagesDetected: 0,
  scrollAttempts: 0,
  scrollHeight: 0,
  stage: "idle",
  format: "",
  durationMs: 0,
  scrollContainer: "",
  stagnantChecks: 0,
  modalsDismissed: 0,
});

type Listener = (diag: ExportDiagnostics) => void;

class ExportSessionManager {
  private controller: AbortController | null = null;
  private diagnostics: ExportDiagnostics = defaultDiagnostics();
  private listeners = new Set<Listener>();
  private cleanupFns: Array<() => void> = [];
  private startedAt = 0;

  get signal(): AbortSignal | undefined {
    return this.controller?.signal;
  }

  getDiagnostics(): ExportDiagnostics {
    return { ...this.diagnostics };
  }

  isActive(): boolean {
    return this.controller !== null && !this.controller.signal.aborted;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getDiagnostics());
    return () => this.listeners.delete(listener);
  }

  /** Register cleanup (iframe removal, etc.) — runs on abort or finish. */
  registerCleanup(fn: () => void): void {
    this.cleanupFns.push(fn);
  }

  private runCleanups(): void {
    for (const fn of this.cleanupFns) {
      try {
        fn();
      } catch {
        /* ignore */
      }
    }
    this.cleanupFns = [];
  }

  private emit(): void {
    const snap = this.getDiagnostics();
    this.listeners.forEach((l) => l(snap));
  }

  start(platform: Platform, format: ExportFormat): AbortSignal {
    this.abort();
    this.controller = new AbortController();
    this.startedAt = Date.now();
    this.diagnostics = {
      ...defaultDiagnostics(),
      platform,
      format,
      stage: "starting",
    };
    this.emit();
    return this.controller.signal;
  }

  /** Abort export — stops scroll, parse, and file generation. */
  abort(): void {
    if (this.controller) {
      this.controller.abort();
      this.controller = null;
    }
    this.runCleanups();
    if (this.diagnostics.stage !== "idle" && this.diagnostics.stage !== "cancelled") {
      this.patch({ stage: "cancelled" });
    }
  }

  /** @deprecated Use abort() */
  cancel(): void {
    this.abort();
  }

  patch(partial: Partial<ExportDiagnostics>): void {
    this.diagnostics = {
      ...this.diagnostics,
      ...partial,
      durationMs: this.startedAt ? Date.now() - this.startedAt : 0,
    };
    this.emit();
  }

  finish(stage: "done" | "error" | "cancelled", extra?: Partial<ExportDiagnostics>): void {
    this.patch({
      stage,
      durationMs: Date.now() - this.startedAt,
      ...extra,
    });
    this.controller = null;
    this.runCleanups();
  }

  reset(): void {
    this.controller = null;
    this.runCleanups();
    this.diagnostics = defaultDiagnostics();
    this.emit();
  }
}

export const exportSession = new ExportSessionManager();
