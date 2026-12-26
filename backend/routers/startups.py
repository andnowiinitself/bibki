"""Startup pages, editing, investor engagement and moderation."""
from datetime import datetime, timezone, timedelta
from collections import Counter

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import text
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.orm import Session

from auth import get_current_user, require_role
from database import get_db
from freshness import calculate_freshness
from engagement import STATUS_DAYS, PET_HOURS, utc, next_status, next_pet, rank_time
from models import EventType, Startup, StartupStatus, StatusLog, User, InvestorActivity
from schemas import StartupCreate, StartupResponse, StartupUpdate, StatusUpdateRequest, StartupWithOwner, StartupMetrics

router = APIRouter(prefix="/api/startups", tags=["startups"])


def _to_response(startup, user):
    data = StartupWithOwner.model_validate(startup)
    data.freshness_level = calculate_freshness(startup.last_updated)
    for field in ("created_at", "last_updated"):
        setattr(data, field, utc(getattr(data, field)))
    if user.role.value == "admin":
        data.owner_email = startup.owner.email
    return data


def _get_visible(startup_id, db, user):
    startup = db.get(Startup, startup_id)
    if not startup:
        raise HTTPException(404, "Стартап не найден")
    if user.role.value == "startup" and startup.owner_id != user.id:
        raise HTTPException(403, "Это не ваш стартап")
    if user.role.value == "investor" and not startup.is_approved:
        raise HTTPException(404, "Стартап не найден")
    return startup


def _write_lock(db):
    # SQLite serializes check + write so simultaneous requests cannot bypass cooldown.
    db.execute(text("BEGIN IMMEDIATE"))


def _record(db, startup_id, investor_id, kind):
    db.execute(insert(InvestorActivity).values(
        startup_id=startup_id, investor_id=investor_id, kind=kind,
        day=datetime.now(timezone.utc).date(),
    ).on_conflict_do_nothing())


