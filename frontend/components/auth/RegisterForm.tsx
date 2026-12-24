"use client";

// Форма саморегистрации стартапа. После успеха — сообщение о модерации.

import { useState, type FormEvent } from "react";
import { UserPlus, ShieldCheck } from "lucide-react";

import { useAuth } from "@/context/AuthContext";

const inputClass =
  "w-full rounded-md border border-gray-200 px-3 py-2 text-sm text-black placeholder:text-gray-400 focus:border-gray-400 focus:outline-none";

/** Компонент регистрации: email, пароль, название, описание, индустрия. */
export default function RegisterForm() {
  const { register } = useAuth();
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [startupName, setStartupName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [industry, setIndustry] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);

  /** Отправка формы регистрации стартапа. */
  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register({
        email,
        password,
        startup_name: startupName,
        description,
        industry,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось зарегистрироваться");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-6 text-center">
        <ShieldCheck size={28} className="text-green-600" />
        <p className="text-sm font-medium text-green-700">
          Заявка отправлена на модерацию
        </p>
        <p className="text-xs leading-relaxed text-green-600">
          Администратор ОСП МФТИ проверит ваш стартап. После одобрения он появится
          в ленте инвесторов. Войдите в аккаунт, чтобы отслеживать статус заявки.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="mt-1 text-xs text-green-700 underline hover:text-green-800"
        >
          Зарегистрировать ещё один стартап
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label htmlFor="reg-email" className="mb-1 block text-sm text-gray-600">
          Email
        </label>
        <input
          id="reg-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="founder@startup.ru"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="reg-password" className="mb-1 block text-sm text-gray-600">
          Пароль (мин. 6 символов)
        </label>
        <input
          id="reg-password"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="reg-name" className="mb-1 block text-sm text-gray-600">
          Название стартапа
        </label>
        <input
          id="reg-name"
          type="text"
          required
          minLength={2}
          value={startupName}
          onChange={(e) => setStartupName(e.target.value)}
          placeholder="Например, NeuroDesk"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="reg-industry" className="mb-1 block text-sm text-gray-600">
          Индустрия
        </label>
        <input
          id="reg-industry"
          type="text"
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
          placeholder="EdTech, MedTech, DeepTech…"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="reg-desc" className="mb-1 block text-sm text-gray-600">
          Краткое описание
        </label>
        <textarea
          id="reg-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Что делает ваш стартап и какую проблему решает?"
          className={inputClass}
        />
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
      >
        <UserPlus size={16} />
        {submitting ? "Отправляем…" : "Отправить заявку"}
      </button>
    </form>
  );
}
