"use client";

import { FormEvent, useState } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/useAppStore";

const NEEDS_EMAIL_CONFIRM = "NEEDS_EMAIL_CONFIRM";

export function AuthPanel() {
  const { login, register, resendSignupConfirmation, configError } = useAppStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    try {
      const result =
        mode === "login" ? await login(email, password) : await register(name, email, password);
      if (result === NEEDS_EMAIL_CONFIRM) {
        setInfo("Письмо отправлено. Подтвердите email и войдите.");
        setMode("login");
        return;
      }
      if (result) {
        setError(result);
        return;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось выполнить запрос.");
    } finally {
      setLoading(false);
    }
  };

  const onResendConfirmation = async () => {
    setError("");
    setInfo("");
    setResendLoading(true);
    const result = await resendSignupConfirmation(email);
    setResendLoading(false);
    if (result) {
      setError(result);
      return;
    }
    setInfo("Письмо отправлено снова.");
  };

  const showResend =
    mode === "login" &&
    (error.includes("Подтвердите email") || info.includes("Подтвердите email"));

  return (
    <div className="min-h-screen grid place-items-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass w-full max-w-md rounded-3xl p-6 md:p-8"
      >
        <h1 className="text-3xl font-semibold mb-2">FocusFlow</h1>
        <p className="text-sm text-muted mb-6">Задачи, привычки и финансы.</p>

        {configError && (
          <p className="text-sm text-amber-200 bg-amber-500/10 border border-amber-400/30 rounded-xl px-3 py-2 mb-4">
            {configError}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2 mb-4">
          <button
            type="button"
            className={`rounded-xl py-2 ${mode === "login" ? "accent-bg text-white" : "bg-white/10"}`}
            onClick={() => {
              setMode("login");
              setError("");
              setInfo("");
            }}
            disabled={loading}
          >
            Вход
          </button>
          <button
            type="button"
            className={`rounded-xl py-2 ${mode === "register" ? "accent-bg text-white" : "bg-white/10"}`}
            onClick={() => {
              setMode("register");
              setError("");
              setInfo("");
            }}
            disabled={loading}
          >
            Регистрация
          </button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          {mode === "register" && (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Имя"
              className="w-full rounded-xl px-3 py-2 bg-white/10 outline-none"
              disabled={loading || Boolean(configError)}
            />
          )}
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            type="email"
            autoComplete="email"
            className="w-full rounded-xl px-3 py-2 bg-white/10 outline-none"
            disabled={loading || Boolean(configError)}
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Пароль"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={mode === "register" ? 8 : undefined}
            className="w-full rounded-xl px-3 py-2 bg-white/10 outline-none"
            disabled={loading || Boolean(configError)}
          />
          {info && <p className="text-sm text-emerald-400">{info}</p>}
          {error && <p className="text-sm text-rose-300">{error}</p>}
          {showResend && (
            <button
              type="button"
              className="text-sm text-blue-300 hover:text-blue-200 underline-offset-2 hover:underline"
              disabled={resendLoading || !email || Boolean(configError)}
              onClick={() => void onResendConfirmation()}
            >
              {resendLoading ? "Отправка…" : "Отправить снова"}
            </button>
          )}
          <button
            type="submit"
            className="w-full accent-bg text-white rounded-xl py-2 disabled:opacity-60"
            disabled={loading || Boolean(configError)}
          >
            {loading ? "Подождите…" : mode === "login" ? "Войти" : "Создать аккаунт"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
