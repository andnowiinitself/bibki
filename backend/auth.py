"""Утилиты аутентификации StartupPulse для MVP.

Хеширование паролей (passlib/bcrypt) и простая сессия:
session_id совпадает с user_id, передаётся в заголовке X-Session-Id.
"""

from fastapi import Depends, Header, HTTPException, status
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from database import get_db
from models import User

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

    Для MVP session_id == user_id (без шифрования сессий).
    Бросает 401, если заголовок отсутствует или пользователь не найден.
    """
    if not x_session_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Не авторизован: отсутствует X-Session-Id",
        )
    user = db.get(User, x_session_id)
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
