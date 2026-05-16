"use client";

import type { AuthChangeEvent, AuthError, AuthResponse, Session } from "@supabase/supabase-js";
import { create } from "zustand";
import { withTimeout } from "@/lib/async";
import { validatePasswordForLogin, validatePasswordForRegister } from "@/lib/password";
import { applyHabitRollover, toggleHabitMark as computeHabitToggle, toISODate } from "@/lib/habits";
import { mapAuthError, mapAuthUser } from "@/lib/supabase/auth";
import { authCallbackUrl } from "@/lib/supabase/site-url";
import { isDisplayNameAvailable } from "@/lib/supabase/profiles";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import * as db from "@/lib/supabase/data";

export type ThemeMode = "dark" | "light";
export type PageKey = "dashboard" | "tasks" | "habits" | "finance" | "settings";

export type Task = {
  id: string;
  title: string;
  dueDate: string;
  priority: "high" | "medium" | "low";
  done: boolean;
};

export type Habit = {
  id: string;
  title: string;
  streak: number;
  maxStreak: number;
  doneToday: boolean;
  trackingDate: string;
};

export type FinanceEntry = {
  id: string;
  type: "income" | "expense";
  title: string;
  amount: number;
  category: string;
  date: string;
};

type AppUser = { id: string; name: string; email: string };

type AppState = {
  isAuthenticated: boolean;
  isInitializing: boolean;
  isDataLoading: boolean;
  configError: string | null;
  syncError: string | null;
  user: AppUser | null;
  theme: ThemeMode;
  activePage: PageKey;
  tasks: Task[];
  habits: Habit[];
  entries: FinanceEntry[];
  initSession: () => Promise<void>;
  loadUserData: (userId?: string) => Promise<void>;
  login: (email: string, password: string) => Promise<string | null>;
  register: (name: string, email: string, password: string) => Promise<string | null>;
  requestPasswordChangeEmail: () => Promise<string | null>;
  resendSignupConfirmation: (email: string) => Promise<string | null>;
  logout: () => Promise<void>;
  clearSyncError: () => void;
  setTheme: (theme: ThemeMode) => void;
  setActivePage: (page: PageKey) => void;
  addTask: (task: Omit<Task, "id">) => Promise<void>;
  editTask: (id: string, task: Omit<Task, "id">) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  addHabit: (title: string) => Promise<void>;
  toggleHabitMark: (id: string) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  addEntry: (entry: Omit<FinanceEntry, "id">) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
};

const AUTH_TIMEOUT_MS = 20_000;

let authListenerAttached = false;
let loadDataPromise: Promise<void> | null = null;
let loadDataUserId: string | null = null;

function validateEmail(email: string) {
  if (!email.includes("@")) return "Некорректный email.";
  return null;
}

function syncErrorMessage(err: unknown) {
  return err instanceof Error ? err.message : "Не удалось загрузить данные.";
}

