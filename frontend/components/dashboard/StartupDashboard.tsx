"use client";

// Панель стартапа: статус модерации, профиль, действие «Обновить статус» + toast.

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Banknote,
  CalendarDays,
  RefreshCw,
  Timer,
  TrendingUp,
  Users2,
  Zap,
} from "lucide-react";

import * as api from "@/lib/api";
import { formatDate, formatMoney, STATUS_LABELS, EVENT_LABELS } from "@/lib/freshness";
import StatusBadge from "@/components/ui/StatusBadge";
import Modal from "@/components/ui/Modal";
import Toast, { type ToastKind } from "@/components/ui/Toast";
import type { Startup, StatusUpdateEvent } from "@/types";

const inputClass =
  "w-full rounded-md border border-gray-200 px-3 py-2 text-sm text-black placeholder:text-gray-400 focus:border-gray-400 focus:outline-none";

/** Дашборд основателя стартапа. */
export default function StartupDashboard() {
  const [startup, setStartup] = useState<Startup | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [eventType, setEventType] = useState<StatusUpdateEvent>("launch");
  const [comment, setComment] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; kind: ToastKind } | null>(null);

  /** Загружает стартап текущего пользователя. */
  const refresh = useCallback(async (): Promise<void> => {
    try {
      const list = await api.getStartups();
      setStartup(list[0] ?? null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось загрузить профиль");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /** Сохраняет статус-событие: обновляет last_updated → рост в ленте инвесторов. */
  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (!startup) return;
    setSaving(true);
    try {
      await api.updateStartupStatus(startup.id, eventType, comment.trim() || undefined);
      setModalOpen(false);
      setComment("");
      setToast({
        message: "Статус обновлен. Ваша позиция в ленте инвесторов повышена.",
        kind: "success",
      });
      await refresh();
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Не удалось обновить статус",
        kind: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="py-12 text-center text-sm text-gray-400">Загрузка профиля…</p>;
  }

  if (error) {
    return (
      <p className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-red-500">
        {error}
      </p>
    );
  }

  if (!startup) {
    return (
      <p className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
        Стартап не найден. Пожалуйста, зарегистрируйтесь заново.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast.message} kind={toast.kind} onClose={() => setToast(null)} />}

      <h1 className="text-lg font-semibold text-black">Мой стартап</h1>

      {/* Баннер модерации */}
      {!startup.is_approved && (
        <div className="flex items-start gap-3 rounded-lg border border-yellow-200 bg-yellow-50 p-4">
          <Timer size={18} className="mt-0.5 shrink-0 text-yellow-600" />
          <div>
            <p className="text-sm font-medium text-yellow-700">
              Ваша заявка на модерации. Ожидайте одобрения администратора ОСП.
            </p>
            <p className="mt-1 text-xs text-yellow-600">
              Пока заявка не одобрена, ваш стартап не виден инвесторам.
            </p>
          </div>
        </div>
      )}

      {/* Карточка профиля */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-black">{startup.name}</h2>
            <p className="mt-0.5 text-sm text-gray-500">{startup.industry || "Индустрия не указана"}</p>
          </div>
          <StatusBadge lastUpdated={startup.last_updated} />
        </div>

        <p className="mt-4 text-sm leading-relaxed text-gray-700">
          {startup.description || "Описание не заполнено."}
        </p>

        <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-gray-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="flex items-center gap-1 text-xs text-gray-400">
              <Banknote size={12} /> Запрос инвестиций
            </dt>
            <dd className="mt-1 font-medium text-black">{formatMoney(startup.funding_ask)}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-xs text-gray-400">
              <Users2 size={12} /> Команда
            </dt>
            <dd className="mt-1 font-medium text-black">{startup.team_size} чел.</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-xs text-gray-400">
              <TrendingUp size={12} /> Текущий статус
            </dt>
            <dd className="mt-1 font-medium text-black">
              {STATUS_LABELS[startup.status] ?? startup.status}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-xs text-gray-400">
              <CalendarDays size={12} /> Последнее обновление
            </dt>
            <dd className="mt-1 font-medium text-black">{formatDate(startup.last_updated)}</dd>
          </div>
        </dl>

        {startup.traction && (
          <div className="mt-4 rounded-md bg-gray-50 p-3 text-sm text-gray-700">
            <span className="text-xs uppercase tracking-wide text-gray-400">Тяга: </span>
            {startup.traction}
          </div>
        )}
      </div>

      {/* Ключевое действие */}
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-black px-6 py-3.5 text-base font-medium text-white hover:bg-gray-800 sm:w-auto sm:px-10"
      >
        <Zap size={18} />
        Обновить статус
      </button>
      <p className="-mt-4 text-xs text-gray-400">
        Одно действие поднимает вас в ленте инвесторов и подтверждает актуальность данных для ОСП.
      </p>

      {/* Модалка обновления статуса */}
      <Modal open={modalOpen} title="Обновить статус стартапа" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="event-type" className="mb-1 block text-sm text-gray-600">
              Тип события
            </label>
            <select
              id="event-type"
              value={eventType}
              onChange={(e) => setEventType(e.target.value as StatusUpdateEvent)}
              className={inputClass}
            >
              {(Object.keys(EVENT_LABELS) as StatusUpdateEvent[]).map((key) => (
                <option key={key} value={key}>
                  {EVENT_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="event-comment" className="mb-1 block text-sm text-gray-600">
              Комментарий (необязательно)
            </label>
            <textarea
              id="event-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Например: привлекли первых 100 пользователей, закрыли пилот с вузом…"
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            <RefreshCw size={15} className={saving ? "animate-spin" : ""} />
            {saving ? "Сохраняем…" : "Сохранить обновление"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
