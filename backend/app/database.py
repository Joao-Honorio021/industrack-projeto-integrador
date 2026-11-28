import os
from pathlib import Path
from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


path = Path(
    os.getenv(
        "INDUSTRACK_DB", Path(__file__).resolve().parents[1] / "industrack.sqlite3"
    )
)
engine = create_engine(
    "sqlite:///" + str(path), connect_args={"check_same_thread": False, "timeout": 12}
)


@event.listens_for(engine, "connect")
def configure(connection, _):
    connection.execute("PRAGMA foreign_keys=ON")
