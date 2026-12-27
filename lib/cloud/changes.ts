import type { Expense } from "../types";

function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** A small fingerprint per expense, enough to tell later what was added, edited or deleted. */
export function fingerprint(expenses: Expense[]): Record<string, string> {
  return Object.fromEntries(expenses.map((e) => [e.id, hash(JSON.stringify([e.date, e.amount, e.category, e.description]))]));
}

export function countChanges(before: Record<string, string>, after: Record<string, string>): number {
  const ids = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...ids].filter((id) => before[id] !== after[id]).length;
}
