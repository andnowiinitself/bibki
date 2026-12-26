"""Утилиты аутентификации StartupPulse для MVP.

Хеширование паролей (passlib/bcrypt) и простая сессия:
session_id — случайный токен, передаётся в заголовке X-Session-Id.
"""

from fastapi import Depends, Header, HTTPException, status
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from database import get_db
from models import User, AuthSession
from datetime import datetime, timezone, timedelta
import hashlib
import secrets

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    """Возвращает bcrypt-хеш пароля."""
    # bcrypt использует только первые 72 байта пароля
    return pwd_context.hash(password[:72])


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Сверяет пароль с хешем, возвращает True при совпадении."""
    try:
        return pwd_context.verify(plain_password[:72], password_hash)
    except ValueError:
        return False


def get_current_user(
    x_session_id: str | None = Header(default=None, alias="X-Session-Id"),
    db: Session = Depends(get_db),
) -> User:
    """Dependency FastAPI: по заголовку X-Session-Id находит текущего пользователя.

    Токен проверяется по хешу и сроку жизни.
    Бросает 401, если заголовок отсутствует или пользователь не найден.
    """
    if not x_session_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Не авторизован: отсутствует X-Session-Id",
        )
    session = db.get(AuthSession, hashlib.sha256(x_session_id.encode()).hexdigest())
    user = db.get(User, session.user_id) if session and session.expires_at.replace(tzinfo=timezone.utc) > datetime.now(timezone.utc) else None
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Сессия недействительна",
        )
    return user


def require_role(user: User, *roles: str) -> User:
    """Проверяет, что у пользователя одна из разрешённых ролей, иначе 403."""
    if user.role.value not in roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Недостаточно прав для этого действия",
        )
    return user

def issue_session(db: Session, user: User) -> str:
    token = secrets.token_urlsafe(32)
    db.add(AuthSession(token_hash=hashlib.sha256(token.encode()).hexdigest(),
                       user_id=user.id, expires_at=datetime.now(timezone.utc) + timedelta(days=30)))
    db.commit()
    return token
