import type { Category, Expense } from "./types";
import { generateId, toISO } from "./utils";

const samples: [Category, string, number][] = [
  ["Food", "Groceries at market", 84.32], ["Transportation", "Monthly transit pass", 75],
  ["Bills", "Electricity bill", 112.4], ["Entertainment", "Movie tickets", 28],
  ["Shopping", "Running shoes", 129.99], ["Food", "Dinner with friends", 56.8],
  ["Bills", "Internet", 60], ["Other", "Gift for mom", 45], ["Food", "Coffee", 4.75],
  ["Transportation", "Rideshare", 18.6], ["Entertainment", "Concert", 95], ["Shopping", "Books", 34.5],
];

export function makeSampleData(): Expense[] {
  const now = new Date();
  const out: Expense[] = [];
  for (let monthBack = 0; monthBack < 6; monthBack++) {
    samples.forEach(([category, description, amount], i) => {
      if ((i + monthBack) % 3 === 2) return;
      const d = new Date(now.getFullYear(), now.getMonth() - monthBack, 1 + ((i * 5 + monthBack) % 27));
      if (d > now) return;
      const jitter = 1 + (((i * 7 + monthBack * 3) % 10) - 5) / 25;
      out.push({ id: generateId(), date: toISO(d), amount: Math.round(amount * jitter * 100) / 100, category, description, createdAt: new Date().toISOString() });
    });
  }
  return out;
}