export const useAppStore = create<AppState>((set, get) => {
  const loadUserDataDeduped = async (userId: string, force = false) => {
    if (!force && loadDataPromise && loadDataUserId === userId) {
      return loadDataPromise;
    }

    loadDataUserId = userId;
    loadDataPromise = (async () => {
      let lastError: unknown;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        if (attempt > 0) {
          await new Promise((resolve) => setTimeout(resolve, 350 * attempt));
        }
        try {
          const supabase = createClient();
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (!session?.access_token) {
            throw new Error("Сессия ещё не готова. Попробуйте обновить страницу.");
          }
          const data = await db.fetchUserData(userId);
          set({ tasks: data.tasks, habits: data.habits, entries: data.entries });
          return;
        } catch (err) {
          lastError = err;
        }
      }
      throw lastError;
    })().finally(() => {
      loadDataPromise = null;
    });

    return loadDataPromise;
  };

  const establishSessionAndLoad = async (session: Session, blockUi: boolean) => {
    const supabase = createClient();
    const { error: sessionError } = await supabase.auth.setSession({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    });
    if (sessionError) throw sessionError;

    const user = mapAuthUser(session.user);
    set({
      isAuthenticated: true,
      user,
      isInitializing: blockUi,
      isDataLoading: true,
      activePage: "dashboard",
    });

    try {
      await loadUserDataDeduped(user.id, true);
      set({ syncError: null });
    } catch (err) {
      set({ syncError: syncErrorMessage(err) });
    } finally {
      set({ isInitializing: false, isDataLoading: false });
    }
  };

  const clearSessionState = () => {
    loadDataPromise = null;
    loadDataUserId = null;
    set({
      isAuthenticated: false,
      user: null,
      tasks: [],
      habits: [],
      entries: [],
      isInitializing: false,
      isDataLoading: false,
    });
  };

  return {
    isAuthenticated: false,
    isInitializing: true,
    isDataLoading: false,
    configError: null,
    syncError: null,
    user: null,
    theme: "dark",
    activePage: "dashboard",
    tasks: [],
    habits: [],
    entries: [],

    clearSyncError: () => set({ syncError: null }),

    initSession: async () => {
      if (!isSupabaseConfigured()) {
        set({
          isInitializing: false,
          configError:
            "Не заданы NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY в .env.local.",
        });
        return;
      }

      const supabase = createClient();
      set({ isInitializing: true, configError: null });

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        await establishSessionAndLoad(session, true);
      } else {
        clearSessionState();
      }

      if (!authListenerAttached) {
        authListenerAttached = true;
        supabase.auth.onAuthStateChange((event: AuthChangeEvent, nextSession: Session | null) => {
          if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;

          if (event === "SIGNED_OUT") {
            clearSessionState();
            set({ syncError: null });
            return;
          }

          if (event === "SIGNED_IN" && nextSession?.user) {
            setTimeout(() => {
              const state = get();
              const nextUserId = nextSession.user.id;
              if (state.isAuthenticated && state.user?.id === nextUserId) {
                if (state.isDataLoading) return;
                const empty = state.tasks.length === 0 && state.habits.length === 0 && state.entries.length === 0;
                if (!empty) return;
                set({ isDataLoading: true });
                void loadUserDataDeduped(nextUserId, true)
                  .then(() => set({ syncError: null, isDataLoading: false }))
                  .catch((err) => set({ syncError: syncErrorMessage(err), isDataLoading: false }));
                return;
              }
              void establishSessionAndLoad(nextSession, false);
            }, 0);
          }
        });
      }
    },

    loadUserData: async (userId) => {
      const id = userId ?? get().user?.id;
      if (!id) return;
      await loadUserDataDeduped(id);
    },

    login: async (email, password) => {
      const emailErr = validateEmail(email);
      if (emailErr) return emailErr;
      const passErr = validatePasswordForLogin(password);
      if (passErr) return passErr;

      const supabase = createClient();

      const { data, error } = await withTimeout<AuthResponse>(
        supabase.auth.signInWithPassword({ email, password }),
        AUTH_TIMEOUT_MS,
        "Превышено время ожидания входа. Проверьте интернет и попробуйте снова.",
      );

      if (error) return mapAuthError(error.message);
      if (!data.session) return "Не удалось получить сессию. Попробуйте ещё раз.";

      try {
        await establishSessionAndLoad(data.session, false);
      } catch (err) {
        return syncErrorMessage(err);
      }
      return null;
    },

    register: async (name, email, password) => {
      const trimmedName = name.trim();
      if (trimmedName.length < 2) return "Введите имя.";
      const emailErr = validateEmail(email);
      if (emailErr) return emailErr;
      const passErr = validatePasswordForRegister(password);
      if (passErr) return passErr;

      try {
        const available = await isDisplayNameAvailable(trimmedName);
        if (!available) return "Пользователь с таким именем уже существует.";
      } catch (err) {
        return err instanceof Error ? err.message : "Не удалось проверить имя.";
      }

      const supabase = createClient();

      const { data, error } = await withTimeout<AuthResponse>(
        supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name: trimmedName },
            emailRedirectTo: authCallbackUrl("/"),
          },
        }),
        AUTH_TIMEOUT_MS,
        "Превышено время ожидания регистрации. Проверьте интернет и попробуйте снова.",
      );

      if (error) return mapAuthError(error.message);
      if (data.user && !data.session) {
        return "NEEDS_EMAIL_CONFIRM";
      }
      if (!data.session) return "Не удалось получить сессию. Попробуйте ещё раз.";

      try {
        await establishSessionAndLoad(data.session, false);
      } catch (err) {
        return syncErrorMessage(err);
      }
      return null;
    },

    requestPasswordChangeEmail: async () => {
      const email = get().user?.email;
      if (!email) return "Сначала войдите в аккаунт.";

      const supabase = createClient();
      const resetResult = await withTimeout<{ error: AuthError | null }>(
        supabase.auth.resetPasswordForEmail(email, {
          redirectTo: authCallbackUrl("/auth/reset-password"),
        }),
        AUTH_TIMEOUT_MS,
        "Превышено время ожидания. Попробуйте снова.",
      );

      if (resetResult.error) return mapAuthError(resetResult.error.message);
      return null;
    },

    resendSignupConfirmation: async (email) => {
      const emailErr = validateEmail(email);
      if (emailErr) return emailErr;

      const supabase = createClient();
      const resendResult = await withTimeout<{ error: AuthError | null }>(
        supabase.auth.resend({
          type: "signup",
          email,
          options: { emailRedirectTo: authCallbackUrl("/") },
        }),
        AUTH_TIMEOUT_MS,
        "Превышено время ожидания. Попробуйте снова.",
      );

      if (resendResult.error) return mapAuthError(resendResult.error.message);
      return null;
    },

    logout: async () => {
      clearSessionState();
      set({ activePage: "dashboard", syncError: null });
      try {
        await withTimeout(
          createClient().auth.signOut(),
          AUTH_TIMEOUT_MS,
          "Выход выполнен локально, но сервер не ответил вовремя.",
        );
      } catch {
      }
    },

    setTheme: (theme) => set({ theme }),
    setActivePage: (activePage) => set({ activePage }),

    addTask: async (task) => {
      const userId = get().user?.id;
      if (!userId) return;

      const tempId = `temp-${crypto.randomUUID()}`;
      const optimistic: Task = { ...task, id: tempId };
      set((s) => ({ tasks: [optimistic, ...s.tasks] }));

      try {
        const created = await db.insertTask(userId, task);
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === tempId ? created : t)),
          syncError: null,
        }));
      } catch (err) {
        set((s) => ({
          tasks: s.tasks.filter((t) => t.id !== tempId),
          syncError: err instanceof Error ? err.message : "Не удалось сохранить задачу.",
        }));
      }
    },

    editTask: async (id, task) => {
      const userId = get().user?.id;
      if (!userId) return;
      const prev = get().tasks;
      set((s) => ({
        tasks: s.tasks.map((t) => (t.id === id ? { ...task, id } : t)),
      }));
      try {
        const updated = await db.updateTask(userId, id, task);
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? updated : t)),
          syncError: null,
        }));
      } catch (err) {
        set({ tasks: prev, syncError: err instanceof Error ? err.message : "Не удалось обновить задачу." });
      }
    },

    deleteTask: async (id) => {
      const userId = get().user?.id;
      if (!userId) return;
      const prev = get().tasks;
      set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
      try {
        await db.removeTask(userId, id);
        set({ syncError: null });
      } catch (err) {
        set({
          tasks: prev,
          syncError: err instanceof Error ? err.message : "Не удалось удалить задачу.",
        });
      }
    },

    toggleTask: async (id) => {
      const userId = get().user?.id;
      if (!userId) return;
      const task = get().tasks.find((t) => t.id === id);
      if (!task) return;
      const next = { ...task, done: !task.done };
      set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? next : t)) }));
      try {
        await db.patchTask(userId, id, { done: next.done });
        set({ syncError: null });
      } catch (err) {
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? task : t)),
          syncError: err instanceof Error ? err.message : "Не удалось обновить задачу.",
        }));
      }
    },

    addHabit: async (title) => {
      const userId = get().user?.id;
      if (!userId) return;
      const tempId = `temp-${crypto.randomUUID()}`;
      const today = toISODate(new Date());
      const optimistic: Habit = {
        id: tempId,
        title,
        streak: 0,
        maxStreak: 0,
        doneToday: false,
        trackingDate: today,
      };
      set((s) => ({ habits: [optimistic, ...s.habits] }));
      try {
        const created = await db.insertHabit(userId, title);
        set((s) => ({
          habits: s.habits.map((h) => (h.id === tempId ? created : h)),
          syncError: null,
        }));
      } catch (err) {
        set((s) => ({
          habits: s.habits.filter((h) => h.id !== tempId),
          syncError: err instanceof Error ? err.message : "Не удалось сохранить привычку.",
        }));
      }
    },

    toggleHabitMark: async (id) => {
      const userId = get().user?.id;
      if (!userId) return;
      const habit = get().habits.find((h) => h.id === id);
      if (!habit) return;

      const prev = applyHabitRollover(habit);
      const next = computeHabitToggle(prev);

      set((s) => ({ habits: s.habits.map((h) => (h.id === id ? next : h)) }));
      try {
        const saved = await db.updateHabit(userId, next);
        set((s) => ({
          habits: s.habits.map((h) => (h.id === id ? saved : h)),
          syncError: null,
        }));
      } catch (err) {
        set((s) => ({
          habits: s.habits.map((h) => (h.id === id ? prev : h)),
          syncError: err instanceof Error ? err.message : "Не удалось обновить привычку.",
        }));
      }
    },

    deleteHabit: async (id) => {
      const userId = get().user?.id;
      if (!userId) return;
      const prev = get().habits;
      set((s) => ({ habits: s.habits.filter((h) => h.id !== id) }));
      try {
        await db.removeHabit(userId, id);
        set({ syncError: null });
      } catch (err) {
        set({
          habits: prev,
          syncError: err instanceof Error ? err.message : "Не удалось удалить привычку.",
        });
      }
    },

    addEntry: async (entry) => {
      const userId = get().user?.id;
      if (!userId) return;
      const tempId = `temp-${crypto.randomUUID()}`;
      const optimistic: FinanceEntry = { ...entry, id: tempId };
      set((s) => ({ entries: [optimistic, ...s.entries] }));
      try {
        const created = await db.insertFinanceEntry(userId, entry);
        set((s) => ({
          entries: s.entries.map((e) => (e.id === tempId ? created : e)),
          syncError: null,
        }));
      } catch (err) {
        set((s) => ({
          entries: s.entries.filter((e) => e.id !== tempId),
          syncError: err instanceof Error ? err.message : "Не удалось сохранить операцию.",
        }));
      }
    },

    deleteEntry: async (id) => {
      const userId = get().user?.id;
      if (!userId) return;
      const prev = get().entries;
      set((s) => ({ entries: s.entries.filter((e) => e.id !== id) }));
      try {
        await db.removeFinanceEntry(userId, id);
        set({ syncError: null });
      } catch (err) {
        set({
          entries: prev,
          syncError: err instanceof Error ? err.message : "Не удалось удалить операцию.",
        });
      }
    },
  };
});
