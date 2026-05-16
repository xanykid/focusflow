"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { validatePasswordForRegister } from "@/lib/password";
import { mapAuthError } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getSession().then(({ data }: any) => {
      setReady(Boolean(data.session));
    });
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const validationError = validatePasswordForRegister(password);
    if (validationError) {
      setError(validationError);
      return;
    }
    if (password !== confirm) {
      setError("Пароли не совпадают.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (updateError) {
      setError(mapAuthError(updateError.message));
      return;
    }

    router.replace("/?auth=password-updated");
  };

  if (!ready) {
    return (
      <div className="min-h-screen grid place-items-center p-4">
        <div className="glass rounded-3xl px-8 py-6 text-center max-w-md">
          <p className="text-lg font-medium">Смена пароля</p>
          <p className="text-sm text-muted mt-2">Откройте ссылку из письма.</p>
          <button
            type="button"
            className="mt-4 accent-bg text-white rounded-xl px-4 py-2"
            onClick={() => router.replace("/")}
          >
            На главную
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid place-items-center p-4">
      <div className="glass w-full max-w-md rounded-3xl p-6 md:p-8">
        <h1 className="text-2xl font-semibold mb-2">Новый пароль</h1>
        <form onSubmit={(e) => void submit(e)} className="space-y-3">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Новый пароль"
            autoComplete="new-password"
            minLength={8}
            className="ui-input w-full rounded-xl px-3 py-2 outline-none"
            disabled={loading}
          />
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Повторите пароль"
            autoComplete="new-password"
            className="ui-input w-full rounded-xl px-3 py-2 outline-none"
            disabled={loading}
          />
          {error && <p className="text-sm text-rose-300">{error}</p>}
          <button
            type="submit"
            className="w-full accent-bg text-white rounded-xl py-2 disabled:opacity-60"
            disabled={loading}
          >
            {loading ? "Сохранение…" : "Сохранить пароль"}
          </button>
        </form>
      </div>
    </div>
  );
}
