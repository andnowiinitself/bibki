"""Инициализация базы данных и seed-данные для демо StartupPulse.

seed_database() идемпотентна: создаёт таблицы, тестовых пользователей
(админ, инвестор) и 3 стартапа с разной «свежестью» last_updated.
"""

from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from auth import hash_password
from database import Base, SessionLocal, engine, migrate_existing_db
from models import Startup, StatusLog, UserRole


def _get_or_create_user(db: Session, email: str, password: str, role: UserRole):
    """Находит пользователя по email или создаёт нового с указанным паролем/ролью."""
    from models import User

    user = db.query(User).filter(User.email == email).first()
    if user:
        return user
    user = User(email=email, password_hash=hash_password(password), role=role)
    db.add(user)
    db.flush()
    return user


def seed_database() -> None:
    """Создаёт таблицы (если нет) и наполняет БД демо-данными при пустой базе."""
    # Импортируем здесь, чтобы Base знал все модели до create_all
    import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    migrate_existing_db()

    db: Session = SessionLocal()
    try:
        from models import User

        if db.query(User).count() > 0:
            return  # база уже заполнена

        now = datetime.now(timezone.utc)

        admin = _get_or_create_user(db, "admin@mipt.ru", "admin123", UserRole.admin)
        investor = _get_or_create_user(db, "investor@mipt.ru", "investor123", UserRole.investor)

        # Стартап 1 — одобрен, свежий (обновлён сегодня)
        s1_owner = _get_or_create_user(db, "neuro@startup.ru", "startup123", UserRole.startup)
        startup1 = Startup(
            owner_id=s1_owner.id,
            name="NeuroDesk",
            description="Умный рабочий стол для анализа EEG-данных студентов МФТИ.",
            industry="EdTech / NeuroTech",
            team_size=4,
            funding_ask=3_000_000,
            traction="200 активных пользователей, пилот в двух вузах",
            last_updated=now - timedelta(days=2),
            last_status_at=now - timedelta(days=2),
            is_approved=True,
        )

        # Стартап 2 — не одобрен, требует обновления (20 дней)
        s2_owner = _get_or_create_user(db, "agroflying@startup.ru", "startup123", UserRole.startup)
        startup2 = Startup(
            owner_id=s2_owner.id,
            name="AgroFlying",
            description="Дроны для мониторинга посевов с компьютерным зрением.",
            industry="AgriTech / Drone",
            team_size=3,
            funding_ask=7_500_000,
            traction="Контракт с двумя агрохолдингами",
            last_updated=now - timedelta(days=20),
            is_approved=False,
        )

        # Стартап 3 — не одобрен, данные устарели (45 дней)
        s3_owner = _get_or_create_user(db, "medai@startup.ru", "startup123", UserRole.startup)
        startup3 = Startup(
            owner_id=s3_owner.id,
            name="MedAI Screen",
            description="Скрининг диабетической ретинопатии по фото глазного дна.",
            industry="MedTech / AI",
            team_size=6,
            funding_ask=15_000_000,
            traction="Модель валидирована на датасете 40k снимков",
            last_updated=now - timedelta(days=45),
            is_approved=False,
        )

        db.add_all([startup1, startup2, startup3])
        db.flush()

        db.add(
            StatusLog(
                startup_id=startup1.id,
                event_type="launch",
                comment="Запустили платную подписку для вузов.",
                created_at=now - timedelta(days=2),
            )
        )

        db.commit()
        print(
            "[seed] Созданы: админ admin@mipt.ru/admin123, "
            "инвестор investor@mipt.ru/investor123, 3 стартапа."
        )
        _ = (admin, investor)  # ссылки сохранены для читаемости логики
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
