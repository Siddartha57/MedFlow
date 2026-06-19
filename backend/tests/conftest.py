import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.database.database import Base, get_db
from app.main import app
from app.core.config import settings


@pytest.fixture(autouse=True)
def disable_external_services():
    original_openai_key = settings.openai_api_key
    original_smtp_email = settings.smtp_email
    original_smtp_password = settings.smtp_password
    settings.openai_api_key = None
    settings.smtp_email = None
    settings.smtp_password = None
    try:
        yield
    finally:
        settings.openai_api_key = original_openai_key
        settings.smtp_email = original_smtp_email
        settings.smtp_password = original_smtp_password


@pytest.fixture()
def db_session() -> Session:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db_session: Session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        from fastapi.testclient import TestClient

        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()
