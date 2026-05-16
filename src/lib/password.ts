const MIN_LENGTH = 8;

export function validatePasswordForRegister(password: string): string | null {
  if (password.length < MIN_LENGTH) {
    return `Пароль должен быть не короче ${MIN_LENGTH} символов.`;
  }
  if (!/[a-zA-Zа-яА-ЯёЁ]/.test(password)) {
    return "Пароль должен содержать хотя бы одну букву.";
  }
  if (!/\d/.test(password)) {
    return "Пароль должен содержать хотя бы одну цифру.";
  }
  return null;
}

export function validatePasswordForLogin(password: string): string | null {
  if (!password) return "Введите пароль.";
  return null;
}
