"""Роутер аутентификации: регистрация стартапа, вход, текущий пользователь."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from auth import get_current_user, hash_password, verify_password, issue_session
from database import get_db
from models import Startup, User, UserRole
from schemas import UserLogin, UserRegister, UserResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)) -> User:
    """Саморегистрация стартапа: создаёт user (role=startup) и карточку стартапа.

    Стартап получает is_approved=False — виден только после одобрения админом ОСП.
    """
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Пользователь с таким email уже зарегистрирован",
        )

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=UserRole.startup,
    )
    db.add(user)
    db.flush()

    startup = Startup(
        owner_id=user.id,
        name=payload.startup_name,
        description=payload.description,
        industry=payload.industry,
        is_approved=False,
    )
    db.add(startup)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login")
def login(payload: UserLogin, db: Session = Depends(get_db)) -> dict:
    """Вход по email/паролю. Возвращает session_id (случайный токен) и данные пользователя."""
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный email или пароль",
        )
    return {
        "session_id": issue_session(db, user),
        "user": UserResponse.model_validate(user),
    }


@router.get("/me", response_model=UserResponse)
def me(current_user: User = Depends(get_current_user)) -> User:
    """Возвращает текущего пользователя по заголовку X-Session-Id."""
    return current_user
