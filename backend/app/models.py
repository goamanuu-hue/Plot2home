from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, Integer, JSON, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(160), default="Untitled home")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc)
    )
    plot: Mapped["PlotDetail"] = relationship(back_populates="project", cascade="all, delete-orphan", uselist=False)
    floors: Mapped[list["Floor"]] = relationship(back_populates="project", cascade="all, delete-orphan")
    settings: Mapped["DesignSettings"] = relationship(
        back_populates="project", cascade="all, delete-orphan", uselist=False
    )
    estimate: Mapped["CostEstimate"] = relationship(
        back_populates="project", cascade="all, delete-orphan", uselist=False
    )


class PlotDetail(Base):
    __tablename__ = "plot_details"

    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), primary_key=True)
    width: Mapped[float] = mapped_column(Float)
    length: Mapped[float] = mapped_column(Float)
    unit: Mapped[str] = mapped_column(String(12))
    shape: Mapped[str] = mapped_column(String(24), default="rectangle")
    road_side: Mapped[str] = mapped_column(String(12), default="front")
    setbacks: Mapped[dict] = mapped_column(JSON)
    project: Mapped[Project] = relationship(back_populates="plot")


class Floor(Base):
    __tablename__ = "floors"

    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"))
    index: Mapped[int] = mapped_column(Integer)
    height: Mapped[float] = mapped_column(Float, default=3.0)
    project: Mapped[Project] = relationship(back_populates="floors")
    rooms: Mapped[list["Room"]] = relationship(back_populates="floor", cascade="all, delete-orphan")


class Room(Base):
    __tablename__ = "rooms"

    id: Mapped[int] = mapped_column(primary_key=True)
    floor_id: Mapped[int] = mapped_column(ForeignKey("floors.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(80))
    kind: Mapped[str] = mapped_column(String(40))
    x: Mapped[float] = mapped_column(Float)
    y: Mapped[float] = mapped_column(Float)
    width: Mapped[float] = mapped_column(Float)
    length: Mapped[float] = mapped_column(Float)
    area: Mapped[float] = mapped_column(Float)
    floor: Mapped[Floor] = relationship(back_populates="rooms")
    furniture: Mapped[list["Furniture"]] = relationship(back_populates="room", cascade="all, delete-orphan")


class Furniture(Base):
    __tablename__ = "furniture"

    id: Mapped[int] = mapped_column(primary_key=True)
    room_id: Mapped[int] = mapped_column(ForeignKey("rooms.id", ondelete="CASCADE"))
    kind: Mapped[str] = mapped_column(String(40))
    x: Mapped[float] = mapped_column(Float)
    y: Mapped[float] = mapped_column(Float)
    width: Mapped[float] = mapped_column(Float)
    length: Mapped[float] = mapped_column(Float)
    rotation: Mapped[float] = mapped_column(Float, default=0.0)
    room: Mapped[Room] = relationship(back_populates="furniture")


class DesignSettings(Base):
    __tablename__ = "design_settings"

    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), primary_key=True)
    house: Mapped[dict] = mapped_column(JSON)
    recommendations: Mapped[list] = mapped_column(JSON)
    project: Mapped[Project] = relationship(back_populates="settings")


class CostEstimate(Base):
    __tablename__ = "cost_estimates"

    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), primary_key=True)
    rates: Mapped[dict] = mapped_column(JSON)
    quantities: Mapped[dict] = mapped_column(JSON)
    total: Mapped[float] = mapped_column(Float)
    project: Mapped[Project] = relationship(back_populates="estimate")
