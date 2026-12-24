"""Роутер стартапов: лента, создание, обновление, статус-события, модерация."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from auth import get_current_user, require_role
from database import get_db
from freshness import calculate_freshness
from models import EventType, Startup, StartupStatus, StatusLog, User
from schemas import (
    StartupCreate,
    StartupResponse,
    StartupUpdate,
    StatusUpdateRequest,
    StartupWithOwner,
)

router = APIRouter(prefix="/api/startups", tags=["startups"])


def _to_response(startup: Startup, owner_email: str | None = None) -> StartupWithOwner:
    """Конвертирует SQLAlchemy-модель в ответ API с вычисленным freshness_level."""
    data = StartupWithOwner.model_validate(startup)
    data.freshness_level = calculate_freshness(startup.last_updated)  # type: ignore[assignment]
    data.owner_email = owner_email
    return data


@router.get("", response_model=list[StartupWithOwner])
def list_startups(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[StartupWithOwner]:
    """Список стартапов с учётом роли: admin — все, investor — только одобренные,
    startup — только свой. Отсортирован по свежести (сначала свежие)."""
    role = current_user.role.value
    if role == "admin":
        startups = db.query(Startup).all()
    elif role == "investor":
        startups = db.query(Startup).filter(Startup.is_approved.is_(True)).all()
    else:
        startups = db.query(Startup).filter(Startup.owner_id == current_user.id).all()

    # Сначала свежие, затем устаревшие; внутри группы — по дате обновления
    order = {"fresh": 0, "stale": 1, "outdated": 2}
    result = [_to_response(s, s.owner.email if s.owner else None) for s in startups]
    result.sort(key=lambda x: x.last_updated, reverse=True)
    result.sort(key=lambda x: order[x.freshness_level])
    return result


@router.post("", response_model=StartupResponse, status_code=status.HTTP_201_CREATED)
def create_startup(
    payload: StartupCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StartupResponse:
    """Создание карточки стартапа (только роль startup, один стартап на аккаунт)."""
    require_role(current_user, "startup")
    existing = db.query(Startup).filter(Startup.owner_id == current_user.id).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="У вашего аккаунта уже есть стартап — обновите профиль",
        )
    startup = Startup(owner_id=current_user.id, **payload.model_dump())
    db.add(startup)
    db.commit()
    db.refresh(startup)
    resp = StartupResponse.model_validate(startup)
    resp.freshness_level = calculate_freshness(startup.last_updated)  # type: ignore[assignment]
    return resp


def _get_owned_or_admin(startup_id: str, db: Session, user: User) -> Startup:
    """Возвращает стартап по id; для роли startup проверяет владельца."""
    startup = db.get(Startup, startup_id)
    if startup is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Стартап не найден")
    if user.role.value == "startup" and startup.owner_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Это не ваш стартап")
    return startup


@router.put("/{startup_id}", response_model=StartupResponse)
def update_startup(
    startup_id: str,
    payload: StartupUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StartupResponse:
    """Обновление профиля стартапа (владелец или админ). Меняет только переданные поля."""
    require_role(current_user, "startup", "admin")
    startup = _get_owned_or_admin(startup_id, db, current_user)
    updates = payload.model_dump(exclude_unset=True, exclude_none=True)
    for field, value in updates.items():
        if field == "status":
            setattr(startup, field, StartupStatus(value))
        else:
            setattr(startup, field, value)
    startup.last_updated = datetime.now(timezone.utc)
    db.commit()
    db.refresh(startup)
    resp = StartupResponse.model_validate(startup)
    resp.freshness_level = calculate_freshness(startup.last_updated)  # type: ignore[assignment]
    return resp


@router.post("/{startup_id}/update-status", response_model=StartupResponse)
def update_status(
    startup_id: str,
    payload: StatusUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StartupResponse:
    """Ключевая механика: одно действие «обновить статус».

    Создаёт запись StatusLog, обновляет last_updated (стартап поднимается
    в ленте инвесторов) и синхронизирует поле status с типом события.
    """
    require_role(current_user, "startup", "admin")
    startup = _get_owned_or_admin(startup_id, db, current_user)

    log = StatusLog(
        startup_id=startup.id,
        event_type=EventType(payload.event_type),
        comment=payload.comment,
    )
    db.add(log)

    # Синхронизация статуса стартапа с событием
    event_to_status = {
        "launch": StartupStatus.active,
        "pivot": StartupStatus.pivot,
        "freeze": StartupStatus.paused,
        "team_change": startup.status,
    }
    startup.status = event_to_status[payload.event_type]
    startup.last_updated = datetime.now(timezone.utc)

    db.commit()
    db.refresh(startup)
    resp = StartupResponse.model_validate(startup)
    resp.freshness_level = calculate_freshness(startup.last_updated)  # type: ignore[assignment]
    return resp


@router.post("/{startup_id}/approve", response_model=StartupResponse)
def approve_startup(
    startup_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StartupResponse:
    """Одобрение регистрации стартапа (только админ ОСП)."""
    require_role(current_user, "admin")
    startup = _get_owned_or_admin(startup_id, db, current_user)
    startup.is_approved = True
    db.commit()
    db.refresh(startup)
    resp = StartupResponse.model_validate(startup)
    resp.freshness_level = calculate_freshness(startup.last_updated)  # type: ignore[assignment]
    return resp


@router.post("/{startup_id}/reject", response_model=StartupResponse)
def reject_startup(
    startup_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StartupResponse:
    """Отклонение заявки стартапа (только админ ОСП). Скрывает из ленты инвесторов."""
    require_role(current_user, "admin")
    startup = _get_owned_or_admin(startup_id, db, current_user)
    startup.is_approved = False
    db.commit()
    db.refresh(startup)
    resp = StartupResponse.model_validate(startup)
    resp.freshness_level = calculate_freshness(startup.last_updated)  # type: ignore[assignment]
    return resp


@router.get("/{startup_id}/logs", response_model=list[dict])
def status_logs(
    startup_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    """Журнал статус-событий стартапа (для модального окна «Подробнее»)."""
    startup = _get_owned_or_admin(startup_id, db, current_user)
    if current_user.role.value == "startup" and not startup.is_approved:
        pass  # владелец всегда видит свой журнал
    logs = (
        db.query(StatusLog)
        .filter(StatusLog.startup_id == startup.id)
        .order_by(StatusLog.created_at.desc())
        .all()
    )
    return [
        {
            "id": log.id,
            "event_type": log.event_type.value,
            "comment": log.comment,
            "created_at": log.created_at.isoformat(),
        }
        for log in logs
    ]
