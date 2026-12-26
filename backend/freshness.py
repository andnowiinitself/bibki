"""Вычисление индекса актуальности (Freshness Score) стартапа."""

from datetime import datetime, timezone


def calculate_freshness(last_updated: datetime) -> str:
    """Возвращает уровень свежести по дате последнего обновления.

    - < 14 дней  -> "fresh"    (Актуально)
    - 14–30 дней -> "stale"    (Требует обновления)
    - > 30 дней  -> "outdated" (Данные устарели)
    """
    if last_updated.tzinfo is None:
        last_updated = last_updated.replace(tzinfo=timezone.utc)
    now = datetime.now(timezone.utc)
    days = (now - last_updated).days
    if days < 14:
        return "fresh"
    if days <= 30:
        return "stale"
    return "outdated"
