"use client";

// Панель админа ОСП: счётчики, модерация заявок, таблица всех стартапов.

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Check, X, Inbox, Users, ShieldCheck, Activity, RefreshCw } from "lucide-react";

import * as api from "@/lib/api";
import { formatDate, STATUS_LABELS } from "@/lib/freshness";
import StatusBadge from "@/components/ui/StatusBadge";
import Toast, { type ToastKind } from "@/components/ui/Toast";
import type { Startup } from "@/types";

type Tab = "pending" | "all";

interface ToastState {
  message: string;
  kind: ToastKind;
}

/** Дашборд сотрудника ОСП МФТИ. */
export default function AdminDashboard() {
  const [startups, setStartups] = useState<Startup[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [tab, setTab] = useState<Tab>("pending");
  const [toast, setToast] = useState<ToastState | null>(null);

  /** Загружает список всех стартапов с бэкенда. */
  const refresh = useCallback(async (): Promise<void> => {
    try {
      const data = await api.getStartups();
      setStartups(data);
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Не удалось загрузить данные",
        kind: "error",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /** Одобрение заявки стартапа. */
  async function handleApprove(id: string): Promise<void> {
    try {
      await api.approveStartup(id);
      setToast({ message: "Стартап одобрен и виден инвесторам", kind: "success" });
      await refresh();
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Ошибка одобрения",
        kind: "error",
      });
    }
  }

  /** Отклонение заявки стартапа. */
  async function handleReject(id: string): Promise<void> {
    try {
      await api.rejectStartup(id);
      setToast({ message: "Заявка отклонена", kind: "success" });
      await refresh();
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Ошибка отклонения",
        kind: "error",
      });
    }
  }

  const pending = startups.filter((s) => !s.is_approved);
  const approvedCount = startups.filter((s) => s.is_approved).length;
  const activeCount = startups.filter((s) => s.status === "active").length;

  const counters = [
    { label: "Всего стартапов", value: startups.length, Icon: Users },
    { label: "Одобренных", value: approvedCount, Icon: ShieldCheck },
    { label: "Ожидают одобрения", value: pending.length, Icon: Inbox },
    { label: "Активных", value: activeCount, Icon: Activity },
  ];

  if (loading) {
    return <p className="py-12 text-center text-sm text-gray-400">Загрузка данных…</p>;
  }

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast.message} kind={toast.kind} onClose={() => setToast(null)} />}

      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-black">Панель ОСП МФТИ</h1>
        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
        >
          <RefreshCw size={14} /> Обновить
        </button>
      </div>

      {/* Счётчики */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {counters.map(({ label, value, Icon }) => (
          <div key={label} className="rounded-lg border border-gray-200 bg-white p-4">
            <div className="flex items-center gap-2 text-gray-500">
              <Icon size={15} />
              <span className="text-xs">{label}</span>
            </div>
            <p className="mt-1 text-2xl font-semibold text-black">{value}</p>
          </div>
        ))}
      </div>

      {/* Вкладки */}
      <div className="flex gap-1 border-b border-gray-200">
        {(
          [
            { key: "pending", label: `Ожидают одобрения (${pending.length})` },
            { key: "all", label: `Все стартапы (${startups.length})` },
          ] as { key: Tab; label: string }[]
        ).map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${
              tab === key
                ? "border-black font-medium text-black"
                : "border-transparent text-gray-500 hover:text-black"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "pending" ? (
        pending.length === 0 ? (
          <p className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-gray-400">
            Нет заявок, ожидающих одобрения 🎉
          </p>
        ) : (
          <div className="space-y-3">
            {pending.map((s) => (
              <div
                key={s.id}
                className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/startups/${s.id}`} className="font-medium text-black underline-offset-2 hover:underline">{s.name} →</Link>
                    <StatusBadge lastUpdated={s.last_updated} />
                  </div>
                  <p className="mt-0.5 text-sm text-gray-500">
                    {s.industry || "Индустрия не указана"} · {s.owner_email ?? "—"}
                  </p>
                  {s.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-gray-600">{s.description}</p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => void handleApprove(s.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-green-200 bg-green-50 px-3 py-1.5 text-sm font-medium text-green-700 hover:bg-green-100"
                  >
                    <Check size={15} /> Одобрить
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReject(s.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
                  >
                    <X size={15} /> Отклонить
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3 font-medium">Название</th>
                <th className="px-4 py-3 font-medium">Индустрия</th>
                <th className="px-4 py-3 font-medium">Статус</th>
                <th className="px-4 py-3 font-medium">Модерация</th>
                <th className="px-4 py-3 font-medium">Свежесть</th>
                <th className="px-4 py-3 font-medium">Обновлён</th>
              </tr>
            </thead>
            <tbody>
              {startups.map((s) => (
                <tr key={s.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-4 py-3 font-medium text-black"><Link href={`/startups/${s.id}`} className="hover:underline">{s.name} →</Link></td>
                  <td className="px-4 py-3 text-gray-600">{s.industry || "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{STATUS_LABELS[s.status] ?? s.status}</td>
                  <td className="px-4 py-3">
                    {s.is_approved ? (
                      <span className="text-green-700">Одобрен</span>
                    ) : (
                      <span className="text-gray-400">На модерации</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge lastUpdated={s.last_updated} />
                  </td>
                  <td className="px-4 py-3 text-gray-600">{formatDate(s.last_updated)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
