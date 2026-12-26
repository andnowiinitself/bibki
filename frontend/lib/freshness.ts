// Утилиты индекса актуальности (Freshness Score) на стороне фронтенда.

import type { FreshnessLevel } from "@/types";

const FRESH_DAYS = 14;
const OUTDATED_DAYS = 30;

/**
 * Вычисляет уровень свежести по ISO-дате последнего обновления:
 * < 14 дней — fresh, 14–30 — stale, > 30 — outdated.
 */
export function calculateFreshness(lastUpdated: string): FreshnessLevel {
  const diffMs = Date.now() - new Date(lastUpdated).getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days < FRESH_DAYS) return "fresh";
  if (days <= OUTDATED_DAYS) return "stale";
  return "outdated";
}

/** Возвращает русскую подпись уровня свежести для бейджа. */
export function getFreshnessLabel(level: FreshnessLevel): string {
  switch (level) {
    case "fresh":
      return "Актуально";
    case "stale":
      return "Требует обновления";
    case "outdated":
      return "Данные устарели";
  }
}

/** Форматирует ISO-дату в читаемый вид «дд.мм.гггг». */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Форматирует сумму запроса финансирования в млн/млрд ₽. */
export function formatMoney(amount: number): string {
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(1)} млрд ₽`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)} млн ₽`;
  if (amount === 0) return "Не указан";
  return `${amount.toLocaleString("ru-RU")} ₽`;
}

/** Русские подписи статусов стартапа. */
export const STATUS_LABELS: Record<string, string> = {
  active: "Активен",
  pivot: "Пивот",
  paused: "Пауза",
  closed: "Закрыт",
};

/** Русские подписи типов событий обновления статуса. */
export const EVENT_LABELS: Record<string, string> = {
  launch: "Запуск / новый этап",
  pivot: "Пивот",
  freeze: "Заморозка",
  team_change: "Изменения в команде",
  close: "Закрытие проекта",
};
