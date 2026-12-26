"""Server-side cooldowns and non-accumulating feed boost."""
from datetime import datetime, timedelta, timezone
import os

STATUS_DAYS = int(os.getenv("STATUS_COOLDOWN_DAYS", "5"))
PET_HOURS = 24
if not 3 <= STATUS_DAYS <= 7:
    raise ValueError("STATUS_COOLDOWN_DAYS must be between 3 and 7")


def utc(value):
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


def next_status(startup):
    return utc(startup.last_status_at) + timedelta(days=STATUS_DAYS) if startup.last_status_at else None


def next_pet(startup):
    return utc(startup.last_pet_at) + timedelta(hours=PET_HOURS) if startup.last_pet_at else None


def rank_time(startup):
    # Petting may lift an older project but never equals a real status update.
    status = utc(startup.last_updated)
    if not startup.last_pet_at:
        return status
    pet = utc(startup.last_pet_at)
    bonus = min(timedelta(hours=6), (pet - status) / 4) if pet > status else timedelta()
    return max(status + bonus, pet - timedelta(days=2))
