"use client";
import { useEffect, useState } from "react";
import type { StartupMetrics } from "@/types";
import { MASCOT } from "@/lib/mascot";

export function useClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(timer); }, []);
  return now;
}
export function remaining(iso: string | null, now: number) {
  const mins = Math.max(0, Math.ceil((new Date(iso || 0).getTime()-now)/60000));
  return mins ? `${Math.floor(mins/1440) ? Math.floor(mins/1440)+" д. " : ""}${Math.floor(mins%1440/60)} ч. ${mins%60} мин.` : "";
}
export function Analytics({ metrics }: { metrics: StartupMetrics }) {
  const values = metrics.daily;
  const max = Math.max(1, ...values.flatMap(d => [d.impressions, d.visits, d.updates]));
  return <section className="rounded-xl border border-gray-200 bg-white p-5">
    <h2 className="font-semibold">Метрики · 30 дней</h2>
    <div className="mt-4 grid grid-cols-3 gap-2">
      {[[metrics.unique_impressions,"Инвесторов увидели"],[metrics.unique_visits,"Инвесторов открыли"],[metrics.updates,"Событий"]].map(([v,l]) => <div key={l} className="rounded-lg bg-gray-50 p-3"><div className="text-2xl font-semibold">{v}</div><div className="mt-1 text-xs text-gray-500">{l}</div></div>)}
    </div>
    <div className="mt-5 flex flex-wrap gap-3 text-xs text-gray-600">
      <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-blue-300"/> Показы</span><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-blue-700"/> Переходы</span><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-orange-500"/> События</span>
    </div>
    <div className="mt-4 flex h-32 items-end gap-px border-b border-gray-300" role="img" aria-label="Дневная динамика показов, переходов и событий за 30 дней">
      {values.map(d => <div key={d.day} className="flex h-full flex-1 items-end justify-center gap-px" title={`${d.day}: показы ${d.impressions}, переходы ${d.visits}, события ${d.updates}`}>
        {[d.impressions,d.visits,d.updates].map((v,i) => <div key={i} className={["w-1/3 bg-blue-300","w-1/3 bg-blue-700","w-1/3 bg-orange-500"][i]} style={{height: `${v/max*100}%`}}/>)}
      </div>)}
    </div>
    <div className="mt-1 flex justify-between text-xs text-gray-500"><span>{values[0]?.day.slice(5)}</span><span>{values.at(-1)?.day.slice(5)}</span></div>
    <p className="mt-3 text-xs text-gray-500">Итоги — уникальные инвесторы за период. На графике — уникальные инвесторы за каждый день и события из истории.</p>
  </section>;
}
export function Mascot({ metrics, busy, onPet }: { metrics: StartupMetrics; busy: boolean; onPet: () => void }) {
  const now = useClock();
  const age = (now - new Date(metrics.last_activity_at).getTime())/86400000;
  const state = age < 2 ? MASCOT.happy : age <= 3 ? MASCOT.bored : MASCOT.sleeping;
  const wait = remaining(metrics.next_pet_at, now);
  return <section className="overflow-hidden rounded-xl border border-amber-200 bg-amber-50">
    <div className="p-4 pb-2"><h2 className="font-semibold">Физтех-кот</h2></div>
    <div className="relative mx-4 aspect-square overflow-hidden rounded-lg bg-amber-100" role="img" aria-label={state.description} style={{backgroundImage: `url("${state.image}")`, backgroundSize: state.sheet ? "300% 100%" : "contain", backgroundPosition: state.position + " center", backgroundRepeat: "no-repeat"}}>{state.sheet && <><span className="absolute left-[52%] top-[22%] -translate-x-1/2 font-mono text-xl font-bold text-amber-50"></span>{state === MASCOT.sleeping && <span className="absolute left-[65%] top-[78%] text-[7px] font-bold text-white"></span>}</>}</div>
    <div className="space-y-3 p-4"><div><h3 className="font-semibold">{state.title}</h3><p className="text-sm text-gray-600">{state.description}</p></div>
      <button type="button" disabled={!!wait || busy} onClick={onPet} className="w-full rounded-md bg-amber-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{wait ? `Снова через ${wait}` : busy ? "Загрузка…" : "Погладить кота"}</button>
      <p className="text-xs text-gray-600">Раз в сутки — небольшой бонус к позиции в ленте. Не заменяет обновление статуса.</p>
    </div>
  </section>;
}
