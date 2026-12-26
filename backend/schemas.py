"""Pydantic-схемы запросов/ответов API StartupPulse."""

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

FreshnessLevel = Literal["fresh", "stale", "outdated"]


# ---------- Пользователи ----------


class UserRegister(BaseModel):
    """Схема саморегистрации стартапа (аккаунт + первичная карточка)."""

    email: EmailStr
    password: str = Field(min_length=6)
    startup_name: str = Field(min_length=2, max_length=255)
    description: str = ""
    industry: str = ""


class UserLogin(BaseModel):
    """Схема входа по email и паролю."""

    email: EmailStr
    password: str


class UserResponse(BaseModel):
    """Публичное представление пользователя."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    email: str
    role: str
    created_at: datetime


# ---------- Стартапы ----------


class TeamMember(BaseModel):
    id: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=255)
    role: str = Field(min_length=1, max_length=120)
    contacts: str = Field(default="", max_length=2000)
    description: str = Field(default="", max_length=4000)


class StartupCreate(BaseModel):
    """Схема создания/полного заполнения карточки стартапа."""

    name: str = Field(min_length=2, max_length=255)
    description: str = ""
    industry: str = ""
    contacts: str = ""
    team_size: int = Field(default=1, ge=1)
    funding_ask: float = Field(default=0.0, ge=0)
    traction: str = ""


class StartupUpdate(BaseModel):
    """Схема частичного обновления профиля стартапа."""

    name: Optional[str] = Field(default=None, min_length=2, max_length=255)
    description: Optional[str] = None
    industry: Optional[str] = None
    contacts: Optional[str] = Field(default=None, max_length=4000)
    team_members: Optional[list[TeamMember]] = Field(default=None, max_length=200)
    team_size: Optional[int] = Field(default=None, ge=1)
    funding_ask: Optional[float] = Field(default=None, ge=0)
    traction: Optional[str] = None
    status: Optional[Literal["active", "pivot", "paused", "closed"]] = None


class StatusUpdateRequest(BaseModel):
    """Одно действие «обновить статус»: тип события + опциональный комментарий."""

    event_type: Literal["launch", "pivot", "freeze", "team_change", "close"]
    comment: Optional[str] = None


class StartupResponse(BaseModel):
    """Ответ API по стартапу с вычисляемым уровнем свежести."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    owner_id: str
    name: str
    description: str
    industry: str
    contacts: str
    team_members: list[TeamMember]
    team_size: int
    funding_ask: float
    traction: str
    last_updated: datetime
    status: str
    is_approved: bool
    created_at: datetime
    freshness_level: FreshnessLevel = "fresh"  # заполняется на стороне роутера


class StartupWithOwner(StartupResponse):
    """Стартап с email владельца (для панели админа)."""

    owner_email: Optional[str] = None

class EngagementDay(BaseModel):
    day: str
    impressions: int
    visits: int
    updates: int


class StartupMetrics(BaseModel):
    unique_impressions: int
    unique_visits: int
    updates: int
    daily: list[EngagementDay]
    next_status_at: datetime | None
    next_pet_at: datetime | None
    last_activity_at: datetime
    status_cooldown_days: int
    pet_cooldown_hours: int
