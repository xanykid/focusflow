import type { FinanceEntry } from "@/store/useAppStore";
import { addDaysISO, toISODate, weekdayLabel } from "@/lib/habits";

export function getLast7Days(today = toISODate(new Date())) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDaysISO(today, i - 6);
    return { date, label: weekdayLabel(date) };
  });
}

export function dailyProfitForDate(entries: FinanceEntry[], date: string) {
  return entries.reduce((acc, entry) => {
    if (entry.date !== date) return acc;
    return acc + (entry.type === "income" ? entry.amount : -entry.amount);
  }, 0);
}

export function weeklyDailyProfit(entries: FinanceEntry[], today = toISODate(new Date())) {
  const days = getLast7Days(today);
  return {
    labels: days.map((d) => d.label),
    values: days.map((d) => dailyProfitForDate(entries, d.date)),
  };
}
