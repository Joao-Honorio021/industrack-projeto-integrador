from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    text,
)
from sqlalchemy.orm import relationship
from ..database import Base


class Sector(Base):
    __tablename__ = "sectors"
    id = Column(Integer, primary_key=True)
    name = Column(String, unique=True, nullable=False)
    lines = relationship("ProductionLine", back_populates="department")


class ProductionLine(Base):
    __tablename__ = "lines"
    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    sector = Column(ForeignKey("sectors.id"), nullable=False)
    department = relationship(Sector, back_populates="lines")


class Machine(Base):
    __tablename__ = "machines"
    id = Column(Integer, primary_key=True)
    code = Column(String(collation="NOCASE"), nullable=False, unique=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=False)
    sector = Column(ForeignKey("sectors.id"), nullable=False)
    line = Column(ForeignKey("lines.id"), nullable=False)
    active = Column(Boolean, nullable=False)
    online = Column(Boolean, nullable=False)
    created = Column(Integer, nullable=False)
    updated = Column(Integer, nullable=False)
    events = relationship("OperationalEvent", back_populates="equipment")


class OperationalEvent(Base):
    __tablename__ = "events"
    id = Column(Integer, primary_key=True)
    machine = Column(ForeignKey("machines.id"), nullable=False, index=True)
    sector = Column(ForeignKey("sectors.id"), nullable=False)
    state = Column(String, nullable=False)
    start = Column(Integer, nullable=False)
    end = Column(Integer)
    origin = Column(String, nullable=False)
    reason = Column(String, nullable=False)
    equipment = relationship(Machine, back_populates="events")
    __table_args__ = (
        CheckConstraint("end IS NULL OR end >= start"),
        CheckConstraint("state IN ('production','stop','setup','idle')"),
        Index(
            "one_open_event", "machine", unique=True, sqlite_where=text("end IS NULL")
        ),
    )


class Alert(Base):
    __tablename__ = "alerts"
    id = Column(Integer, primary_key=True)
    machine = Column(ForeignKey("machines.id"), nullable=False)
    kind = Column(String, nullable=False)
    at = Column(Integer, nullable=False)
    resolved = Column(Integer)
    ack = Column(Boolean, nullable=False)
    __table_args__ = (
        Index(
            "one_active_alert",
            "machine",
            "kind",
            unique=True,
            sqlite_where=text("resolved IS NULL"),
        ),
    )


class SimulationSession(Base):
    __tablename__ = "simulation"
    id = Column(Integer, primary_key=True)
    now = Column(Integer, nullable=False)
    running = Column(Boolean, nullable=False)
    speed = Column(Integer, nullable=False)
    step = Column(Integer, nullable=False)
    scenario = Column(Boolean, nullable=False)
    anchor = Column(Float, nullable=False)
