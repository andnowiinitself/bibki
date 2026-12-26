"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Banknote } from "lucide-react";
import * as api from "@/lib/api";
import { formatMoney } from "@/lib/freshness";
import StatusBadge from "@/components/ui/StatusBadge";
import type { Startup } from "@/types";

function Card({ startup: s }: { startup: Startup }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.5)) {
        observer.disconnect();
        void api.recordImpression(s.id).catch(() => {});
      }
    }, { threshold: 0.5 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [s.id]);
  return <article ref={ref} className="flex flex-col rounded-lg border border-gray-200 bg-white p-5 transition-shadow hover:shadow-md">
    <div className="flex items-start justify-between gap-2">
      <Link href={`/startups/${s.id}`} className="font-semibold hover:underline">{s.name}</Link>
      <StatusBadge lastUpdated={s.last_updated} />
    </div>
    <p className="mt-1 text-xs text-gray-500">{s.industry || "Без тематики"}</p>
    <p className="mt-3 line-clamp-2 flex-1 text-sm text-gray-600">{s.description || "Описание не заполнено"}</p>
    <div className="mt-4 flex items-center justify-between border-t pt-3">
      <span className="inline-flex items-center gap-1 text-sm font-medium"><Banknote size={14}/>{formatMoney(s.funding_ask)}</span>
      <Link href={`/startups/${s.id}`} className="inline-flex items-center gap-1 text-sm hover:underline">Подробнее <ArrowRight size={14}/></Link>
    </div>
  </article>;
}
export default function InvestorDashboard() {
  const [data, setData] = useState<Startup[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api.getStartups().then(list => active && setData(list)).catch(e => active && setError(e.message));
    return () => { active = false; };
  }, []);
  if (error) return <p className="text-red-600">{error}</p>;
  if (!data) return <p className="text-gray-500">Загрузка ленты…</p>;
  return <div className="space-y-6">
    <div><h1 className="text-lg font-semibold">Лента стартапов МФТИ</h1><p className="mt-1 text-sm text-gray-500">Проверенные ОСП проекты. Сначала — с актуальными данными.</p></div>
    {data.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.map(s => <Card key={s.id} startup={s}/>)}</div> : <p className="rounded-lg border p-8 text-gray-500">Пока нет одобренных стартапов.</p>}
  </div>;
}
