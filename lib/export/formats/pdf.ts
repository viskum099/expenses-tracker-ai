import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { CATEGORIES } from "../../types";
import { formatCurrency, formatDate } from "../../utils";
import type { ExportDataset } from "../types";
import { toPdfText } from "./pdfText";

type RGB = [number, number, number];
const BRAND: RGB = [79, 70, 229];
const INK: RGB = [15, 23, 42];
const MUTED: RGB = [100, 116, 139];
const LINE: RGB = [226, 232, 240];
const STRIPE: RGB = [248, 250, 252];
const MARGIN = 40;

function describePeriod({ query, summary }: ExportDataset): string {
  const from = query.from || summary.firstDate;
  const to = query.to || summary.lastDate;
  return from && to ? `${formatDate(from)} – ${formatDate(to)}` : "All time";
}

function describeFilters({ query }: ExportDataset): string {
  const categories = query.categories.length === CATEGORIES.length ? "All categories" : query.categories.join(", ");
  const search = query.search.trim();
  return toPdfText(search ? `${categories} · matching “${search}”` : categories);
}

export async function serializePDF(dataset: ExportDataset): Promise<Blob> {
  const { records, summary, generatedAt } = dataset;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  doc.setProperties({ title: "Expense report", creator: "Spendwise" });

  // Heading
  doc.setFillColor(...BRAND).rect(0, 0, width, 6, "F");
  doc.setFont("helvetica", "bold").setFontSize(20).setTextColor(...INK).text("Expense report", MARGIN, 50);
  doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(...MUTED);
  doc.text(describePeriod(dataset), MARGIN, 68);
  // Two lines at most, so a long search can't run into the figures below.
  const filterLines: string[] = doc.splitTextToSize(describeFilters(dataset), width - MARGIN * 2);
  doc.text(filterLines.slice(0, 2), MARGIN, 82);
  doc.text(`Generated ${generatedAt.toLocaleDateString("en-US", { dateStyle: "medium" })}`, width - MARGIN, 50, { align: "right" });

  // Key figures
  const figures = [
    ["Total", formatCurrency(summary.total)],
    ["Expenses", summary.count.toLocaleString("en-US")],
    ["Average", formatCurrency(summary.average)],
  ];
  const gap = 12;
  const boxWidth = (width - MARGIN * 2 - gap * 2) / 3;
  figures.forEach(([label, value], i) => {
    const x = MARGIN + i * (boxWidth + gap);
    doc.setDrawColor(...LINE).setFillColor(...STRIPE).roundedRect(x, 110, boxWidth, 50, 6, 6, "FD");
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...MUTED).text(label, x + 12, 128);
    doc.setFont("helvetica", "bold").setFontSize(14).setTextColor(...INK).text(value, x + 12, 147);
  });

  const shared = {
    theme: "plain" as const,
    margin: { left: MARGIN, right: MARGIN, top: MARGIN, bottom: 50 },
    styles: { font: "helvetica", fontSize: 9, cellPadding: 6, textColor: INK, lineColor: LINE },
    headStyles: { fontStyle: "bold" as const, textColor: MUTED, lineWidth: { bottom: 1 } },
    footStyles: { fontStyle: "bold" as const, lineWidth: { top: 1 } },
    alternateRowStyles: { fillColor: STRIPE },
    showFoot: "lastPage" as const,
  };
  const right = { halign: "right" as const };

  autoTable(doc, {
    ...shared,
    startY: 176,
    head: [["Category", { content: "Expenses", styles: right }, { content: "Share", styles: right }, { content: "Total", styles: right }]],
    body: summary.byCategory.map((c) => [
      c.category,
      String(c.count),
      `${summary.total ? ((c.total / summary.total) * 100).toFixed(1) : "0.0"}%`,
      formatCurrency(c.total),
    ]),
    columnStyles: { 1: right, 2: right, 3: right },
  });

  autoTable(doc, {
    ...shared,
    head: [["Date", "Category", "Description", { content: "Amount", styles: right }]],
    body: records.map((e) => [formatDate(e.date), e.category, toPdfText(e.description), formatCurrency(e.amount)]),
    foot: [["Total", "", "", { content: formatCurrency(summary.total), styles: right }]],
    columnStyles: { 0: { cellWidth: 80 }, 1: { cellWidth: 95 }, 3: { ...right, cellWidth: 90 } },
    rowPageBreak: "avoid",
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...MUTED);
    doc.text("Spendwise", MARGIN, height - 24);
    doc.text(`Page ${page} of ${pages}`, width - MARGIN, height - 24, { align: "right" });
  }
  return doc.output("blob");
}
