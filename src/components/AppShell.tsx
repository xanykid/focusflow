"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Banknote,
  CalendarDays,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Circle,
  LayoutDashboard,
  Check,
  LogOut,
  Menu,
  Plus,
  Settings,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { weeklyDailyProfit } from "@/lib/finance";
import { parseISODate, toISODate } from "@/lib/habits";
import { PageKey, useAppStore } from "@/store/useAppStore";

const navLabels: Record<PageKey, string> = {
  dashboard: "Главная панель",
  tasks: "Задачи",
  habits: "Привычки",
  finance: "Финансы",
  settings: "Настройки",
};

const nav = [
  { id: "dashboard" as PageKey, icon: LayoutDashboard },
  { id: "tasks" as PageKey, icon: CheckCircle2 },
  { id: "habits" as PageKey, icon: Target },
  { id: "finance" as PageKey, icon: Wallet },
  { id: "settings" as PageKey, icon: Settings },
];

const DELETE_BTN_CLASS =
  "p-2 rounded-xl bg-red-500/15 text-rose-300 hover:bg-red-500/25 transition";

const priorityLabels: Record<"high" | "medium" | "low", string> = {
  high: "Высокий",
  medium: "Средний",
  low: "Низкий",
};

const money = (n: number) => new Intl.NumberFormat("ru-RU").format(n) + " ₽";

const GlassCard = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`glass rounded-2xl p-4 md:p-5 ${className}`}>{children}</div>
);

const SectionTitle = ({ title }: { title: string }) => <h2 className="text-xl md:text-2xl font-semibold mb-4">{title}</h2>;

export function AppShell() {
  const { activePage, setActivePage, user, logout, syncError, clearSyncError, isDataLoading } = useAppStore();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen p-3 md:p-6">
      <div className="mx-auto max-w-7xl grid gap-4 md:gap-6 md:grid-cols-[260px_1fr]">
        <button className="glass md:hidden flex items-center gap-2 rounded-xl p-3" onClick={() => setOpen(true)}>
          <Menu size={18} /> Меню
        </button>
        <aside className="hidden md:block glass rounded-2xl p-4 h-[calc(100vh-3rem)] sticky top-6 overflow-hidden">
          <SidebarContent
            activePage={activePage}
            setActivePage={setActivePage}
            user={user}
            onLogout={() => void logout()}
          />
        </aside>
        {open && (
          <div className="fixed inset-0 z-30 bg-black/35 backdrop-blur-sm md:hidden">
            <aside className="glass h-[100dvh] max-h-[100dvh] w-[84%] max-w-xs p-4 flex flex-col overflow-hidden">
              <div className="shrink-0 flex justify-end mb-3">
                <button type="button" onClick={() => setOpen(false)} aria-label="Закрыть меню">
                  <X />
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <SidebarContent
                  activePage={activePage}
                  setActivePage={(p) => {
                    setActivePage(p);
                    setOpen(false);
                  }}
                  user={user}
                  onLogout={() => void logout()}
                />
              </div>
            </aside>
          </div>
        )}
        <main className="space-y-4 md:space-y-6">
          {isDataLoading && (
            <motion.div className="glass rounded-2xl px-4 py-3 border border-blue-400/20 bg-blue-500/10">
              <p className="text-sm text-blue-100">Загрузка данных…</p>
            </motion.div>
          )}
          {syncError && (
            <div className="glass rounded-2xl px-4 py-3 flex items-start justify-between gap-3 border border-rose-400/30 bg-rose-500/10">
              <p className="text-sm text-rose-200">{syncError}</p>
              <button
                type="button"
                onClick={clearSyncError}
                className="text-rose-200 hover:text-white shrink-0"
                aria-label="Закрыть"
              >
                <X size={16} />
              </button>
            </div>
          )}
          <div>
            {activePage === "dashboard" && <DashboardPage />}
            {activePage === "tasks" && <TasksPage />}
            {activePage === "habits" && <HabitsPage />}
            {activePage === "finance" && <FinancePage />}
            {activePage === "settings" && <SettingsPage />}
          </div>
        </main>
      </div>
    </div>
  );

}

