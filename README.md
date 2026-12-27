# Spendwise — Expense Tracker

A personal expense tracker built with Next.js 14 (App Router), TypeScript and Tailwind CSS. Data is stored in your browser's localStorage.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
# production:
npm run build && npm start
```

## Project structure

```
app/            layout, Dashboard (/), Expenses (/expenses), Exports (/exports), shared reports (/shared)
components/     AppShell (nav + add/edit modal), ExpenseForm, ExpenseList, FilterBar,
                SummaryCards, Charts, Modal, Toast, EmptyState, Skeleton
  cloud/        the Exports page: create, connections, schedules, history, shared links
lib/            types, utils (validation, filtering), ExpensesContext (localStorage), sampleData
  cloud/        report templates, schedules, share links, and CloudContext, which runs exports in the background
```

## Testing checklist

1. **Empty state**: first visit shows "No expenses yet". Click **Load sample data** to get 6 months of data.
2. **Add**: click **+ Add expense**. Submit empty → validation errors. Try amount `0`, `-5`, `1.234`, a future date → each is rejected. Enter valid data → success toast.
3. **Dashboard**: summary cards (total, this month with % vs last month, top category, average), monthly bar chart (hover a bar), category donut, recent 5 expenses.
4. **Expenses page**: search by description, filter by category, set a date range or use a preset (This month / Last 30 days / This year), and clear filters. Count and total update live.
5. **Edit**: hover a row (always visible on mobile) → ✎ → change it → save.
6. **Delete**: 🗑 → confirm → toast with **Undo**.
7. **Exports**: pick a report and a destination on the Exports page. Email and cloud services are simulated: nothing leaves the browser. Downloads, share links and QR codes are real. Schedules run only while the app is open.
8. **Persistence**: reload the page; the data is still there. To reset, run `localStorage.removeItem("expense-tracker:v1")` in the browser console.
9. **Responsive**: narrow the window or use device mode; the modal becomes a bottom sheet.
