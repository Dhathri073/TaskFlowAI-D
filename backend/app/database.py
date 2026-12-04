import os
from typing import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, declarative_base, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./taskflow.db")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_session() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Register all ORM models and create database tables."""
    import app.email.models  # noqa: F401
    import app.notes.models  # noqa: F401

    for optional_module in (
        "app.tasks.models",
        "app.calendar.models",
        "app.memory.models",
        "app.reminders.models",
        "app.approvals.models",
    ):
        try:
            __import__(optional_module)
        except ImportError:
            pass

    Base.metadata.create_all(bind=engine)
