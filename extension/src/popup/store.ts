import { create } from "zustand";
import type { ExportFormat, ExportTheme, Platform } from "../shared/types";

interface PopupState {
  platform: Platform;
  tabUrl: string;
  format: ExportFormat;
  theme: ExportTheme;
  loading: boolean;
  status: string;
  setPlatform: (platform: Platform, url: string) => void;
  setFormat: (format: ExportFormat) => void;
  setTheme: (theme: ExportTheme) => void;
  setLoading: (loading: boolean) => void;
  setStatus: (status: string) => void;
}

export const usePopupStore = create<PopupState>((set) => ({
  platform: "unknown",
  tabUrl: "",
  format: "pdf",
  theme: "original",
  loading: false,
  status: "",
  setPlatform: (platform, tabUrl) => set({ platform, tabUrl }),
  setFormat: (format) => set({ format }),
  setTheme: (theme) => set({ theme }),
  setLoading: (loading) => set({ loading }),
  setStatus: (status) => set({ status }),
}));
