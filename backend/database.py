"""Модуль подключения к базе данных SQLite через SQLAlchemy.

Создаёт engine, фабрику сессий SessionLocal, базовый класс Base
и функцию get_db() для dependency injection в FastAPI.
"""

from typing import Generator
import os

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

# SQLite-файл создаётся автоматически рядом с main.py при первом подключении
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./database.db")

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},  # обязательно для SQLite + FastAPI
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Базовый класс для всех SQLAlchemy-моделей."""


def get_db() -> Generator[Session, None, None]:
    """Dependency для FastAPI: выдаёт сессию БД и закрывает её после запроса."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def migrate_existing_db() -> None:
    """Add missing SQLite columns without dropping existing data."""
    with engine.begin() as conn:
        existing = {column["name"] for column in inspect(conn).get_columns("startups")}
        for name, ddl in {
            "contacts": "TEXT NOT NULL DEFAULT ''",
            "team_members": "JSON NOT NULL DEFAULT '[]'",
            "last_status_at": "DATETIME",
            "last_pet_at": "DATETIME",
        }.items():
            if name not in existing:
                conn.execute(text(f"ALTER TABLE startups ADD COLUMN {name} {ddl}"))
                if name == "last_status_at":
                    conn.execute(text("UPDATE startups SET last_status_at = (SELECT MAX(created_at) FROM status_logs WHERE startup_id = startups.id)"))
