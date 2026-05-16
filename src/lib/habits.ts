import type { Habit } from "@/store/useAppStore";

export function toISODate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysISO(iso: string, days: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function weekdayLabel(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"][date.getDay()];
}

export function parseISODate(value: string): Date | null {
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function applyHabitRollover(habit: Habit, today = toISODate(new Date())): Habit {
  if (habit.trackingDate >= today) return habit;

  const yesterday = addDaysISO(today, -1);
  const maxStreak = Math.max(habit.maxStreak, habit.streak);
  const markedOnLastDay = habit.trackingDate === yesterday && habit.doneToday;
  const streak = markedOnLastDay ? habit.streak : 0;

  return {
    ...habit,
    maxStreak,
    streak,
    doneToday: false,
    trackingDate: today,
  };
}

export function toggleHabitMark(habit: Habit, today = toISODate(new Date())): Habit {
  const synced = applyHabitRollover(habit, today);

  if (synced.doneToday) {
    return {
      ...synced,
      doneToday: false,
      streak: Math.max(0, synced.streak - 1),
      trackingDate: today,
    };
  }

  return {
    ...synced,
    doneToday: true,
    streak: synced.streak + 1,
    trackingDate: today,
  };
}

export function normalizeHabits(habits: Habit[], today = toISODate(new Date())) {
  return habits.map((h) => applyHabitRollover(h, today));
}
