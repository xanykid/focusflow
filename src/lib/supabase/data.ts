import { normalizeHabits, toISODate } from "@/lib/habits";
import type { FinanceEntry, Habit, Task } from "@/store/useAppStore";
import { createClient } from "./client";

type TaskRow = {
  id: string;
  user_id: string;
  title: string;
  due_date: string;
  priority: "high" | "medium" | "low";
  done: boolean;
};

type HabitRow = {
  id: string;
  user_id: string;
  title: string;
  streak: number;
  max_streak: number;
  done_today: boolean;
  tracking_date: string;
};

type FinanceRow = {
  id: string;
  user_id: string;
  type: "income" | "expense";
  title: string;
  amount: number;
  category: string;
  date: string;
};

function mapTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    dueDate: row.due_date,
    priority: row.priority,
    done: row.done,
  };
}

function mapHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    title: row.title,
    streak: row.streak,
    maxStreak: row.max_streak ?? 0,
    doneToday: row.done_today,
    trackingDate: row.tracking_date ?? toISODate(new Date()),
  };
}

function mapFinance(row: FinanceRow): FinanceEntry {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    amount: Number(row.amount),
    category: row.category,
    date: row.date,
  };
}

export async function fetchUserData(userId: string) {
  const supabase = createClient();
  const [tasksRes, habitsRes, entriesRes] = await Promise.all([
    supabase.from("tasks").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("habits").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase
      .from("finance_entries")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  const err = tasksRes.error ?? habitsRes.error ?? entriesRes.error;
  if (err) {
    const msg = err.message.toLowerCase();
    if (msg.includes("does not exist") || msg.includes("schema cache")) {
      throw new Error("Таблицы в базе не найдены. Проверьте schema.sql в Supabase.");
    }
    throw err;
  }

  const today = toISODate(new Date());
  const habits = (habitsRes.data as HabitRow[]).map(mapHabit);
  const normalized = normalizeHabits(habits, today);

  await Promise.all(
    normalized.map(async (habit, index) => {
      const original = habits[index];
      if (
        habit.streak === original.streak &&
        habit.maxStreak === original.maxStreak &&
        habit.doneToday === original.doneToday &&
        habit.trackingDate === original.trackingDate
      ) {
        return;
      }
      await updateHabit(userId, habit);
    }),
  );

  return {
    tasks: (tasksRes.data as TaskRow[]).map(mapTask),
    habits: normalized,
    entries: (entriesRes.data as FinanceRow[]).map(mapFinance),
  };
}

export async function insertTask(userId: string, task: Omit<Task, "id">) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: userId,
      title: task.title,
      due_date: task.dueDate,
      priority: task.priority,
      done: task.done,
    })
    .select()
    .single();
  if (error) throw error;
  return mapTask(data as TaskRow);
}

export async function updateTask(userId: string, id: string, task: Omit<Task, "id">) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({
      title: task.title,
      due_date: task.dueDate,
      priority: task.priority,
      done: task.done,
    })
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw error;
  return mapTask(data as TaskRow);
}

export async function patchTask(userId: string, id: string, patch: Partial<Omit<Task, "id">>) {
  const supabase = createClient();
  const row: Record<string, unknown> = {};
  if (patch.title !== undefined) row.title = patch.title;
  if (patch.dueDate !== undefined) row.due_date = patch.dueDate;
  if (patch.priority !== undefined) row.priority = patch.priority;
  if (patch.done !== undefined) row.done = patch.done;

  const { data, error } = await supabase
    .from("tasks")
    .update(row)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw error;
  return mapTask(data as TaskRow);
}

export async function removeTask(userId: string, id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", id).eq("user_id", userId);
  if (error) throw error;
}

export async function insertHabit(userId: string, title: string) {
  const supabase = createClient();
  const today = toISODate(new Date());
  const { data, error } = await supabase
    .from("habits")
    .insert({
      user_id: userId,
      title,
      streak: 0,
      max_streak: 0,
      done_today: false,
      tracking_date: today,
    })
    .select()
    .single();
  if (error) throw error;
  return mapHabit(data as HabitRow);
}

export async function updateHabit(userId: string, habit: Habit) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("habits")
    .update({
      title: habit.title,
      streak: habit.streak,
      max_streak: habit.maxStreak,
      done_today: habit.doneToday,
      tracking_date: habit.trackingDate,
    })
    .eq("id", habit.id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw error;
  return mapHabit(data as HabitRow);
}

export async function removeHabit(userId: string, id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("habits").delete().eq("id", id).eq("user_id", userId);
  if (error) throw error;
}

export async function insertFinanceEntry(userId: string, entry: Omit<FinanceEntry, "id">) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("finance_entries")
    .insert({
      user_id: userId,
      type: entry.type,
      title: entry.title,
      amount: entry.amount,
      category: entry.category,
      date: entry.date,
    })
    .select()
    .single();
  if (error) throw error;
  return mapFinance(data as FinanceRow);
}

export async function removeFinanceEntry(userId: string, id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("finance_entries").delete().eq("id", id).eq("user_id", userId);
  if (error) throw error;
}
