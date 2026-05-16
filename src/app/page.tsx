"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { AuthPanel } from "@/components/AuthPanel";
import { useAppStore } from "@/store/useAppStore";

export default function Home() {
  const { isAuthenticated, isInitializing, initSession, theme } = useAppStore();
  const [authNotice, setAuthNotice] = useState("");

  useEffect(() => {
    void initSession();
  }, [initSession]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const auth = params.get("auth");
    if (auth === "password-updated") {
      setAuthNotice("Пароль обновлён.");
    } else if (auth === "error") {
      setAuthNotice("Ссылка устарела.");
    }
    if (auth) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  if (isInitializing) {
    return (
      <div className="min-h-screen grid place-items-center p-4">
        <div className="glass rounded-3xl px-8 py-6 text-center">
          <p className="text-lg font-medium">FocusFlow</p>
          <p className="text-sm text-muted mt-2">Загрузка…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPanel />;
  }

  return (
    <>
      {authNotice && (
        <div className="fixed top-4 left-1/2 z-50 -translate-x-1/2 max-w-md w-[calc(100%-2rem)] glass rounded-xl px-4 py-3 border border-emerald-400/30 bg-emerald-500/10 text-sm text-emerald-200 text-center">
          {authNotice}
        </div>
      )}
      <AppShell />
    </>
  );
}
