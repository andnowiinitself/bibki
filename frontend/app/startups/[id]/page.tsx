"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import StartupPage from "@/components/startup/StartupPage";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useAuth();
  if (loading) return <p className="text-gray-500">Проверяем сессию…</p>;
  if (!user) return <div>Требуется авторизация. <Link className="underline" href="/">Войти</Link></div>;
  return <StartupPage key={user.id + id} id={id} role={user.role} />;
}
