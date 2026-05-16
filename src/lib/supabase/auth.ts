import type { User } from "@supabase/supabase-js";

export function mapAuthUser(user: User) {
  const meta = user.user_metadata as { name?: string } | undefined;
  const name =
    typeof meta?.name === "string" && meta.name.trim().length > 0
      ? meta.name.trim()
      : user.email?.split("@")[0] ?? "Пользователь";

  return { id: user.id, name, email: user.email ?? "" };
}

export function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid path")) {
    return "Неверный URL Supabase в .env.local.";
  }
  if (lower.includes("invalid login credentials")) {
    return "Неверный email или пароль.";
  }
  if (lower.includes("user already registered")) {
    return "Пользователь с таким email уже зарегистрирован.";
  }
  if (lower.includes("duplicate key") && lower.includes("display_name")) {
    return "Пользователь с таким именем уже существует.";
  }
  if (lower.includes("profiles_display_name_lower_idx")) {
    return "Пользователь с таким именем уже существует.";
  }
  if (lower.includes("email not confirmed")) {
    return "Подтвердите email.";
  }
  if (lower.includes("weak") || lower.includes("pwned")) {
    return "Пароль слишком простой. Минимум 8 символов, буквы и цифры.";
  }
  if (lower.includes("password")) {
    return "Пароль не подходит. Минимум 8 символов, буквы и цифры.";
  }
  return message;
}
