"use client";

// Главная страница: табы «Войти / Регистрация» или дашборд по роли пользователя.

import { useState } from "react";
import { LogIn, UserPlus, Rocket } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import LoginForm from "@/components/auth/LoginForm";
import RegisterForm from "@/components/auth/RegisterForm";
import AdminDashboard from "@/components/dashboard/AdminDashboard";
import InvestorDashboard from "@/components/dashboard/InvestorDashboard";
import StartupDashboard from "@/components/dashboard/StartupDashboard";

type AuthTab = "login" | "register";

/** Рендерит дашборд, соответствующий роли текущего пользователя. */
function RoleDashboard() {
  const { user } = useAuth();
  switch (user?.role) {
    case "admin":
      return <AdminDashboard />;
    case "investor":
      return <InvestorDashboard />;
    case "startup":
      return <StartupDashboard />;
    default:
      return null;
  }
}

/** Единая точка входа приложения StartupPulse. */
export default function HomePage() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<AuthTab>("login");

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
        <Rocket size={28} className="animate-pulse" />
        <p className="text-sm">Проверяем сессию…</p>
      </div>
    );
  }

  if (user) {
    return <RoleDashboard />;
  }

  return (
    <div className="mx-auto max-w-md space-y-6 py-6">
      <div className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-black">StartupPulse</h1>
        <p className="mt-2 text-sm leading-relaxed text-gray-500">
          Закрытая платформа ОСП МФТИ: актуальные данные студенческих стартапов
          для инвесторов и Отделения сопровождения проектов.
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white">
        {/* Табы */}
        <div className="flex border-b border-gray-200">
          {(
            [
              { key: "login", label: "Войти", Icon: LogIn },
              { key: "register", label: "Регистрация", Icon: UserPlus },
            ] as { key: AuthTab; label: string; Icon: typeof LogIn }[]
          ).map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`-mb-px flex flex-1 items-center justify-center gap-1.5 border-b-2 px-4 py-3 text-sm ${
                tab === key
                  ? "border-black font-medium text-black"
                  : "border-transparent text-gray-500 hover:text-black"
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === "login" ? <LoginForm /> : <RegisterForm />}
        </div>
      </div>

      <p className="text-center text-xs text-gray-400">
        Стартапы регистрируются самостоятельно и попадают в ленту инвесторов
        только после одобрения администратором ОСП.
      </p>
    </div>
  );
}
