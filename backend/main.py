"""Точка входа FastAPI-приложения StartupPulse.

Запуск: uvicorn main:app --reload (из папки backend/)
Документация: http://localhost:8000/docs
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import auth, startups
from seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    """При старте приложения инициализирует БД и заполняет seed-данными."""
    seed_database()
    yield


app = FastAPI(
    title="StartupPulse API",
    description="MVP платформы ОСП МФТИ для работы со стартапами и инвесторами",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS: разрешаем запросы от фронтенда Next.js на localhost:3000
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(startups.router)


@app.get("/")
def root() -> dict:
    """Корневой маршрут — проверка, что API жив."""
    return {"name": "StartupPulse API", "status": "ok"}
