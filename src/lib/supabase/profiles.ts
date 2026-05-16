import { createClient } from "@/lib/supabase/client";

export async function isDisplayNameAvailable(name: string): Promise<boolean> {
  const trimmed = name.trim();
  if (trimmed.length < 2) return false;

  const supabase = createClient();
  const { data, error } = await supabase.rpc("is_display_name_available", { name: trimmed });

  if (error) {
    if (error.message.includes("is_display_name_available")) {
      throw new Error("Проверка имени недоступна. Запустите migration_profiles.sql.");
    }
    throw error;
  }

  return data === true;
}
