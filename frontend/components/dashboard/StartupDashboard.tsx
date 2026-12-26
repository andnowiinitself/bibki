"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import * as api from "@/lib/api";

export default function StartupDashboard() {
  const router = useRouter();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api.getStartups().then(list => {
      if (!active) return;
      if (list[0]) router.replace(`/startups/${list[0].id}`);
      else setError("Стартап не найден.");
    }).catch(e => active && setError(e.message));
    return () => { active = false; };
  }, [router]);
  return <p className="py-12 text-center text-sm text-gray-500">{error || "Открываем ваш стартап…"}</p>;
}
