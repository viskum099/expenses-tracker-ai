import type { ServiceId, StorageServiceId } from "./types";

export interface ServiceInfo {
  name: string;
  /** Letters and colour for the tile shown in place of the real logo. */
  mark: string;
  color: string;
  description: string;
  /** Shown one after another while an export runs. */
  steps: string[];
}

export const SERVICES: Record<ServiceId, ServiceInfo> = {
  device: { name: "This device", mark: "↓", color: "#334155", description: "Download a file", steps: ["Preparing file"] },
  email: { name: "Email", mark: "@", color: "#4f46e5", description: "Send as an attachment", steps: ["Preparing attachment", "Sending email"] },
  "google-sheets": { name: "Google Sheets", mark: "S", color: "#15803d", description: "Write to a spreadsheet", steps: ["Preparing report", "Opening spreadsheet", "Writing rows"] },
  "google-drive": { name: "Google Drive", mark: "G", color: "#b45309", description: "Save a file to a folder", steps: ["Preparing report", "Connecting to Drive", "Uploading"] },
  dropbox: { name: "Dropbox", mark: "D", color: "#1d4ed8", description: "Save a file to a folder", steps: ["Preparing report", "Connecting to Dropbox", "Uploading"] },
  onedrive: { name: "OneDrive", mark: "O", color: "#0369a1", description: "Save a file to a folder", steps: ["Preparing report", "Connecting to OneDrive", "Uploading"] },
};

export const STORAGE_SERVICES: StorageServiceId[] = ["google-sheets", "google-drive", "dropbox", "onedrive"];
export const SERVICE_IDS: ServiceId[] = ["device", "email", ...STORAGE_SERVICES];

export function isStorageService(id: ServiceId): id is StorageServiceId {
  return id !== "device" && id !== "email";
}

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
