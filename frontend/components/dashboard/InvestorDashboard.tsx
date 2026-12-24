"use client";

// Лента инвестора: сетка одобренных стартапов, сортировка по свежести, модалка.

import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Banknote, Users2, TrendingUp, CalendarDays } from "lucide-react";

import * as api from "@/lib/api";
import { formatDate, formatMoney, STATUS_LABELS, EVENT_LABELS } from "@/lib/freshness";
import StatusBadge from "@/components/ui/StatusBadge";
import Modal from "@/components/ui/Modal";
import type { Startup, StatusLogEntry } from "@/types";

/** Дашборд инвестора — отфильтрованный deal flow только одобренных стартапов. */
export default function InvestorDashboard() {
  const [startups, setStartups] = useState<Startup[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selected, setSelected] = useState<Startup | null>(null);
  const [logs, setLogs] = useState<StatusLogEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  /** Загружает ленту одобренных стартапов (бэкенд уже фильтрует и сортирует). */
  const refresh = useCallback(async (): Promise<void> => {
    try {
      const data = await api.getStartups();
      // На всякий случай дублируем фильтр на клиенте
      setStartups(data.filter((s) => s.is_approved));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось загрузить ленту");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /** Открывает карточку стартапа и подгружает журнал событий. */
  async function openDetails(startup: Startup): Promise<void> {
    setSelected(startup);
    try {
      setLogs(await api.getStatusLogs(startup.id));
    } catch {
      setLogs([]);
    }
  }

  if (loading) {
    return <p className="py-12 text-center text-sm text-gray-400">Загрузка ленты…</p>;
  }

  if (error) {
    return (
      <p className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-red-500">
        {error}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-black">Лента стартапов МФТИ</h1>
        <p className="mt-1 text-sm text-gray-500">
          Проверенные ОСП проекты. Сначала — с актуальными данными.
        </p>
      </div>

      {startups.length === 0 ? (
        <p className="rounded-lg border border-gray-200 bg-white p-10 text-center text-sm text-gray-400">
          Пока нет одобренных стартапов. Загляните позже.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {startups.map((s) => (
            <article
              key={s.id}
              className="flex flex-col rounded-lg border border-gray-200 bg-white p-5 transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold text-black">{s.name}</h2>
                <StatusBadge lastUpdated={s.last_updated} />
              </div>
              <p className="mt-0.5 text-xs uppercase tracking-wide text-gray-400">
                {s.industry || "Без индустрии"}
              </p>
              <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-gray-600">
                {s.description || "Описание не заполнено"}
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3">
                <span className="inline-flex items-center gap-1 text-sm font-medium text-black">
                  <Banknote size={14} className="text-gray-400" />
                  {formatMoney(s.funding_ask)}
                </span>
                <button
                  type="button"
                  onClick={() => void openDetails(s)}
                  className="inline-flex items-center gap-1 text-sm text-gray-600 underline-offset-2 hover:text-black hover:underline"
                >
                  Подробнее <ArrowRight size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Модальное окно «Подробнее» */}
      <Modal
        open={selected !== null}
        title={selected?.name ?? ""}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge lastUpdated={selected.last_updated} />
              <span className="rounded-full border border-gray-200 px-2.5 py-0.5 text-xs text-gray-600">
                {STATUS_LABELS[selected.status] ?? selected.status}
              </span>
            </div>

            <p className="leading-relaxed text-gray-700">
              {selected.description || "Описание не заполнено."}
            </p>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border border-gray-200 p-4">
              <div>
                <dt className="flex items-center gap-1 text-xs text-gray-400">
                  <TrendingUp size={12} /> Индустрия
                </dt>
                <dd className="mt-0.5 font-medium text-black">
                  {selected.industry || "—"}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-gray-400">
                  <Banknote size={12} /> Запрос инвестиций
                </dt>
                <dd className="mt-0.5 font-medium text-black">
                  {formatMoney(selected.funding_ask)}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-gray-400">
                  <Users2 size={12} /> Команда
                </dt>
                <dd className="mt-0.5 font-medium text-black">{selected.team_size} чел.</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-gray-400">
                  <CalendarDays size={12} /> Обновлено
                </dt>
                <dd className="mt-0.5 font-medium text-black">
                  {formatDate(selected.last_updated)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-gray-400">Тяга / достижения</dt>
                <dd className="mt-0.5 text-gray-700">{selected.traction || "—"}</dd>
              </div>
            </dl>

            <div>
              <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                История обновлений
              </h3>
              {logs.length === 0 ? (
                <p className="text-gray-400">Событий пока не было.</p>
              ) : (
                <ul className="space-y-2">
                  {logs.map((log) => (
                    <li
                      key={log.id}
                      className="rounded-md border border-gray-200 px-3 py-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-black">
                          {EVENT_LABELS[log.event_type] ?? log.event_type}
                        </span>
                        <span className="text-xs text-gray-400">
                          {formatDate(log.created_at)}
                        </span>
                      </div>
                      {log.comment && (
                        <p className="mt-1 text-gray-600">{log.comment}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
