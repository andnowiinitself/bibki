// HTTP-клиент API StartupPulse. Все запросы добавляют X-Session-Id из localStorage.

import type { LoginResponse, Startup, StatusLogEntry, StartupMetrics, User } from "@/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const SESSION_KEY = "startuppulse_session_id";

/** Читает session_id из localStorage (только на клиенте). */
export function getSessionId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(SESSION_KEY);
}

/** Сохраняет/удаляет session_id в localStorage. */
export function setSessionId(sessionId: string | null): void {
  if (typeof window === "undefined") return;
  if (sessionId) window.localStorage.setItem(SESSION_KEY, sessionId);
  else window.localStorage.removeItem(SESSION_KEY);
}

/** Универсальная обёртка fetch с заголовком сессии и разбором ошибок FastAPI. */
async function request<T>(
  path: string,
  options: RequestInit = {},
  auth: boolean = true,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (auth) {
    const sessionId = getSessionId();
    if (sessionId) headers["X-Session-Id"] = sessionId;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    let detail = `Ошибка ${res.status}`;
    try {
      const body = (await res.json()) as { detail?: string };
      if (typeof body.detail === "string") detail = body.detail;
    } catch {
      // тело не JSON — оставляем дефолтное сообщение
    }
    throw new Error(detail);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Вход по email/паролю, возвращает session_id и пользователя. */
export function login(email: string, password: string): Promise<LoginResponse> {
  return request<LoginResponse>(
    "/api/auth/login",
    { method: "POST", body: JSON.stringify({ email, password }) },
    false,
  );
}

/** Саморегистрация стартапа (создаёт аккаунт + карточку на модерации). */
export function register(payload: {
  email: string;
  password: string;
  startup_name: string;
  description: string;
  industry: string;
}): Promise<User> {
  return request<User>("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }, false);
}

/** Текущий пользователь по session_id. */
export function getMe(): Promise<User> {
  return request<User>("/api/auth/me");
}

/** Список стартапов с учётом роли (фильтрация на бэкенде). */
export function getStartups(): Promise<Startup[]> {
  return request<Startup[]>("/api/startups");
}

/** Обновление профиля стартапа (частичное). */
export function updateStartup(
  id: string,
  payload: Partial<Pick<Startup, "name" | "description" | "industry" | "team_size" | "funding_ask" | "traction" | "contacts" | "team_members" | "status">>,
): Promise<Startup> {
  return request<Startup>(`/api/startups/${id}`, { method: "PUT", body: JSON.stringify(payload) });
}

/** Ключевое действие: обновить статус (событие + комментарий) → refresh last_updated. */
export function updateStartupStatus(
  id: string,
  eventType: string,
  comment?: string,
): Promise<Startup> {
  return request<Startup>(`/api/startups/${id}/update-status`, {
    method: "POST",
    body: JSON.stringify({ event_type: eventType, comment: comment || null }),
  });
}

/** Одобрение стартапа (admin). */
export function approveStartup(id: string): Promise<Startup> {
  return request<Startup>(`/api/startups/${id}/approve`, { method: "POST" });
}

/** Отклонение заявки стартапа (admin). */
export function rejectStartup(id: string): Promise<Startup> {
  return request<Startup>(`/api/startups/${id}/reject`, { method: "POST" });
}

/** Журнал статус-событий стартапа. */
export function getStatusLogs(id: string): Promise<StatusLogEntry[]> {
  return request<StatusLogEntry[]>(`/api/startups/${id}/logs`);
}

export function getStartup(id: string): Promise<Startup> {
  return request<Startup>(`/api/startups/${id}`);
}
export function getMetrics(id: string): Promise<StartupMetrics> {
  return request<StartupMetrics>(`/api/startups/${id}/metrics`);
}
export function petMascot(id: string): Promise<StartupMetrics> {
  return request<StartupMetrics>(`/api/startups/${id}/pet`, { method: "POST" });
}
export function recordImpression(id: string): Promise<void> {
  return request<void>(`/api/startups/${id}/impression`, { method: "POST" });
}
