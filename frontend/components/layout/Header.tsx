"use client";

// Шапка приложения: логотип слева, авторизованный блок справа.

import { Activity, LogOut } from "lucide-react";

import { useAuth } from "@/context/AuthContext";

const ROLE_LABELS: Record<string, string> = {
  admin: "Сотрудник ОСП",
  investor: "Инвестор",
  startup: "Стартап",
};

/** Верхняя навигационная панель StartupPulse. */
export default function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white">
            <Activity size={16} className="text-black" />
          </span>
          <span className="text-base font-semibold tracking-tight text-black">
            StartupPulse
          </span>
        </div>

        {user ? (
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight text-black">{user.email}</p>
              <p className="text-xs leading-tight text-gray-500">
                {ROLE_LABELS[user.role] ?? user.role}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 px-3 py-1.5 text-sm text-black hover:bg-gray-50"
            >
              <LogOut size={14} />
              Выйти
            </button>
          </div>
        ) : (
          <span className="text-sm text-gray-500">Платформа ОСП МФТИ</span>
        )}
      </div>
    </header>
  );
}
