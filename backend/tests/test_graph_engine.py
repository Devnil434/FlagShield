import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.db.database import Base
from app.db.models import Service, ServiceDependency, FlagMapping
from app.engines.graph_engine import GraphEngine


@pytest.fixture
def db():
    engine = create_engine("sqlite:///:memory:")
    TestingSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=engine
    )
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()

    session.add_all([
        Service(id=1, name="Service 1", criticality="critical"),
        Service(id=2, name="Service 2", criticality="critical"),
        Service(id=3, name="Service 3", criticality="medium"),
    ])
    session.commit()

    yield session

    session.close()
    Base.metadata.drop_all(bind=engine)


def test_blast_radius_calculation(db):
    db.add_all([
        ServiceDependency(
            source_service_id=1,
            target_service_id=2,
        ),
        ServiceDependency(
            source_service_id=2,
            target_service_id=3,
        ),
        FlagMapping(
            flag_key="payment_v2",
            flagsmith_project_id="1",
            service_id=2,
        ),
    ])
    db.commit()

    result = GraphEngine(db).calculate_blast_radius(
        "payment_v2",
        "1",
    )

    assert result["affected_count"] == 2
    assert result["direct_services"][0]["id"] == 2
    assert result["indirect_services"][0]["id"] == 1
    assert result["downstream_dependencies"][0]["id"] == 3
    assert result["blast_radius_percentage"] == 66.67


def test_unmapped_flag(db):
    result = GraphEngine(db).calculate_blast_radius(
        "unknown_flag",
        "1",
    )
    assert result["mapped"] is False
    assert result["affected_count"] == 0
