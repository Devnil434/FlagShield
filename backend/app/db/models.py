from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Boolean,
    ForeignKey,
    UniqueConstraint,
    DateTime,
    Float,
    JSON,
    func
)

from sqlalchemy.orm import relationship

from app.db.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class Service(Base):
    __tablename__ = "services"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), unique=True, nullable=False)

    description = Column(Text, nullable=True)

    criticality = Column(
        String(20),
        default="medium",
        nullable=False
    )

    status = Column(
        String(20),
        default="healthy",
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class ServiceDependency(Base):
    __tablename__ = "service_dependencies"

    id = Column(Integer, primary_key=True)

    source_service_id = Column(
        Integer,
        ForeignKey("services.id"),
        nullable=False
    )

    target_service_id = Column(
        Integer,
        ForeignKey("services.id"),
        nullable=False
    )

    relationship_type = Column(
        String(50),
        default="depends_on"
    )

    __table_args__ = (
        UniqueConstraint(
            "source_service_id",
            "target_service_id",
            name="unique_service_dependency"
        ),
    )


class FlagMapping(Base):
    __tablename__ = "flag_mappings"

    id = Column(Integer, primary_key=True)

    flag_key = Column(String(150), nullable=False)

    flagsmith_project_id = Column(String(100), nullable=False)

    service_id = Column(
        Integer,
        ForeignKey("services.id"),
        nullable=False
    )

    description = Column(Text, nullable=True)

    __table_args__ = (
        UniqueConstraint(
            "flag_key",
            "flagsmith_project_id",
            "service_id",
            name="unique_flag_mapping"
        ),
    )


class SyncSnapshot(Base):
    __tablename__ = "sync_snapshots"

    id = Column(Integer, primary_key=True)

    resource_type = Column(String(50), nullable=False)

    resource_id = Column(String(150), nullable=True)

    status = Column(String(30), nullable=False)

    message = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class FlagChangeEvent(Base):
    __tablename__ = "flag_change_events"

    id = Column(Integer, primary_key=True)
    flag_key = Column(String(150), nullable=False, index=True)
    previous_enabled = Column(Boolean, nullable=True)
    new_enabled = Column(Boolean, nullable=False)
    observed_at = Column(DateTime, default=utc_now)


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True)
    service_name = Column(String(150), nullable=False)
    severity = Column(String(30), nullable=False)
    status = Column(
        String(40), default="open", index=True
    )
    flag_change_id = Column(
        Integer,
        ForeignKey("flag_change_events.id"),
        nullable=True,
    )
    correlation_score = Column(Float, nullable=True)
    evidence = Column(JSON, default=dict)
    remediation = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=utc_now)
    resolved_at = Column(DateTime, nullable=True)


class IncidentEvent(Base):
    __tablename__ = "incident_events"

    id = Column(Integer, primary_key=True)
    incident_id = Column(
        Integer,
        ForeignKey("incidents.id"),
        nullable=False,
        index=True,
    )
    event_type = Column(String(100), nullable=False)
    message = Column(String(500), nullable=False)
    details = Column(JSON, default=dict)
    created_at = Column(DateTime, default=utc_now)
