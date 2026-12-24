"""Модуль подключения к базе данных SQLite через SQLAlchemy.

Создаёт engine, фабрику сессий SessionLocal, базовый класс Base
и функцию get_db() для dependency injection в FastAPI.
"""

from typing import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

# SQLite-файл создаётся автоматически рядом с main.py при первом подключении
DATABASE_URL = "sqlite:///./database.db"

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
