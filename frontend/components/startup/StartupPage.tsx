"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Pencil, Zap, Users, Banknote, CalendarDays, Mail, Check, X } from "lucide-react";
import * as api from "@/lib/api";
import { formatDate, formatMoney, STATUS_LABELS, EVENT_LABELS } from "@/lib/freshness";
import type { Startup, StartupMetrics, StatusLogEntry, StatusUpdateEvent, UserRole } from "@/types";
import StatusBadge from "@/components/ui/StatusBadge";
import Modal from "@/components/ui/Modal";
import Toast, { type ToastKind } from "@/components/ui/Toast";
import ProfileForm from "./ProfileForm";
import { Analytics, Mascot, remaining, useClock } from "./Engagement";

const button = "inline-flex items-center justify-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50";
const primary = "inline-flex items-center justify-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50";
export default function StartupPage({ id, role }: { id: string; role: UserRole }) {
  const [startup, setStartup] = useState<Startup | null>(null);
  const [metrics, setMetrics] = useState<StartupMetrics | null>(null);
  const [logs, setLogs] = useState<StatusLogEntry[]>([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [event, setEvent] = useState<StatusUpdateEvent>("launch");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; kind: ToastKind } | null>(null);
  const editable = role !== "investor";
  const now = useClock();
  const load = useCallback(async () => {
    const s = await api.getStartup(id);
    const [history, stats] = await Promise.all([api.getStatusLogs(id), editable ? api.getMetrics(id) : Promise.resolve(null)]);
    setStartup(s); setLogs(history); setMetrics(stats); setError("");
  }, [id, editable]);
  useEffect(() => { void load().catch(e => setError(e.message)); }, [load]);
  async function act(work: () => Promise<unknown>, message: string, then?: () => void) {
    setBusy(true);
    try {
      await work(); then?.(); setToast({ message, kind: "success" }); await load();
    } catch (e) {
      setToast({ message: e instanceof Error ? e.message : "Не удалось выполнить действие", kind: "error" });
    } finally { setBusy(false); }
  }
  function submitStatus(e: FormEvent) {
    e.preventDefault();
    void act(() => api.updateStartupStatus(id,event,comment), "Статус обновлён. Позиция в ленте пересчитана.", () => { setStatusOpen(false); setComment(""); });
  }
  if (error) return <div className="space-y-3"><Link href="/" className="text-sm underline">На главную</Link><p className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">{error}</p></div>;
  if (!startup) return <p className="py-12 text-center text-gray-500">Загрузка страницы стартапа…</p>;
  const s = startup;
  const wait = metrics ? remaining(metrics.next_status_at, now) : "";
  return <div className="space-y-5">
    {toast && <Toast {...toast} onClose={() => setToast(null)}/>}
    {role !== "startup" && <Link href="/" className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-black"><ArrowLeft size={16}/> {role === "admin" ? "Панель ОСП" : "Лента стартапов"}</Link>}
    {editable && !s.is_approved && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">На модерации · Пока стартап не виден инвесторам.</p>}
    <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><div className="flex flex-wrap items-center gap-2"><StatusBadge lastUpdated={s.last_updated}/><span className="text-xs text-gray-500">{STATUS_LABELS[s.status]}</span></div><h1 className="mt-3 text-3xl font-semibold tracking-tight">{s.name}</h1><p className="mt-1 text-sm text-gray-500">{s.industry || "Тематика не указана"}</p></div>
        {editable && <div className="flex flex-wrap gap-2"><button className={button} onClick={() => setEditing(!editing)}><Pencil size={15}/> {editing ? "Закрыть редактор" : "Редактировать"}</button><button className={primary} disabled={!!wait || busy || !metrics} onClick={() => setStatusOpen(true)}><Zap size={15}/> {wait ? "Статус через " + wait : "Обновить статус"}</button></div>}
      </div>
      {role === "admin" && <div className="mt-4 flex flex-wrap items-center gap-2"><span className="text-sm text-gray-600">{s.is_approved ? "Одобрен" : "На модерации"}</span>{s.is_approved ? <button disabled={busy} className={button} onClick={() => void act(() => api.rejectStartup(id),"Стартап скрыт из ленты")}><X size={15}/> Скрыть</button> : <button disabled={busy} className={button} onClick={() => void act(() => api.approveStartup(id),"Стартап одобрен")}><Check size={15}/> Одобрить</button>}</div>}
      {editing ? <div className="mt-6 border-t pt-5"><ProfileForm startup={s} admin={role === "admin"} saving={busy} onCancel={() => setEditing(false)} onSave={changes => void act(() => api.updateStartup(id,changes),"Профиль сохранён",() => setEditing(false))}/></div> :
        <>
          <p className="mt-5 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-700">{s.description || "Описание не заполнено."}</p>
          <dl className="mt-6 grid grid-cols-2 gap-4 border-t pt-5 sm:grid-cols-3">
            <div><dt className="flex items-center gap-1 text-xs text-gray-500"><Banknote size={14}/> Запрос инвестиций</dt><dd className="mt-1 font-semibold">{formatMoney(s.funding_ask)}</dd></div>
            <div><dt className="flex items-center gap-1 text-xs text-gray-500"><Users size={14}/> Команда</dt><dd className="mt-1 font-semibold">{s.team_size} чел.</dd></div>
            <div><dt className="flex items-center gap-1 text-xs text-gray-500"><CalendarDays size={14}/> Обновлён</dt><dd className="mt-1 font-semibold">{formatDate(s.last_updated)}</dd></div>
          </dl>
        </>}
    </section>
    <div className={editable ? "grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]" : "grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]"}>
      <div className="space-y-5 min-w-0">
        <section className="rounded-xl border border-gray-200 p-5"><h2 className="font-semibold">Достижения</h2><p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-600">{s.traction || "Пока не указаны."}</p></section>
        <section className="rounded-xl border border-gray-200 p-5"><h2 className="font-semibold">Команда · {s.team_size} чел.</h2>
          {s.team_members.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{s.team_members.map(m => <article key={m.id} className="min-w-0 rounded-lg border p-4"><h3 className="break-words font-medium">{m.name}</h3><p className="mt-1 break-words text-xs text-gray-500">{m.role}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm">{m.description}</p>{m.contacts && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-blue-700">{m.contacts}</p>}</article>)}</div> : <p className="mt-2 text-sm text-gray-500">Информация об участниках пока не заполнена.</p>}
        </section>
        {metrics && <Analytics metrics={metrics}/>}
        <section className="rounded-xl border border-gray-200 p-5"><h2 className="font-semibold">История обновлений</h2>{logs.length ? <ul className="mt-3 divide-y">{logs.map(l => <li className="py-3" key={l.id}><div className="flex items-center justify-between gap-2"><p className="text-sm font-medium">{EVENT_LABELS[l.event_type]}</p><time className="shrink-0 text-xs text-gray-500">{formatDate(l.created_at)}</time></div>{l.comment && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-600">{l.comment}</p>}</li>)}</ul> : <p className="mt-2 text-sm text-gray-500">Событий пока не было.</p>}</section>
      </div>
      <aside className="space-y-5">
        <section className="rounded-xl border border-gray-200 p-5"><h2 className="flex items-center gap-2 font-semibold"><Mail size={17}/> Контакты</h2><p className="mt-3 whitespace-pre-wrap break-words text-sm text-gray-700">{s.contacts || "Контакты пока не указаны."}</p>{s.owner_email && role === "admin" && <p className="mt-3 break-words text-xs text-gray-500">Аккаунт: {s.owner_email}</p>}</section>
        {role === "startup" && metrics && <Mascot metrics={metrics} busy={busy} onPet={() => void act(() => api.petMascot(id),"Кот снова на продуктиве! Бонус учтён.")}/>}
        {editable && metrics && <p className="text-xs leading-relaxed text-gray-500">Статус можно обновлять раз в {metrics.status_cooldown_days} дн. Изменения команды фиксируются автоматически. Профиль можно редактировать в любое время.</p>}
      </aside>
    </div>
    <Modal open={statusOpen} title="Обновить статус стартапа" onClose={() => setStatusOpen(false)}>
      <form onSubmit={submitStatus} className="space-y-4"><label className="block text-sm">Тип события<select value={event} onChange={e => setEvent(e.target.value as StatusUpdateEvent)} className="mt-1 w-full rounded-md border p-2">{Object.entries(EVENT_LABELS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="block text-sm">Комментарий<textarea rows={3} value={comment} onChange={e => setComment(e.target.value)} className="mt-1 w-full rounded-md border p-2"/></label>
      <button className={primary} disabled={busy || !!wait}>Сохранить обновление</button></form>
    </Modal>
  </div>;
}
