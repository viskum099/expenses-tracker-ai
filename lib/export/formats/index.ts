import type { ExportFormat, FormatDefinition } from "../types";
import { serializeCSV } from "./csv";
import { serializeJSON } from "./json";

/** To add a format: extend ExportFormat, write a serializer and register it here. */
export const FORMATS: Record<ExportFormat, FormatDefinition> = {
  csv: { id: "csv", label: "CSV", description: "For Excel and Google Sheets", serialize: serializeCSV },
  json: { id: "json", label: "JSON", description: "For backups and other apps", serialize: serializeJSON },
  pdf: {
    id: "pdf",
    label: "PDF",
    description: "A report to print or share",
    // The PDF library is large, so it is only fetched when someone exports a PDF.
    serialize: async (dataset) => (await import("./pdf")).serializePDF(dataset),
  },
};

export const FORMAT_LIST = Object.values(FORMATS);
