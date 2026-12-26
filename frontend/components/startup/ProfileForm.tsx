"use client";
import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Startup, TeamMember, StartupStatus } from "@/types";
import { STATUS_LABELS } from "@/lib/freshness";

const input = "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none";
export default function ProfileForm({ startup, admin, saving, onSave, onCancel }: {
  startup: Startup; admin: boolean; saving: boolean; onSave: (changes: Partial<Startup>) => void; onCancel: () => void;
}) {
  const [draft, setDraft] = useState(startup);
  const change = <K extends keyof Startup>(key: K, value: Startup[K]) => setDraft(d => ({ ...d, [key]: value }));
  const member = (index: number, key: keyof TeamMember, value: string) => setDraft(d => ({
    ...d, team_members: d.team_members.map((m, i) => i === index ? { ...m, [key]: value } : m),
  }));
  function add() {
    setDraft(d => ({ ...d, team_size: Math.max(d.team_size, d.team_members.length + 1),
      team_members: [...d.team_members, { id: crypto.randomUUID(), name: "", role: "", contacts: "", description: "" }] }));
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const { name, description, industry, team_size, funding_ask, traction, contacts, team_members, status } = draft;
    onSave({ name, description, industry, team_size, funding_ask, traction, contacts, team_members, ...(admin ? { status } : {}) });
  }
  return <form onSubmit={submit} className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="space-y-1 text-sm">Название<input required minLength={2} maxLength={255} className={input} value={draft.name} onChange={e => change("name", e.target.value)}/></label>
      <label className="space-y-1 text-sm">Тематика<input className={input} maxLength={120} value={draft.industry} onChange={e => change("industry", e.target.value)}/></label>
      <label className="space-y-1 text-sm sm:col-span-2">Описание<textarea className={input} rows={4} value={draft.description} onChange={e => change("description", e.target.value)}/></label>
      <label className="space-y-1 text-sm">Запрос инвестиций, ₽<input required type="number" min={0} className={input} value={draft.funding_ask} onChange={e => change("funding_ask", Number(e.target.value))}/></label>
      <label className="space-y-1 text-sm">Общая численность команды<input required type="number" min={Math.max(1, draft.team_members.length)} className={input} value={draft.team_size} onChange={e => change("team_size", Number(e.target.value))}/></label>
      <label className="space-y-1 text-sm sm:col-span-2">Достижения<textarea className={input} rows={3} value={draft.traction} onChange={e => change("traction", e.target.value)}/></label>
      <label className="space-y-1 text-sm sm:col-span-2">Контакты для инвесторов<textarea className={input} maxLength={4000} rows={2} placeholder="Email, Telegram, сайт" value={draft.contacts} onChange={e => change("contacts", e.target.value)}/></label>
      {admin && <label className="space-y-1 text-sm">Статус<select className={input} value={draft.status} onChange={e => change("status", e.target.value as StartupStatus)}>{Object.entries(STATUS_LABELS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>}
    </div>
    <div className="border-t pt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Участники команды</h3><button type="button" onClick={add} className="inline-flex items-center gap-1 rounded-md border px-3 py-2 text-sm"><Plus size={15}/> Добавить участника</button></div>
      <p className="mb-3 text-xs text-gray-500">Изменения состава, численности и ролей попадут в историю. Контакты и описания — нет.</p>
      <div className="space-y-3">{draft.team_members.map((m,i) => <div key={m.id} className="grid gap-3 rounded-lg border bg-gray-50 p-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">Имя<input required maxLength={255} className={input} value={m.name} onChange={e => member(i,"name",e.target.value)}/></label>
        <label className="space-y-1 text-sm">Роль<input required maxLength={120} className={input} value={m.role} onChange={e => member(i,"role",e.target.value)}/></label>
        <label className="space-y-1 text-sm">Контакты<input maxLength={2000} className={input} value={m.contacts} onChange={e => member(i,"contacts",e.target.value)}/></label>
        <label className="space-y-1 text-sm sm:col-span-2">Описание<textarea maxLength={4000} className={input} value={m.description} onChange={e => member(i,"description",e.target.value)}/></label>
        <button type="button" className="inline-flex items-center gap-1 justify-self-start text-sm text-red-700" onClick={() => setDraft(d => ({ ...d, team_size: Math.max(1, d.team_size - 1), team_members: d.team_members.filter(x => x.id !== m.id) }))}><Trash2 size={14}/> Удалить</button>
      </div>)}</div>
    </div>
    <div className="flex gap-2"><button disabled={saving} className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50">{saving ? "Сохранение…" : "Сохранить"}</button><button type="button" onClick={onCancel} className="rounded-md border px-4 py-2 text-sm">Отмена</button></div>
  </form>;
}