function SidebarContent({
  activePage: current,
  setActivePage: setPage,
  user,
  onLogout,
}: {
  activePage: PageKey;
  setActivePage: (p: PageKey) => void;
  user: { name: string; email: string } | null;
  onLogout: () => void;
}) {
  return (
    <div className="h-full min-h-0 flex flex-col">
      <div className="shrink-0 mb-6">
        <h1 className="text-2xl font-semibold">FocusFlow</h1>
      </div>
      <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-2">
        {nav.map((n) => (
          <button
            key={n.id}
            onClick={() => setPage(n.id)}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition ${
              current === n.id
                ? "accent-bg text-white shadow-[0_8px_20px_rgba(59,130,246,0.35)]"
                : "bg-white/10 hover:bg-white/15"
            }`}
          >
            <n.icon size={16} />
            {navLabels[n.id]}
          </button>
        ))}
      </nav>
      <div className="shrink-0 mt-auto pt-4 border-t border-white/10">
        <p className="font-medium truncate">{user?.name ?? "—"}</p>
        <p className="text-sm text-muted truncate mt-0.5 mb-3">{user?.email ?? ""}</p>
        <button
          type="button"
          onClick={onLogout}
          className={`w-full flex items-center justify-center gap-2 ${DELETE_BTN_CLASS}`}
        >
          <LogOut size={16} />
          Выйти
        </button>
      </div>
    </div>
  );
}

function DashboardPage() {
  const { tasks, habits, entries, setActivePage } = useAppStore();
  const today = new Date().toISOString().split("T")[0];
  const todayTasks = tasks.filter((t) => t.dueDate === today && !t.done).length;
  const habitsDone = habits.filter((h) => h.doneToday).length;
  const habitRate = habits.length ? Math.round((habitsDone / habits.length) * 100) : 0;
  const balance = entries.reduce((acc, e) => acc + (e.type === "income" ? e.amount : -e.amount), 0);

  const weekLabels = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  const weeklyProfit = useMemo(() => weeklyDailyProfit(entries), [entries]);
  const completedByWeekday = useMemo(() => {
    const counts = [0, 0, 0, 0, 0, 0, 0];
    tasks.forEach((task) => {
      if (!task.done) return;
      const d = parseISODate(task.dueDate);
      if (!d) return;
      const mondayBased = (d.getDay() + 6) % 7;
      counts[mondayBased] += 1;
    });
    return counts;
  }, [tasks]);

  return (
    <div className="space-y-4 md:space-y-6">
      <SectionTitle title="Главная панель" />
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard title="Задач на сегодня" value={String(todayTasks)} icon={CalendarCheck2} />
        <StatCard title="Выполнение привычек" value={`${habitRate}%`} icon={Target} />
        <StatCard title="Текущий баланс" value={money(balance)} icon={Banknote} />
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <BarChart
          title="Выполненные задачи за неделю"
          values={completedByWeekday}
          labels={weekLabels}
          color="from-blue-500 to-purple-500"
        />
        <SignedBarChart
          title="Прибыль за неделю (доход − расход)"
          values={weeklyProfit.values}
          labels={weeklyProfit.labels}
        />
      </div>
      <GlassCard>
        <p className="text-sm text-muted mb-3">Быстрые действия</p>
        <div className="flex flex-wrap gap-3">
          <ActionButton onClick={() => setActivePage("tasks")} title="Добавить задачу" />
          <ActionButton onClick={() => setActivePage("habits")} title="Добавить привычку" />
          <ActionButton onClick={() => setActivePage("finance")} title="Добавить расход" />
        </div>
      </GlassCard>
    </div>
  );
}

function TasksPage() {
  const { tasks, addTask, toggleTask, deleteTask } = useAppStore();
  const [filter, setFilter] = useState<"today" | "upcoming" | "completed">("today");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(new Date().toISOString().split("T")[0]);
  const [priority, setPriority] = useState<"high" | "medium" | "low">("medium");
  const today = new Date().toISOString().split("T")[0];

  const filtered = tasks.filter((t) => {
    if (filter === "completed") return t.done;
    if (filter === "today") return t.dueDate === today && !t.done;
    return t.dueDate > today && !t.done;
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const isPastDate = dueDate < today;
    addTask({ title, dueDate, priority, done: isPastDate });
    setTitle("");
  };

  return (
    <div className="space-y-4">
      <SectionTitle title="Задачи" />
      <GlassCard className="relative z-20 overflow-visible">
        <form onSubmit={onSubmit} className="grid md:grid-cols-[1fr_150px_140px_auto] gap-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Новая задача..." className="ui-input rounded-xl px-3 py-2 outline-none" />
          <CustomDatePicker value={dueDate} onChange={setDueDate} />
          <select value={priority} onChange={(e) => setPriority(e.target.value as "high" | "medium" | "low")} className="ui-select rounded-xl px-3 py-2 outline-none">
            <option value="high">Высокий</option>
            <option value="medium">Средний</option>
            <option value="low">Низкий</option>
          </select>
          <button className="accent-bg rounded-xl px-3 py-2 text-white flex items-center justify-center gap-2"><Plus size={16} /> Добавить</button>
        </form>
      </GlassCard>
      <div className="flex gap-2">
        {[
          ["today", "Сегодня"],
          ["upcoming", "Предстоящие"],
          ["completed", "Выполненные"],
        ].map(([id, title]) => (
          <button key={id} className={`px-3 py-2 rounded-xl ${filter === id ? "accent-bg text-white" : "glass"}`} onClick={() => setFilter(id as "today" | "upcoming" | "completed")}>
            {title}
          </button>
        ))}
      </div>
      <div className="space-y-2 relative z-0">
        {filtered.map((t) => (
          <motion.div whileHover={{ scale: 1.01 }} key={t.id}>
            <GlassCard className="flex items-center justify-between">
              <button className="flex items-center gap-3 text-left" onClick={() => toggleTask(t.id)}>
                {t.done ? <CheckCircle2 className="text-emerald-400" size={18} /> : <Circle size={18} />}
                <span className={t.done ? "line-through opacity-70" : ""}>{t.title}</span>
              </button>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted">{t.dueDate}</span>
                <span className="px-2 py-1 rounded-lg bg-white/10">{priorityLabels[t.priority]}</span>
                <button
                  type="button"
                  onClick={() => deleteTask(t.id)}
                  className={DELETE_BTN_CLASS}
                  aria-label="Удалить задачу"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </GlassCard>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function CustomDatePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const initial = parseISODate(value) ?? new Date();
  const [viewDate, setViewDate] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = parseISODate(value);
  const weekDays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  const monthTitle = viewDate.toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
  const days = useMemo(() => getMonthGrid(viewDate), [viewDate]);

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  return (
    <div className="relative z-30" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="ui-input rounded-xl px-3 py-2 outline-none w-full flex items-center justify-between"
      >
        <span>{formatDateRu(selected ?? new Date())}</span>
        <CalendarDays size={16} className="text-muted" />
      </button>
      {open && (
        <div className="absolute z-[120] mt-2 w-[280px] rounded-2xl p-3 bg-[#0f172a] border border-white/15 shadow-2xl">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              className="p-1 rounded-lg hover:bg-white/10"
              onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))}
            >
              <ChevronLeft size={16} />
            </button>
            <p className="text-sm font-medium capitalize">{monthTitle}</p>
            <button
              type="button"
              className="p-1 rounded-lg hover:bg-white/10"
              onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))}
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted mb-1">
            {weekDays.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, idx) => {
              const isCurrentMonth = day.getMonth() === viewDate.getMonth();
              const iso = toISODate(day);
              const isSelected = iso === value;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                  }}
                  className={`h-8 rounded-lg text-xs transition ${
                    isSelected
                      ? "accent-bg text-white"
                      : isCurrentMonth
                        ? "hover:bg-white/10"
                        : "text-muted/60 hover:bg-white/5"
                  }`}
                >
                  {day.getDate()}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function formatDateRu(date: Date) {
  return date.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function getMonthGrid(monthDate: Date) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const first = new Date(year, month, 1);
  const firstDayMondayBased = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - firstDayMondayBased);
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

function HabitsPage() {
  const { habits, addHabit, toggleHabitMark, deleteHabit } = useAppStore();
  const [habit, setHabit] = useState("");
  return (
    <div className="space-y-4">
      <SectionTitle title="Привычки" />
      <GlassCard>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!habit.trim()) return;
            addHabit(habit.trim());
            setHabit("");
          }}
          className="flex gap-2"
        >
          <input value={habit} onChange={(e) => setHabit(e.target.value)} placeholder="Новая привычка..." className="flex-1 rounded-xl px-3 py-2 bg-white/10 outline-none" />
          <button className="accent-bg text-white rounded-xl px-4 py-2">Создать</button>
        </form>
      </GlassCard>
      <div className="grid md:grid-cols-2 gap-4">
        {habits.map((h) => (
          <GlassCard key={h.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium truncate">{h.title}</p>
                <motion.div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                  <span>
                    Текущая серия: <span className="text-emphasis font-medium">{h.streak}</span> дн.
                  </span>
                  <span>
                    Максимум: <span className="text-emphasis font-medium">{h.maxStreak}</span> дн.
                  </span>
                </motion.div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void toggleHabitMark(h.id)}
                  className={`p-2 rounded-xl transition ${
                    h.doneToday ? "bg-emerald-500/25 text-emerald-400" : "bg-white/10 text-muted hover:bg-white/15"
                  }`}
                  aria-label={h.doneToday ? "Снять отметку" : "Отметить день"}
                >
                  <Check size={20} strokeWidth={2.5} />
                </button>
                <button
                  type="button"
                  onClick={() => void deleteHabit(h.id)}
                  className="p-2 rounded-xl bg-red-500/15 text-rose-300 hover:bg-red-500/25 transition"
                  aria-label="Удалить привычку"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

function FinancePage() {
  const { entries, addEntry, deleteEntry } = useAppStore();
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState(0);
  const [type, setType] = useState<"income" | "expense">("expense");
  const [category, setCategory] = useState("Личное");
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split("T")[0]);
  const [chartType, setChartType] = useState<"income" | "expense">("income");
  const [historyFilter, setHistoryFilter] = useState<"all" | "income" | "expense">("all");
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [monthOpen, setMonthOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const [categoryColor, setCategoryColor] = useState("#3b82f6");
  const [categoryColors, setCategoryColors] = useState<Record<string, string>>({});
  const colorRef = useRef<HTMLDivElement>(null);
  const total = entries.reduce((acc, e) => acc + (e.type === "income" ? e.amount : -e.amount), 0);
  const monthOptions = getMonthOptions(24);
  const selectedDate = new Date(selectedMonth.year, selectedMonth.month, 1);
  const monthTitle = formatMonthYear(selectedDate);
  const monthEntries = entries.filter((e) => {
    const d = parseISODate(e.date);
    return d && d.getFullYear() === selectedMonth.year && d.getMonth() === selectedMonth.month;
  });
  const monthlyIncome = monthEntries
    .filter((e) => e.type === "income")
    .reduce((a, e) => a + e.amount, 0);
  const monthlyExpense = monthEntries
    .filter((e) => e.type === "expense")
    .reduce((a, e) => a + e.amount, 0);
  const chartEntries = monthEntries.filter((e) => e.type === chartType);
  const chartTotal = chartType === "income" ? monthlyIncome : monthlyExpense;
  const categorySegments = (() => {
    const map = new Map<string, number>();
    chartEntries.forEach((e) => {
      const prev = map.get(e.category) ?? 0;
      map.set(e.category, prev + e.amount);
    });
    return [...map.entries()].map(([name, value]) => ({ name, value }));
  })();
  const sortedHistory = [...entries]
    .filter((e) => (historyFilter === "all" ? true : e.type === historyFilter))
    .sort((a, b) => b.date.localeCompare(a.date));

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (!colorRef.current?.contains(event.target as Node)) setColorOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  return (
    <div className="space-y-4">
      <SectionTitle title="Финансы" />
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard title="Баланс" value={money(total)} icon={Wallet} />
        <StatCard title="Доходы" value={money(entries.filter((e) => e.type === "income").reduce((a, e) => a + e.amount, 0))} icon={TrendingUp} />
        <StatCard title="Расходы" value={money(entries.filter((e) => e.type === "expense").reduce((a, e) => a + e.amount, 0))} icon={Banknote} />
      </div>
      <GlassCard className="relative z-20 overflow-visible">
        <form
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_120px_130px_minmax(160px,1fr)_120px_150px_auto] gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || amount <= 0) return;
            addEntry({ title, amount, type, category, date: entryDate });
            setCategoryColors((prev) => ({ ...prev, [category]: categoryColor }));
            setTitle("");
            setAmount(0);
          }}
        >
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название операции" className="ui-input rounded-xl px-3 py-2 outline-none" />
          <input type="number" value={amount || ""} onChange={(e) => setAmount(Number(e.target.value))} placeholder="Сумма" className="ui-input rounded-xl px-3 py-2 outline-none" />
          <select value={type} onChange={(e) => setType(e.target.value as "income" | "expense")} className="ui-select rounded-xl px-3 py-2 outline-none">
            <option value="income">Доход</option>
            <option value="expense">Расход</option>
          </select>
          <input value={category} onChange={(e) => setCategory(e.target.value)} className="ui-input rounded-xl px-3 py-2 outline-none" />
          <div className="relative" ref={colorRef}>
            <button
              type="button"
              className="ui-input rounded-xl px-3 py-2 h-[40px] outline-none w-full flex items-center justify-between"
              onClick={() => setColorOpen((v) => !v)}
            >
              <span className="text-sm">Цвет</span>
              <span className="w-4 h-4 rounded-full border border-white/30" style={{ backgroundColor: categoryColor }} />
            </button>
            {colorOpen && (
              <div className="absolute z-[140] mt-2 w-56 rounded-xl border border-white/15 bg-[#0f172a] p-2 shadow-2xl">
                <div className="grid grid-cols-6 gap-2">
                  {DONUT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setCategoryColor(c);
                        setColorOpen(false);
                      }}
                      className={`w-7 h-7 rounded-full border ${categoryColor === c ? "border-white" : "border-white/20"}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
          <CustomDatePicker value={entryDate} onChange={setEntryDate} />
          <button className="accent-bg rounded-xl px-3 py-2 text-white">Добавить</button>
        </form>
      </GlassCard>
      <GlassCard className="relative z-10">
        <div className="flex flex-wrap items-center gap-2 justify-between mb-4 min-w-0">
          <p className="text-sm text-muted">Денежный поток за {monthTitle}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={`px-3 py-1.5 rounded-xl text-sm ${chartType === "income" ? "accent-bg text-white" : "bg-white/10"}`}
              onClick={() => setChartType("income")}
            >
              Доходы
            </button>
            <button
              type="button"
              className={`px-3 py-1.5 rounded-xl text-sm ${chartType === "expense" ? "accent-bg text-white" : "bg-white/10"}`}
              onClick={() => setChartType("expense")}
            >
              Расходы
            </button>
            <div className="relative">
              <button type="button" className="ui-input rounded-xl px-3 py-1.5 text-sm flex items-center gap-2 min-w-0" onClick={() => setMonthOpen((v) => !v)}>
                {monthTitle}
                <ChevronDown size={14} />
              </button>
              {monthOpen && (
                <div className="absolute right-0 mt-2 w-48 max-h-64 overflow-auto rounded-xl border border-white/15 bg-[#0f172a] shadow-2xl z-40">
                  {monthOptions.map((m) => {
                    const active = m.month === selectedMonth.month && m.year === selectedMonth.year;
                    return (
                      <button
                        type="button"
                        key={`${m.year}-${m.month}`}
                        className={`w-full text-left px-3 py-2 text-sm ${active ? "bg-white/15" : "hover:bg-white/10"}`}
                        onClick={() => {
                          setSelectedMonth({ month: m.month, year: m.year });
                          setMonthOpen(false);
                        }}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
        <DonutChart
          segments={categorySegments}
          centerValue={chartTotal}
          centerType={chartType}
          colorByCategory={categoryColors}
          fallbackColors={DONUT_COLORS}
        />
      </GlassCard>
      <GlassCard className="space-y-2">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold">История</h3>
          <select
            value={historyFilter}
            onChange={(e) => setHistoryFilter(e.target.value as "all" | "income" | "expense")}
            className="ui-select rounded-xl px-3 py-1.5 text-sm outline-none"
          >
            <option value="all">Все</option>
            <option value="income">Только доходы</option>
            <option value="expense">Только расходы</option>
          </select>
        </div>
        {sortedHistory.map((e) => (
          <div key={e.id} className="flex justify-between text-sm border-b border-white/10 pb-2">
            <div>
              <p>
                <span style={{ color: categoryColors[e.category] ?? "inherit" }}>{e.category}</span> •{" "}
                {e.title}
              </p>
              <p className="text-xs text-muted">{formatDateRu(parseISODate(e.date) ?? new Date())}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className={e.type === "income" ? "text-emerald-400" : "text-rose-300"}>
                {e.type === "income" ? "+" : "-"}{money(e.amount)}
              </span>
              <button
                type="button"
                onClick={() => deleteEntry(e.id)}
                className={DELETE_BTN_CLASS}
                aria-label="Удалить операцию"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
      </GlassCard>
    </div>
  );
}

function SettingsPage() {
  const { user, theme, setTheme, requestPasswordChangeEmail } = useAppStore();
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  const onRequestPasswordChange = async () => {
    setPasswordMessage("");
    setPasswordError("");
    setPasswordLoading(true);
    const result = await requestPasswordChangeEmail();
    setPasswordLoading(false);

    if (result) {
      setPasswordError(result);
      return;
    }

    setPasswordMessage(`Письмо отправлено на ${user?.email ?? "почту"}.`);
  };

  return (
    <div className="space-y-4">
      <SectionTitle title="Настройки" />
      <GlassCard>
        <div>
          <p className="font-medium">Профиль пользователя</p>
          <p className="text-sm text-muted">Данные вашего аккаунта.</p>
        </div>
        <div className="mt-4 space-y-3">
          <div>
            <p className="text-sm text-muted">Имя:</p>
            <p className="font-medium mt-0.5">{user?.name ?? "—"}</p>
          </div>
          <div>
            <p className="text-sm text-muted">Email:</p>
            <p className="font-medium mt-0.5 break-all">{user?.email ?? "—"}</p>
          </div>
        </div>
      </GlassCard>
      <GlassCard>
        <div>
          <p className="font-medium">Безопасность</p>
          <p className="text-sm text-muted">Смена пароля по ссылке из письма.</p>
        </div>
        <div className="mt-4 space-y-3">
          {passwordError && <p className="text-sm text-rose-300">{passwordError}</p>}
          {passwordMessage && <p className="text-sm text-emerald-400">{passwordMessage}</p>}
          <button
            type="button"
            className="accent-bg text-white rounded-xl px-4 py-2 disabled:opacity-60"
            disabled={passwordLoading}
            onClick={() => void onRequestPasswordChange()}
          >
            {passwordLoading ? "Отправка…" : "Отправить письмо"}
          </button>
        </div>
      </GlassCard>
      <GlassCard className="flex items-center justify-between">
        <div>
          <p className="font-medium">Тема интерфейса</p>
          <p className="text-sm text-muted">Переключение между светлой и темной темой.</p>
        </div>
        <button className="px-3 py-2 rounded-xl bg-white/10" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
          {theme === "dark" ? "Тёмная" : "Светлая"}
        </button>
      </GlassCard>
    </div>
  );
}

function StatCard({ title, value, icon: Icon }: { title: string; value: string; icon: React.ComponentType<{ size?: number }>; }) {
  return (
    <motion.div whileHover={{ scale: 1.02 }}>
      <GlassCard>
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm text-muted">{title}</p>
            <p className="text-2xl mt-2 font-semibold">{value}</p>
          </div>
          <div className="p-2 rounded-lg bg-white/10">
            <Icon size={18} />
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}

function BarChart({
  title,
  values,
  labels,
  color,
}: {
  title: string;
  values: number[];
  labels: string[];
  color: string;
}) {
  const max = useMemo(() => Math.max(...values, 1), [values]);
  return (
    <GlassCard>
      <p className="text-sm text-muted mb-3">{title}</p>
      <div className="h-52 flex items-end gap-2">
        {values.map((v, i) => {
          const label = labels[i] ?? `#${i + 1}`;
          return (
            <motion.div key={i} whileHover={{ scale: 1.01 }} className="flex-1 h-full flex flex-col justify-end items-center gap-1">
              <span className="text-xs text-muted tabular-nums">{v}</span>
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${(v / max) * 100}%` }}
                transition={{ delay: i * 0.05 }}
                className={`w-full rounded-t-xl bg-gradient-to-t ${color}`}
              />
              <span className="text-xs text-muted">{label}</span>
            </motion.div>
          );
        })}
      </div>
    </GlassCard>
  );
}

function SignedBarChart({
  title,
  values,
  labels,
}: {
  title: string;
  values: number[];
  labels: string[];
}) {
  const maxAbs = useMemo(() => Math.max(...values.map((v) => Math.abs(v)), 1), [values]);
  const formatValue = (n: number) => {
    const abs = Math.abs(n);
    if (abs >= 1000) return `${(n / 1000).toFixed(1)}k`;
    return String(n);
  };

  return (
    <GlassCard>
      <p className="text-sm text-muted mb-3">{title}</p>
      <div className="h-52 flex gap-2">
        {values.map((v, i) => {
          const label = labels[i] ?? `#${i + 1}`;
          const heightPct = (Math.abs(v) / maxAbs) * 46;
          const positive = v >= 0;
          return (
            <div key={i} className="flex-1 h-full flex flex-col items-center">
              <div className="flex-1 w-full flex flex-col justify-end items-center min-h-0">
                {positive && (
                  <>
                    <span className="text-[10px] text-muted tabular-nums mb-0.5">{formatValue(v)}</span>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${heightPct}%` }}
                      transition={{ delay: i * 0.05 }}
                      className="w-full rounded-t-lg bg-gradient-to-t from-emerald-600 to-emerald-400 min-h-[2px]"
                    />
                  </>
                )}
              </div>
              <div className="w-full h-px bg-white/25 shrink-0 my-1" />
              <div className="flex-1 w-full flex flex-col justify-start items-center min-h-0">
                {!positive && (
                  <>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${heightPct}%` }}
                      transition={{ delay: i * 0.05 }}
                      className="w-full rounded-b-lg bg-gradient-to-b from-rose-500 to-rose-400 min-h-[2px]"
                    />
                    <span className="text-[10px] text-muted tabular-nums mt-0.5">{formatValue(v)}</span>
                  </>
                )}
              </div>
              <span className="text-xs text-muted mt-1 shrink-0">{label}</span>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}

function ActionButton({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <motion.button whileHover={{ scale: 1.03 }} onClick={onClick} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 transition">
      {title}
    </motion.button>
  );
}

function DonutChart({
  segments,
  centerValue,
  centerType,
  colorByCategory,
  fallbackColors,
}: {
  segments: Array<{ name: string; value: number }>;
  centerValue: number;
  centerType: "income" | "expense";
  colorByCategory: Record<string, string>;
  fallbackColors: string[];
}) {
  const total = segments.reduce((acc, s) => acc + s.value, 0);
  const gapDeg = 1.8;
  const maxSegments = 8;
  const normalized = segments
    .slice()
    .sort((a, b) => b.value - a.value)
    .slice(0, maxSegments);
  const colors = normalized.map((s, idx) => colorByCategory[s.name] ?? fallbackColors[idx % fallbackColors.length]);
  const amountText = `${centerType === "income" ? "+" : "-"}${money(Math.abs(centerValue))}`;
  const centerFontSize = getCenterAmountFontSize(amountText.length);
  const gapTotal = normalized.length > 1 ? normalized.length * gapDeg : 0;
  const drawableDeg = Math.max(0, 360 - gapTotal);
  let angle = 0;
  const gradientParts: string[] = [];
  normalized.forEach((segment, idx) => {
    const segDeg = total === 0 ? 0 : (segment.value / total) * drawableDeg;
    const start = angle;
    const end = start + segDeg;
    gradientParts.push(`${colors[idx]} ${start}deg ${end}deg`);
    angle = end;
    if (normalized.length > 1) {
      const gapEnd = Math.min(360, angle + gapDeg);
      gradientParts.push(`rgba(255,255,255,0.08) ${angle}deg ${gapEnd}deg`);
      angle = gapEnd;
    }
  });
  const conicStyle = {
    background:
      normalized.length === 0
        ? "rgba(255,255,255,0.12)"
        : `conic-gradient(${gradientParts.join(", ")})`,
    WebkitMaskImage: "radial-gradient(circle, transparent 0 88px, #000 88px)",
    maskImage: "radial-gradient(circle, transparent 0 88px, #000 88px)",
  };

  return (
    <div className="grid md:grid-cols-[300px_1fr] gap-4 items-center">
      <div className="relative w-[220px] h-[220px] mx-auto shrink-0">
        <div className="absolute inset-0 rounded-full" style={conicStyle} />
        <div className="absolute inset-0 flex items-center justify-center text-center" >
          <div className="w-[150px] flex items-center justify-center">
            <p
              className={`font-semibold leading-none whitespace-nowrap ${centerType === "income" ? "text-emerald-400" : "text-rose-300"}`}
              style={{ fontSize: `${centerFontSize}px`, lineHeight: 1 }}
            >
              {amountText}
            </p>
          </div>
        </div>
      </div>
      <div className="space-y-2">
        {normalized.length === 0 && <p className="text-sm text-muted">За выбранный период пока нет операций.</p>}
        {normalized.map((s, idx) => (
          <div key={s.name} className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colors[idx] }} />
              <span>{s.name}</span>
            </div>
            <span className="text-muted">{money(s.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const DONUT_COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#06b6d4", "#ec4899", "#84cc16"];

function getMonthOptions(count: number) {
  const current = new Date();
  const options: Array<{ year: number; month: number; label: string }> = [];
  for (let i = 0; i < count; i += 1) {
    const d = new Date(current.getFullYear(), current.getMonth() - i, 1);
    options.push({
      year: d.getFullYear(),
      month: d.getMonth(),
      label: formatMonthYear(d),
    });
  }
  return options;
}

function formatMonthYear(date: Date) {
  const raw = date.toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
  return raw.replace(/\s*г\.?$/u, "");
}

function getCenterAmountFontSize(length: number) {
  if (length <= 10) return 24;
  if (length <= 12) return 21;
  if (length <= 14) return 18;
  return 16;
}
