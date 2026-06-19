from urllib.parse import urlparse

from psycopg import connect
from psycopg.sql import Identifier, SQL

from app.core.config import settings


def create_database_if_missing() -> None:
    parsed = urlparse(settings.database_url)
    database_name = parsed.path.lstrip("/")
    if not database_name:
        raise RuntimeError("DATABASE_URL must include a database name")

    maintenance_url = settings.database_url.replace("postgresql+psycopg://", "postgresql://", 1)
    maintenance_url = maintenance_url.replace(f"/{database_name}", "/postgres", 1)
    with connect(maintenance_url, autocommit=True) as connection:
        exists = connection.execute(
            "SELECT 1 FROM pg_database WHERE datname = %s",
            (database_name,),
        ).fetchone()
        if exists:
            print(f"Database '{database_name}' already exists.")
            return

        connection.execute(SQL("CREATE DATABASE {}").format(Identifier(database_name)))
        print(f"Database '{database_name}' created.")


if __name__ == "__main__":
    create_database_if_missing()
