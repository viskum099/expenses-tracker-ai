import type { ExportDataset } from "../types";

export function toJSON({ records, query, summary, generatedAt }: ExportDataset): string {
  return JSON.stringify(
    {
      generatedAt: generatedAt.toISOString(),
      currency: "USD",
      filters: {
        from: query.from || null,
        to: query.to || null,
        categories: query.categories,
        search: query.search.trim() || null,
      },
      summary,
      expenses: records.map(({ id, date, category, description, amount, createdAt }) => ({
        id, date, category, description, amount, createdAt,
      })),
    },
    null,
    2,
  );
}

export async function serializeJSON(dataset: ExportDataset): Promise<Blob> {
  return new Blob([toJSON(dataset)], { type: "application/json" });
}
