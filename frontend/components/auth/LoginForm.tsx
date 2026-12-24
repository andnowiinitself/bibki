"use client";

// Форма входа: email + пароль. После успеха AuthContext сам переключит экран.

import { useState, type FormEvent } from "react";
import { LogIn } from "lucide-react";

import { useAuth } from "@/context/AuthContext";

const inputClass =
  "w-full rounded-md border border-gray-200 px-3 py-2 text-sm text-black placeholder:text-gray-400 focus:border-gray-400 focus:outline-none";

/** Компонент формы логина для всех трёх ролей. */
export default function LoginForm() {
  const { login } = useAuth();
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  /** Отправка формы логина. */
  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      // редирект не нужен: page.tsx рендерит дашборд при появлении user
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось войти");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label htmlFor="login-email" className="mb-1 block text-sm text-gray-600">
          Email
        </label>
        <input
          id="login-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@mipt.ru"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="login-password" className="mb-1 block text-sm text-gray-600">
          Пароль
        </label>
        <input
          id="login-password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className={inputClass}
        />
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
      >
        <LogIn size={16} />
        {submitting ? "Входим…" : "Войти"}
      </button>

      <p className="text-xs leading-relaxed text-gray-400">
        Демо-доступы: admin@mipt.ru / admin123 · investor@mipt.ru / investor123
      </p>
    </form>
  );
}
