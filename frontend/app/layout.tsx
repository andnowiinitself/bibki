// Корневой layout Next.js: AuthProvider + Header + глобальные стили Tailwind.

import type { Metadata } from "next";

import "../styles/globals.css";
import { AuthProvider } from "@/context/AuthContext";
import Header from "@/components/layout/Header";

export const metadata: Metadata = {
  title: "StartupPulse — платформа ОСП МФТИ",
  description:
    "Актуальная база студенческих стартапов МФТИ для инвесторов и Отделения сопровождения проектов",
};

/** Корневой компонент приложения: оборачивает страницы в контекст авторизации. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className="min-h-screen bg-white text-black antialiased">
        <AuthProvider>
          <Header />
          <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