@router.get("", response_model=list[StartupWithOwner])
def list_startups(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    query = db.query(Startup)
    if current_user.role.value == "investor":
        query = query.filter(Startup.is_approved.is_(True))
    elif current_user.role.value == "startup":
        query = query.filter(Startup.owner_id == current_user.id)
    order = {"fresh": 0, "stale": 1, "outdated": 2}
    startups = query.all()
    startups.sort(key=lambda s: rank_time(s), reverse=True)
    startups.sort(key=lambda s: order[calculate_freshness(s.last_updated)])
    return [_to_response(s, current_user) for s in startups]


@router.post("", response_model=StartupResponse, status_code=201)
def create_startup(payload: StartupCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    require_role(current_user, "startup")
    _write_lock(db)
    if db.query(Startup).filter(Startup.owner_id == current_user.id).first():
        raise HTTPException(409, "У вашего аккаунта уже есть стартап")
    startup = Startup(owner_id=current_user.id, **payload.model_dump())
    db.add(startup)
    db.commit()
    return _to_response(startup, current_user)


@router.get("/{startup_id}", response_model=StartupWithOwner)
def get_startup(startup_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    startup = _get_visible(startup_id, db, current_user)
    if current_user.role.value == "investor":
        _record(db, startup.id, current_user.id, "visit")
        db.commit()
    return _to_response(startup, current_user)


@router.post("/{startup_id}/impression", status_code=204)
def impression(startup_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    require_role(current_user, "investor")
    startup = _get_visible(startup_id, db, current_user)
    _record(db, startup.id, current_user.id, "impression")
    db.commit()


@router.put("/{startup_id}", response_model=StartupResponse)
def update_startup(startup_id: str, payload: StartupUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    require_role(current_user, "startup", "admin")
    _write_lock(db)
    startup = _get_visible(startup_id, db, current_user)
    updates = payload.model_dump(exclude_unset=True, exclude_none=True)
    if "status" in updates and updates["status"] != startup.status.value:
        require_role(current_user, "admin")
        updates["status"] = StartupStatus(updates["status"])
    else:
        updates.pop("status", None)
    # Stable IDs determine membership; contacts, descriptions and ordering do not.
    def membership(members):
        return {m["id"]: m["role"].strip() for m in members}
    new_members = updates.get("team_members", startup.team_members)
    if len(membership(new_members)) != len(new_members):
        raise HTTPException(422, "Участники должны иметь уникальные ID")
    new_size = updates.get("team_size", startup.team_size)
    if len(new_members) > new_size:
        raise HTTPException(422, "Численность не может быть меньше списка участников")
    team_changed = new_size != startup.team_size or membership(new_members) != membership(startup.team_members)
    for field, value in updates.items():
        setattr(startup, field, value)
    if team_changed:
        db.add(StatusLog(startup_id=startup.id, event_type=EventType.team_change, comment="Изменены состав, численность или роли команды"))
    # Ordinary profile edits never bypass status cooldown or trigger moderation yet.
    db.commit()
    return _to_response(startup, current_user)


@router.post("/{startup_id}/update-status", response_model=StartupResponse)
def update_status(startup_id: str, payload: StatusUpdateRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    require_role(current_user, "startup", "admin")
    _write_lock(db)
    startup = _get_visible(startup_id, db, current_user)
    now = datetime.now(timezone.utc)
    until = next_status(startup)
    if until and now < until:
        raise HTTPException(429, f"Следующее обновление статуса: {until.isoformat()}")
    db.add(StatusLog(startup_id=startup.id, event_type=EventType(payload.event_type), comment=payload.comment, created_at=now))
    startup.status = {"launch": StartupStatus.active, "pivot": StartupStatus.pivot,
                      "freeze": StartupStatus.paused, "close": StartupStatus.closed,
                      "team_change": startup.status}[payload.event_type]
    startup.last_updated = startup.last_status_at = now
    db.commit()
    return _to_response(startup, current_user)


@router.post("/{startup_id}/pet", response_model=StartupMetrics)
def pet(startup_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    require_role(current_user, "startup")
    _write_lock(db)
    startup = _get_visible(startup_id, db, current_user)
    now = datetime.now(timezone.utc)
    until = next_pet(startup)
    if until and now < until:
        raise HTTPException(429, f"Следующее взаимодействие: {until.isoformat()}")
    startup.last_pet_at = now
    db.commit()
    return _metrics(startup, db)


def _metrics(startup, db):
    today = datetime.now(timezone.utc).date()
    first = today - timedelta(days=29)
    activity = db.query(InvestorActivity).filter(InvestorActivity.startup_id == startup.id, InvestorActivity.day >= first).all()
    logs = db.query(StatusLog).filter(StatusLog.startup_id == startup.id).all()
    days = Counter((a.day, a.kind) for a in activity)
    updates = Counter(utc(log.created_at).date() for log in logs if utc(log.created_at).date() >= first)
    last_activity = max(utc(v) for v in (startup.last_updated, startup.last_pet_at) if v)
    return StartupMetrics(
        unique_impressions=len({a.investor_id for a in activity if a.kind == "impression"}),
        unique_visits=len({a.investor_id for a in activity if a.kind == "visit"}),
        updates=sum(updates.values()),
        daily=[dict(day=str(d), impressions=days[d, "impression"], visits=days[d, "visit"], updates=updates[d])
               for d in (first + timedelta(days=i) for i in range(30))],
        next_status_at=next_status(startup), next_pet_at=next_pet(startup), last_activity_at=last_activity,
        status_cooldown_days=STATUS_DAYS, pet_cooldown_hours=PET_HOURS,
    )


@router.get("/{startup_id}/metrics", response_model=StartupMetrics)
def metrics(startup_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    require_role(current_user, "startup", "admin")
    return _metrics(_get_visible(startup_id, db, current_user), db)


@router.post("/{startup_id}/approve", response_model=StartupResponse)
def approve(startup_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    require_role(current_user, "admin")
    startup = _get_visible(startup_id, db, current_user)
    startup.is_approved = True
    db.commit()
    return _to_response(startup, current_user)


@router.post("/{startup_id}/reject", response_model=StartupResponse)
def reject(startup_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    require_role(current_user, "admin")
    startup = _get_visible(startup_id, db, current_user)
    startup.is_approved = False
    db.commit()
    return _to_response(startup, current_user)


@router.get("/{startup_id}/logs", response_model=list[dict])
def status_logs(startup_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    startup = _get_visible(startup_id, db, current_user)
    logs = db.query(StatusLog).filter(StatusLog.startup_id == startup.id).order_by(StatusLog.created_at.desc()).all()
    return [dict(id=log.id, event_type=log.event_type.value, comment=log.comment, created_at=utc(log.created_at).isoformat()) for log in logs]
