"""SQLAlchemy-модели приложения StartupPulse.

Таблицы: users (пользователи трёх ролей), startups (стартапы),
status_logs (журнал обновлений статусов стартапов).
"""

import enum
import uuid
from datetime import date, datetime, timezone

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    JSON,
    Date,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


def _uuid() -> str:
    """Генерирует строковый UUID для первичного ключа."""
    return str(uuid.uuid4())


def utcnow() -> datetime:
    """Возвращает текущий UTC-timezone-aware datetime."""
    return datetime.now(timezone.utc)


class UserRole(str, enum.Enum):
    """Роли пользователей системы."""

    admin = "admin"
    investor = "investor"
    startup = "startup"


class StartupStatus(str, enum.Enum):
    """Статус жизни стартапа."""

    active = "active"
    pivot = "pivot"
    paused = "paused"
    closed = "closed"


class EventType(str, enum.Enum):
    """Тип события при обновлении статуса стартапа."""

    launch = "launch"
    pivot = "pivot"
    freeze = "freeze"
    team_change = "team_change"
    close = "close"


class User(Base):
    """Пользователь платформы (админ ОСП, инвестор или основатель стартапа)."""

    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    startup: Mapped["Startup | None"] = relationship(back_populates="owner")


class Startup(Base):
    """Карточка стартапа, привязанная к пользователю-владельцу."""

    __tablename__ = "startups"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")
    industry: Mapped[str] = mapped_column(String(120), default="")
    contacts: Mapped[str] = mapped_column(Text, default="")
    team_members: Mapped[list[dict]] = mapped_column(JSON, default=list)
    last_status_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_pet_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    team_size: Mapped[int] = mapped_column(Integer, default=1)
    funding_ask: Mapped[float] = mapped_column(Float, default=0.0)  # в рублях
    traction: Mapped[str] = mapped_column(Text, default="")
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    status: Mapped[StartupStatus] = mapped_column(
        Enum(StartupStatus), default=StartupStatus.active, nullable=False
    )
    is_approved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    owner: Mapped["User"] = relationship(back_populates="startup")
    status_logs: Mapped[list["StatusLog"]] = relationship(
        back_populates="startup", cascade="all, delete-orphan"
    )


class StatusLog(Base):
    """Запись журнала: стартап обновил статус (событие + комментарий)."""

    __tablename__ = "status_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    startup_id: Mapped[str] = mapped_column(ForeignKey("startups.id"), nullable=False, index=True)
    event_type: Mapped[EventType] = mapped_column(Enum(EventType), nullable=False)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    startup: Mapped["Startup"] = relationship(back_populates="status_logs")

class InvestorActivity(Base):
    """One unique investor/startup/kind/day; duplicate requests are harmless."""
    __tablename__ = "investor_activity"
    startup_id: Mapped[str] = mapped_column(ForeignKey("startups.id"), primary_key=True)
    investor_id: Mapped[str] = mapped_column(ForeignKey("users.id"), primary_key=True)
    kind: Mapped[str] = mapped_column(String(16), primary_key=True)
    day: Mapped[date] = mapped_column(Date, primary_key=True)


class AuthSession(Base):
    __tablename__ = "auth_sessions"
    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
